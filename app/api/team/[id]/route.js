import mongoose from "mongoose";
import { getAdminActor } from "@/app/lib/access";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";
import User from "@/app/models/User";

export const runtime = "nodejs";

// Employee activate/deactivate karna (sirf admin)
export async function PATCH(request, { params }) {
  const actor = await getAdminActor();
  if (!actor) {
    return jsonError("Only an admin can manage the team.", 403);
  }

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

  const data = await readJson(request);
  if (typeof data.active !== "boolean") {
    return jsonError("The active field must be true or false.", 400);
  }

  employee.active = data.active;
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
