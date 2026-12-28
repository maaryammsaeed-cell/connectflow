import { connectDB } from "@/app/lib/db";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";
import { limitIp } from "@/app/lib/rateLimit";
import { forgotPasswordSchema, validateBody } from "@/app/lib/schemas";
import { baseUrlFromRequest } from "@/app/lib/invites";
import {
  RESET_COOLDOWN_MS,
  generateResetToken,
  resetExpiryDate,
  sendPasswordResetEmail,
} from "@/app/lib/passwordReset";
import User from "@/app/models/User";

export const runtime = "nodejs";

const GENERIC_MESSAGE =
  "If an account exists for that email, we've sent a password reset link. Check your inbox.";

// Password reset link email karna (public — logged-out users ke liye)
export async function POST(request) {
  const limited = limitIp(request, "auth:forgot-password", {
    limit: 10,
    windowMs: 15 * 60 * 1000,
    message: "Too many reset requests. Please wait and try again.",
  });
  if (limited) return limited;

  const parsed = validateBody(forgotPasswordSchema, await readJson(request));
  if (!parsed.ok) {
    return jsonError(parsed.error, 400, { errors: parsed.errors });
  }

  await connectDB();

  const user = await User.findOne({ email: parsed.data.email });

  // Sirf active accounts jinke paas password already hai.
  // Pending invites (password set nahi hua) apna invite link use karein.
  // Email verified na hon to bhi reset link bhejte hain — link email par
  // aane ka matlab hi ye hai ke user us email ka malik hai.
  if (!user || user.active === false || !user.passwordHash) {
    return jsonOk({ message: GENERIC_MESSAGE });
  }

  const now = Date.now();
  if (user.resetLastSentAt) {
    const elapsed = now - new Date(user.resetLastSentAt).getTime();
    if (elapsed < RESET_COOLDOWN_MS) {
      const waitSec = Math.ceil((RESET_COOLDOWN_MS - elapsed) / 1000);
      return jsonOk({
        message: `Please wait ${waitSec} second${waitSec === 1 ? "" : "s"} before requesting another reset email.`,
      });
    }
  }

  const previousLastSentAt = user.resetLastSentAt;
  const { token, tokenHash } = generateResetToken();
  const resetUrl = `${baseUrlFromRequest(request)}/reset-password?token=${token}`;

  user.resetTokenHash = tokenHash;
  user.resetExpiresAt = resetExpiryDate();
  user.resetLastSentAt = new Date();
  await user.save();

  try {
    await sendPasswordResetEmail({ to: user.email, name: user.name, resetUrl });
  } catch (error) {
    if (error.code !== "EMAIL_SEND_FAILED") throw error;

    // Email na jaye to token clear kar do aur cooldown bhi wapas set karo
    user.resetTokenHash = null;
    user.resetExpiresAt = null;
    user.resetLastSentAt = previousLastSentAt;
    await user.save();

    return jsonError(
      "We could not send the reset email. Please try again in a moment.",
      502
    );
  }

  return jsonOk({ message: GENERIC_MESSAGE });
}
