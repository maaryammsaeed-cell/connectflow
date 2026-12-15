import { connectDB } from "@/app/lib/db";
import User from "@/app/models/User";
import { hashPassword } from "@/app/lib/auth";
import { issueOtp } from "@/app/lib/otp";
import {
  MIN_PASSWORD_LENGTH,
  isValidEmail,
  normalizeEmail,
} from "@/app/lib/validate";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";

export const runtime = "nodejs";

export async function POST(request) {
  const body = await readJson(request);

  const name = String(body.name || "").trim();
  const email = normalizeEmail(body.email);
  const password = String(body.password || "");
  const confirmPassword = String(body.confirmPassword || "");

  if (name.length < 2) {
    return jsonError("Please enter your full name.");
  }
  if (!isValidEmail(email)) {
    return jsonError("Please enter a valid email address.");
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return jsonError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
  }
  if (password !== confirmPassword) {
    return jsonError("Passwords do not match.");
  }

  await connectDB();

  let user = await User.findOne({ email });

  if (user?.emailVerified) {
    return jsonError(
      "An account with this email already exists. Please log in instead.",
      409
    );
  }

  if (user) {
    // Pehle signup adhoora reh gaya tha — naya password/naam set karke OTP dobara bhej do
    user.name = name;
    user.passwordHash = hashPassword(password);
  } else {
    user = new User({
      name,
      email,
      passwordHash: hashPassword(password),
    });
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

  return jsonOk({
    email,
    next: `/verify?email=${encodeURIComponent(email)}&next=${encodeURIComponent(
      "/dashboard"
    )}`,
  });
}
