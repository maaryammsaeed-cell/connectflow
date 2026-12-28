import mongoose from "mongoose";
import { getAdminActor } from "@/app/lib/access";
import { jsonError, jsonOk } from "@/app/lib/api";
import { baseUrlFromRequest } from "@/app/lib/invites";
import {
  RESET_TTL_MINUTES,
  generateResetToken,
  resetExpiryDate,
} from "@/app/lib/passwordReset";
import { limitKey } from "@/app/lib/rateLimit";
import User from "@/app/models/User";

export const runtime = "nodejs";

// Active employee ke liye password reset link generate karna (sirf admin).
// Email deliver na ho to admin link copy kar ke employee ko share kar sakta hai.
export async function POST(request, { params }) {
  const actor = await getAdminActor();
  if (!actor) {
    return jsonError("Only an admin can reset employee passwords.", 403);
  }

  const limited = limitKey("team:reset-link", actor.user._id, {
    limit: 30,
    windowMs: 15 * 60 * 1000,
    message: "Too many reset links. Please wait a moment and try again.",
  });
  if (limited) return limited;

  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    return jsonError("Invalid employee id.", 400);
  }

  const admin = actor.user;
  const employee = await User.findOne({
    _id: id,
    ownerId: admin._id,
    role: "employee",
  });

  if (!employee) {
    return jsonError("Employee not found.", 404);
  }

  if (employee.inviteTokenHash) {
    return jsonError(
      "This invite is still pending. Use Resend invite instead.",
      400
    );
  }

  if (employee.active === false) {
    return jsonError("Activate this employee first, then reset their password.", 400);
  }

  if (!employee.passwordHash) {
    return jsonError(
      "This employee has not set a password yet. Send a new invite instead.",
      400
    );
  }

  const { token, tokenHash } = generateResetToken();
  employee.resetTokenHash = tokenHash;
  employee.resetExpiresAt = resetExpiryDate();
  await employee.save();

  const resetUrl = `${baseUrlFromRequest(request)}/reset-password?token=${token}`;

  return jsonOk({
    employee: {
      id: String(employee._id),
      name: employee.name,
      email: employee.email,
    },
    resetUrl,
    expiresInMinutes: RESET_TTL_MINUTES,
  });
}
