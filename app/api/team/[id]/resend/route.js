import mongoose from "mongoose";
import { getAdminActor } from "@/app/lib/access";
import { jsonError, jsonOk } from "@/app/lib/api";
import { limitKey } from "@/app/lib/rateLimit";
import User from "@/app/models/User";
import {
  baseUrlFromRequest,
  generateInviteToken,
  inviteExpiryDate,
  sendInviteEmail,
} from "@/app/lib/invites";

export const runtime = "nodejs";

// Pending invite dobara bhejna (sirf admin)
export async function POST(request, { params }) {
  const actor = await getAdminActor();
  if (!actor) {
    return jsonError("Only an admin can resend invites.", 403);
  }

  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    return jsonError("Invalid employee id.", 400);
  }

  const admin = actor.user;
  const limited = limitKey("team:invite", admin._id, {
    limit: 20,
    windowMs: 60 * 60 * 1000,
    message: "Too many invite emails. Please wait before trying again.",
  });
  if (limited) return limited;

  const employee = await User.findOne({
    _id: id,
    ownerId: admin._id,
    role: "employee",
  });

  if (!employee) {
    return jsonError("Employee not found.", 404);
  }

  if (!employee.inviteTokenHash) {
    return jsonError("This invite has already been accepted.", 400);
  }

  const { token, tokenHash } = generateInviteToken();
  employee.inviteTokenHash = tokenHash;
  employee.inviteExpiresAt = inviteExpiryDate();
  employee.invitedBy = admin._id;
  employee.invitedAt = new Date();
  await employee.save();

  const inviteUrl = `${baseUrlFromRequest(request)}/accept-invite?token=${token}`;
  const businessName = actor.business?.name || "ConnectFlow";

  try {
    await sendInviteEmail({
      to: employee.email,
      name: employee.name,
      businessName,
      inviterName: admin.name,
      inviteUrl,
    });
  } catch (error) {
    if (error.code !== "EMAIL_SEND_FAILED") throw error;

    return jsonError(
      "We could not send the invite email. Please try again in a moment.",
      502
    );
  }

  return jsonOk({
    employee: {
      id: String(employee._id),
      name: employee.name,
      email: employee.email,
      status: "Invited",
    },
    emailSent: true,
  });
}
