import { connectDB } from "@/app/lib/db";
import User from "@/app/models/User";
import { issueOtp, resendWaitSeconds } from "@/app/lib/otp";
import { isValidEmail, normalizeEmail } from "@/app/lib/validate";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";
import { limitIp, limitKey } from "@/app/lib/rateLimit";
import { resendSchema, validateBody } from "@/app/lib/schemas";

export const runtime = "nodejs";

export async function POST(request) {
  const ipLimited = limitIp(request, "auth:resend:ip", {
    limit: 10,
    windowMs: 15 * 60 * 1000,
    message: "Too many verification email requests. Please wait and try again.",
  });
  if (ipLimited) return ipLimited;

  const body = await readJson(request);
  const parsed = validateBody(resendSchema, body);
  if (!parsed.ok) {
    return jsonError(parsed.error, 400, { errors: parsed.errors });
  }

  const email = normalizeEmail(parsed.data.email);

  if (!isValidEmail(email)) {
    return jsonError("Please enter a valid email address.");
  }

  const accountLimited = limitKey("auth:resend:email", email, {
    limit: 5,
    windowMs: 15 * 60 * 1000,
    message: "Too many verification email requests. Please wait and try again.",
  });
  if (accountLimited) return accountLimited;

  await connectDB();

  const user = await User.findOne({ email });

  // User enumeration se bachne ke liye same jawab
  if (!user) {
    return jsonOk({ message: "If an account exists, a new code has been sent." });
  }

  if (user.emailVerified) {
    return jsonError("This email is already verified. Please log in.", 400);
  }

  const wait = resendWaitSeconds(user);
  if (wait > 0) {
    return jsonError(
      `Please wait ${wait}s before requesting another code.`,
      429,
      { retryAfter: wait }
    );
  }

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

  return jsonOk({ message: "A new code has been sent to your email." });
}
