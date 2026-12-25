import { connectDB } from "@/app/lib/db";
import { createSession, hashPassword } from "@/app/lib/auth";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";
import { hashInviteToken } from "@/app/lib/invites";
import { ensureBusinessForAdmin } from "@/app/lib/business";
import { limitIp } from "@/app/lib/rateLimit";
import { inviteAcceptSchema, validateBody } from "@/app/lib/schemas";
import User from "@/app/models/User";

export const runtime = "nodejs";

// Invite accept karke employee apna password set karta hai
export async function POST(request) {
  const limited = limitIp(request, "invite:accept", {
    limit: 20,
    windowMs: 15 * 60 * 1000,
    message: "Too many attempts. Please wait and try again.",
  });
  if (limited) return limited;

  const body = await readJson(request);
  const parsed = validateBody(inviteAcceptSchema, body);
  if (!parsed.ok) {
    return jsonError(parsed.error, 400, { errors: parsed.errors });
  }

  const { token, name, password } = parsed.data;

  await connectDB();

  const employee = await User.findOne({
    inviteTokenHash: hashInviteToken(token),
    role: "employee",
  });

  if (!employee) {
    return jsonError(
      "This invite link is invalid or has already been used. Ask your admin to send a new invite.",
      400
    );
  }

  if (
    !employee.inviteExpiresAt ||
    new Date(employee.inviteExpiresAt).getTime() < Date.now()
  ) {
    return jsonError(
      "This invite link has expired. Ask your admin to send a new invite.",
      400
    );
  }

  if (employee.active === false) {
    return jsonError(
      "This account has been deactivated. Please contact your admin.",
      403
    );
  }

  const admin = await User.findById(employee.ownerId).lean();
  if (!admin || admin.active === false) {
    return jsonError("This business account is not active.", 400);
  }

  const business = await ensureBusinessForAdmin(admin);
  if (!business) {
    return jsonError("This business workspace is not available.", 400);
  }

  employee.businessId = business._id;
  employee.name = name;
  employee.passwordHash = hashPassword(password);
  employee.emailVerified = true;
  employee.onboardingComplete = true;
  employee.onboardingCompletedAt =
    employee.onboardingCompletedAt || new Date();
  employee.inviteTokenHash = null;
  employee.inviteExpiresAt = null;
  employee.otpHash = null;
  employee.otpExpiresAt = null;
  employee.otpAttempts = 0;
  employee.otpLastSentAt = null;
  await employee.save();

  await createSession(employee);

  return jsonOk({
    email: employee.email,
    next: "/inbox",
  });
}
