import { connectDB } from "@/app/lib/db";
import User from "@/app/models/User";
import { hashPassword } from "@/app/lib/auth";
import { issueOtp } from "@/app/lib/otp";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";
import { limitIp } from "@/app/lib/rateLimit";
import { signupSchema, validateBody } from "@/app/lib/schemas";

export const runtime = "nodejs";

export async function POST(request) {
  const limited = limitIp(request, "auth:signup", {
    limit: 10,
    windowMs: 60 * 60 * 1000,
    message: "Too many signup attempts. Please try again later.",
  });
  if (limited) return limited;

  const body = await readJson(request);
  const parsed = validateBody(signupSchema, body);
  if (!parsed.ok) {
    return jsonError(parsed.error, 400, { errors: parsed.errors });
  }

  const { name, email, password } = parsed.data;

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
