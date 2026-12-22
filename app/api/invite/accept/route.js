import { connectDB } from "@/app/lib/db";
import { createSession, hashPassword } from "@/app/lib/auth";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";
import { MIN_PASSWORD_LENGTH } from "@/app/lib/validate";
import { hashInviteToken } from "@/app/lib/invites";
import User from "@/app/models/User";

export const runtime = "nodejs";

// Invite accept karke employee apna password set karta hai
export async function POST(request) {
  const body = await readJson(request);

  const token = typeof body.token === "string" ? body.token.trim() : "";
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 80) : "";
  const password = String(body.password || "");
  const confirmPassword = String(body.confirmPassword || "");

  if (!token) {
    return jsonError("This invite link is invalid.", 400);
  }
  if (name.length < 2) {
    return jsonError("Please enter your full name.", 400);
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return jsonError(
      `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`,
      400
    );
  }
  if (password !== confirmPassword) {
    return jsonError("Passwords do not match.", 400);
  }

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
