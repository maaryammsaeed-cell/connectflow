import { connectDB } from "@/app/lib/db";
import User from "@/app/models/User";
import { createSession, verifyPassword } from "@/app/lib/auth";
import { issueOtp } from "@/app/lib/otp";
import { isValidEmail, normalizeEmail } from "@/app/lib/validate";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";
import { safeNextPath } from "@/app/lib/nav";
import { limitIp, limitKey } from "@/app/lib/rateLimit";
import { loginSchema, validateBody } from "@/app/lib/schemas";

export const runtime = "nodejs";

export async function POST(request) {
  const ipLimited = limitIp(request, "auth:login:ip", {
    limit: 30,
    windowMs: 15 * 60 * 1000,
    message: "Too many login attempts. Please wait 15 minutes and try again.",
  });
  if (ipLimited) return ipLimited;

  const body = await readJson(request);
  const parsed = validateBody(loginSchema, body);
  if (!parsed.ok) {
    return jsonError(parsed.error, 400, { errors: parsed.errors });
  }

  const email = normalizeEmail(parsed.data.email);
  const password = parsed.data.password;
  const next = safeNextPath(parsed.data.next, "/dashboard");

  if (!isValidEmail(email) || !password) {
    return jsonError("Please enter your email and password.");
  }

  const accountLimited = limitKey("auth:login:email", email, {
    limit: 10,
    windowMs: 15 * 60 * 1000,
    message:
      "Too many login attempts for this account. Please wait 15 minutes and try again.",
  });
  if (accountLimited) return accountLimited;

  await connectDB();
  const user = await User.findOne({ email });

  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return jsonError("Incorrect email or password.", 401);
  }

  if (user.active === false) {
    return jsonError(
      "Your account has been deactivated. Please contact support for assistance.",
      403
    );
  }

  if (!user.emailVerified) {
    try {
      await issueOtp(user);
    } catch (error) {
      if (error.code === "EMAIL_SEND_FAILED") {
        return jsonError(
          "We could not send the verification email. Please try again in a moment.",
          502
        );
      }
      throw error;
    }

    return jsonOk({
      email,
      verifyOnly: true,
      next: `/verify?email=${encodeURIComponent(email)}&next=${encodeURIComponent(next)}`,
    });
  }

  // Email verified hai, ab session bana kar login complete karo
  await createSession(user);

  // Employee ka home My Inbox hai; admin ka dashboard (ya requested page)
  if (user.role === "employee") {
    const target = next && next !== "/dashboard" ? next : "/inbox";
    return jsonOk({ email, next: target });
  }

  const target = user.onboardingComplete ? next : "/onboarding";
  return jsonOk({ email, next: target });
}