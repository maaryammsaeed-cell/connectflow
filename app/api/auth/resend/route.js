import { connectDB } from "@/app/lib/db";
import User from "@/app/models/User";
import { issueOtp, resendWaitSeconds } from "@/app/lib/otp";
import { isValidEmail, normalizeEmail } from "@/app/lib/validate";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";

export const runtime = "nodejs";

export async function POST(request) {
  const body = await readJson(request);
  const email = normalizeEmail(body.email);

  if (!isValidEmail(email)) {
    return jsonError("Please enter a valid email address.");
  }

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
