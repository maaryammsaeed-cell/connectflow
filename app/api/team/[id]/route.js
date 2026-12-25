import mongoose from "mongoose";
import { getAdminActor } from "@/app/lib/access";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";
import { limitKey } from "@/app/lib/rateLimit";
import { teamMemberPatchSchema, validateBody } from "@/app/lib/schemas";
import User from "@/app/models/User";

export const runtime = "nodejs";

// Employee activate/deactivate karna (sirf admin)
export async function PATCH(request, { params }) {
  const actor = await getAdminActor();
  if (!actor) {
    return jsonError("Only an admin can manage the team.", 403);
  }

  const limited = limitKey("team:manage", actor.user._id, {
    limit: 120,
    windowMs: 60 * 1000,
    message: "Too many requests. Please wait a moment and try again.",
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
      "This invite is still pending. It must be accepted or revoked first.",
      400
    );
  }

  const parsed = validateBody(teamMemberPatchSchema, await readJson(request));
  if (!parsed.ok) {
    return jsonError(parsed.error, 400, { errors: parsed.errors });
  }

  employee.active = parsed.data.active;
  await employee.save();

  return jsonOk({
    employee: {
      id: String(employee._id),
      name: employee.name,
      email: employee.email,
      active: employee.active,
    },
  });
}

// Pending invite revoke karna (sirf admin)
export async function DELETE(request, { params }) {
  const actor = await getAdminActor();
  if (!actor) {
    return jsonError("Only an admin can manage the team.", 403);
  }

  const limited = limitKey("team:manage", actor.user._id, {
    limit: 120,
    windowMs: 60 * 1000,
    message: "Too many requests. Please wait a moment and try again.",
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

  if (!employee.inviteTokenHash) {
    return jsonError(
      "Only pending invites can be revoked. Deactivate active employees instead.",
      400
    );
  }

  await employee.deleteOne();

  return jsonOk({ revoked: true });
}
