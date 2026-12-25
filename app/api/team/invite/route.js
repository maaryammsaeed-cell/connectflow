import { getAdminActor } from "@/app/lib/access";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";
import { limitKey } from "@/app/lib/rateLimit";
import { inviteCreateSchema, validateBody } from "@/app/lib/schemas";
import User from "@/app/models/User";
import {
  baseUrlFromRequest,
  generateInviteToken,
  inviteExpiryDate,
  sendInviteEmail,
} from "@/app/lib/invites";

export const runtime = "nodejs";

// Naya employee invite karna (sirf admin)
export async function POST(request) {
  const actor = await getAdminActor();
  if (!actor) {
    return jsonError("Only an admin can invite employees.", 403);
  }

  const limited = limitKey("team:invite", actor.user._id, {
    limit: 20,
    windowMs: 60 * 60 * 1000,
    message: "Too many invite emails. Please wait before trying again.",
  });
  if (limited) return limited;

  const admin = actor.user;
  const parsed = validateBody(inviteCreateSchema, await readJson(request));
  if (!parsed.ok) {
    return jsonError(parsed.error, 400, { errors: parsed.errors });
  }

  const { name, email } = parsed.data;

  const existing = await User.findOne({ email }).lean();

  if (existing) {
    const isPendingFromMe =
      existing.role === "employee" &&
      String(existing.ownerId || "") === String(admin._id) &&
      Boolean(existing.inviteTokenHash);

    if (!isPendingFromMe) {
      return jsonError(
        "This email is already registered. Please use a different email address.",
        409
      );
    }
  }

  const { token, tokenHash } = generateInviteToken();
  const expiresAt = inviteExpiryDate();
  const now = new Date();

  let employee;
  if (existing) {
    // Pehle wala invite accept nahi hua (ya expire ho gaya) — naya token bhej do
    employee = await User.findById(existing._id);
    employee.name = name;
    employee.inviteTokenHash = tokenHash;
    employee.inviteExpiresAt = expiresAt;
    employee.invitedBy = admin._id;
    employee.invitedAt = now;
    employee.active = true;
    employee.businessId = actor.businessId;
    await employee.save();
  } else {
    employee = await User.create({
      name,
      email,
      passwordHash: "",
      emailVerified: false,
      role: "employee",
      ownerId: admin._id,
      businessId: actor.businessId,
      active: true,
      onboardingComplete: true,
      onboardingCompletedAt: now,
      inviteTokenHash: tokenHash,
      inviteExpiresAt: expiresAt,
      invitedBy: admin._id,
      invitedAt: now,
    });
  }

  const inviteUrl = `${baseUrlFromRequest(request)}/accept-invite?token=${token}`;
  const businessName = actor.business?.name || "ConnectFlow";

  try {
    await sendInviteEmail({
      to: email,
      name,
      businessName,
      inviterName: admin.name,
      inviteUrl,
    });
  } catch (error) {
    if (error.code !== "EMAIL_SEND_FAILED") throw error;

    return jsonError(
      "We could not send the invite email. Please try again in a moment.",
      502
    );
  }

  return jsonOk({
    employee: {
      id: String(employee._id),
      name: employee.name,
      email: employee.email,
      status: "Invited",
    },
    emailSent: true,
  });
}
