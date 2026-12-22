import { getAdminActor } from "@/app/lib/access";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";
import { isValidEmail, normalizeEmail } from "@/app/lib/validate";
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

  const admin = actor.user;
  const data = await readJson(request);

  const name =
    typeof data.name === "string" ? data.name.trim().slice(0, 80) : "";
  const email = normalizeEmail(data.email);

  if (name.length < 2) {
    return jsonError("Please enter the employee's full name.", 400);
  }
  if (!isValidEmail(email)) {
    return jsonError("Please enter a valid email address.", 400);
  }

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
    await employee.save();
  } else {
    employee = await User.create({
      name,
      email,
      passwordHash: "",
      emailVerified: false,
      role: "employee",
      ownerId: admin._id,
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
  const businessName = admin.business?.name || "ConnectFlow";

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
