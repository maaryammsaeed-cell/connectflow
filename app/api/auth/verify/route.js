import { connectDB } from "@/app/lib/db";
import User from "@/app/models/User";
import { createSession, otpMatches } from "@/app/lib/auth";
import { OTP_MAX_ATTEMPTS } from "@/app/lib/otp";
import { isValidEmail, isValidOtp, normalizeEmail } from "@/app/lib/validate";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";
import { limitIp, limitKey } from "@/app/lib/rateLimit";
import { verifySchema, validateBody } from "@/app/lib/schemas";
import { safeNextPath } from "@/app/lib/nav";

export const runtime = "nodejs";

export async function POST(request) {
  const ipLimited = limitIp(request, "auth:verify:ip", {
    limit: 60,
    windowMs: 15 * 60 * 1000,
    message: "Too many verification attempts. Please wait and try again.",
  });
  if (ipLimited) return ipLimited;

  const body = await readJson(request);
  const parsed = validateBody(verifySchema, body);
  if (!parsed.ok) {
    return jsonError(parsed.error, 400, { errors: parsed.errors });
  }

  const email = normalizeEmail(parsed.data.email);
  const code = String(parsed.data.code || "").trim();
  const next = safeNextPath(parsed.data.next, "/dashboard");

  if (!isValidEmail(email) || !isValidOtp(code)) {
    return jsonError("Please enter the 6-digit code from your email.");
  }

  const accountLimited = limitKey("auth:verify:email", email, {
    limit: 20,
    windowMs: 15 * 60 * 1000,
    message: "Too many verification attempts. Please wait and try again.",
  });
  if (accountLimited) return accountLimited;

  await connectDB();

  const user = await User.findOne({ email });

  if (!user) {
    return jsonError("We could not find an account with this email.", 404);
  }

  if (!user.otpHash || !user.otpExpiresAt) {
    return jsonError("Your code has expired. Please request a new one.", 400);
  }

  if (new Date(user.otpExpiresAt).getTime() < Date.now()) {
    user.otpHash = null;
    user.otpExpiresAt = null;
    await user.save();
    return jsonError("Your code has expired. Please request a new one.", 400);
  }

  if ((user.otpAttempts || 0) >= OTP_MAX_ATTEMPTS) {
    return jsonError(
      "Too many incorrect attempts. Please request a new code.",
      429
    );
  }

  if (!otpMatches(code, user.email, user.otpHash)) {
    user.otpAttempts = (user.otpAttempts || 0) + 1;
    await user.save();

    const attemptsLeft = Math.max(OTP_MAX_ATTEMPTS - user.otpAttempts, 0);

    if (attemptsLeft === 0) {
      return jsonError(
        "Too many incorrect attempts. Please request a new code.",
        429,
        { attemptsLeft }
      );
    }

    return jsonError(
      `Incorrect code. ${attemptsLeft} attempt${attemptsLeft === 1 ? "" : "s"} left.`,
      400,
      { attemptsLeft }
    );
  }

  if (user.active === false) {
    return jsonError(
      "Your account has been deactivated. Please contact support for assistance.",
      403
    );
  }

  // OTP sahi — account verify karo aur session bana do
  user.emailVerified = true;
  user.otpHash = null;
  user.otpExpiresAt = null;
  user.otpAttempts = 0;
  user.otpLastSentAt = null;
  await user.save();

  await createSession(user);

  let target;
  if (user.role === "employee") {
    target = next && next !== "/dashboard" ? next : "/inbox";
  } else {
    target = user.onboardingComplete ? next : "/onboarding";
  }

  return jsonOk({
   next: target,
    user: { name: user.name, email: user.email },
  });
}
