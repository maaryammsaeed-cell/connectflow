import { connectDB } from "@/app/lib/db";
import { hashPassword } from "@/app/lib/auth";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";
import { limitIp } from "@/app/lib/rateLimit";
import { hashResetToken } from "@/app/lib/passwordReset";
import { resetPasswordSchema, validateBody } from "@/app/lib/schemas";
import User from "@/app/models/User";

export const runtime = "nodejs";

// Naya password set karna (email wale one-time reset link se)
export async function POST(request) {
  const limited = limitIp(request, "auth:reset-password", {
    limit: 20,
    windowMs: 15 * 60 * 1000,
    message: "Too many attempts. Please wait and try again.",
  });
  if (limited) return limited;

  const parsed = validateBody(resetPasswordSchema, await readJson(request));
  if (!parsed.ok) {
    return jsonError(parsed.error, 400, { errors: parsed.errors });
  }

  const { token, password } = parsed.data;

  await connectDB();

  const user = await User.findOne({ resetTokenHash: hashResetToken(token) });

  if (!user) {
    return jsonError(
      "This reset link is invalid or has already been used. Please request a new one.",
      400
    );
  }

  if (!user.resetExpiresAt || new Date(user.resetExpiresAt).getTime() < Date.now()) {
    user.resetTokenHash = null;
    user.resetExpiresAt = null;
    await user.save();
    return jsonError(
      "This reset link has expired. Please request a new one.",
      400
    );
  }

  if (user.active === false) {
    return jsonError(
      "This account has been deactivated. Please contact your admin.",
      403
    );
  }

  if (!user.passwordHash) {
    return jsonError(
      "This reset link is invalid or has already been used. Please request a new one.",
      400
    );
  }

  user.passwordHash = hashPassword(password);
  // Reset link email par aaya tha, is liye email ownership verify ho gayi.
  user.emailVerified = true;
  user.resetTokenHash = null;
  user.resetExpiresAt = null;
  user.resetLastSentAt = null;
  await user.save();

  return jsonOk({
    message:
      "Your password has been updated. You can now log in with your new password.",
  });
}
