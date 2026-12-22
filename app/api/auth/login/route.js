import { connectDB } from "@/app/lib/db";
import User from "@/app/models/User";
import { createSession, verifyPassword } from "@/app/lib/auth";
import { issueOtp } from "@/app/lib/otp";
import { isValidEmail, normalizeEmail } from "@/app/lib/validate";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";
import { safeNextPath } from "@/app/lib/nav";

export const runtime = "nodejs";

export async function POST(request) {
  const body = await readJson(request);

  const email = normalizeEmail(body.email);
  const password = String(body.password || "");
  const next = safeNextPath(body.next, "/dashboard");

  if (!isValidEmail(email) || !password) {
    return jsonError("Please enter your email and password.");
  }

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