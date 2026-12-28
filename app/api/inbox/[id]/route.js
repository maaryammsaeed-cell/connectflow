import mongoose from "mongoose";
import {
  getActor,
  conversationScope,
  resolveAssigneeId,
} from "@/app/lib/access";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";
import {
  notifyAppointmentFromStage,
  notifyLeadAssigned,
  notifyReminderScheduled,
} from "@/app/lib/notifications";
import Conversation from "@/app/models/Conversation";
import Message from "@/app/models/Message";
import { INBOX_STAGES } from "@/app/lib/inbox";
import { limitKey } from "@/app/lib/rateLimit";
import { inboxPatchSchema, validateBody } from "@/app/lib/schemas";

export const runtime = "nodejs";

// Update allowed fields of a conversation (stage, status, assign, notes, reminder)
export async function PATCH(request, { params }) {
  const actor = await getActor();
  if (!actor) return jsonError("Not authenticated.", 401);

  const limited = limitKey(
    "inbox:update",
    `${actor.businessId}:${actor.user._id}`,
    {
      limit: 120,
      windowMs: 60 * 1000,
      message: "Too many requests. Please wait a moment and try again.",
    }
  );
  if (limited) return limited;

  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    return jsonError("Invalid conversation id.", 400);
  }

  // An employee can only update conversations assigned to them
  const conversation = await Conversation.findOne({
    _id: id,
    ...conversationScope(actor),
  });
  if (!conversation) return jsonError("Conversation not found.", 404);

  const parsed = validateBody(inboxPatchSchema, await readJson(request));
  if (!parsed.ok) {
    return jsonError(parsed.error, 400, { errors: parsed.errors });
  }

  const data = parsed.data;
  const update = {};

  // Snapshot before saving so notifications only fire on real changes.
  const previousStage = conversation.stage || "";
  const previousReminderAt = conversation.reminderAt
    ? new Date(conversation.reminderAt).getTime()
    : null;
  const previousAssignedToId = conversation.assignedToId
    ? String(conversation.assignedToId)
    : "";

  if ("stage" in data) {
    if (!INBOX_STAGES.includes(data.stage)) {
      return jsonError("Invalid stage.", 400);
    }
    update.stage = data.stage;
  }

  if ("status" in data) {
    if (!["open", "resolved"].includes(data.status)) {
      return jsonError("Invalid status.", 400);
    }
    update.status = data.status;
  }

  if ("assignedTo" in data || "assignedToId" in data) {
    if (!actor.isAdmin) {
      return jsonError("Only an admin can assign a lead.", 403);
    }

    const name =
      typeof data.assignedTo === "string"
        ? data.assignedTo.trim().slice(0, 80)
        : "";

    if (name) {
      const assigneeId = await resolveAssigneeId(actor.businessId, name);
      if (!assigneeId) {
        return jsonError(
          "You can only assign conversations to an active employee.",
          400
        );
      }
      update.assignedTo = name;
      update.assignedToId = assigneeId;
    } else {
      update.assignedTo = "";
      update.assignedToId = null;
    }
  }

  if ("notes" in data) {
    update.notes =
      typeof data.notes === "string" ? data.notes.trim().slice(0, 2000) : "";
  }

  if ("reminderAt" in data) {
    if (data.reminderAt === null || data.reminderAt === "") {
      update.reminderAt = null;
      update.reminderCompletedAt = null;
    } else {
      const date = new Date(data.reminderAt);
      if (Number.isNaN(date.getTime())) {
        return jsonError("Invalid reminder date.", 400);
      }
      update.reminderAt = date;
      // Rescheduling ya edit karte waqt reminder dobara pending ho jata hai.
      if (!("reminderCompletedAt" in data)) {
        update.reminderCompletedAt = null;
      }
    }
  }

  if ("reminderText" in data) {
    update.reminderText =
      typeof data.reminderText === "string"
        ? data.reminderText.trim().slice(0, 200)
        : "";
  }

  if ("reminderCompletedAt" in data) {
    if (
      data.reminderCompletedAt === null ||
      data.reminderCompletedAt === ""
    ) {
      update.reminderCompletedAt = null;
    } else {
      const completedAt = new Date(data.reminderCompletedAt);
      if (Number.isNaN(completedAt.getTime())) {
        return jsonError("Invalid reminder completion date.", 400);
      }
      if (!(update.reminderAt ?? conversation.reminderAt)) {
        return jsonError("Cannot complete a reminder without a due date.", 400);
      }
      update.reminderCompletedAt = completedAt;
    }
  }

  if (Object.keys(update).length === 0) {
    return jsonError("Nothing to update.", 400);
  }

  Object.assign(conversation, update);
  // Pass the acting admin/employee to the stage-history pre-save hook.
  if ("stage" in update) {
    conversation.$locals.stageActorId = actor.user._id;
  }
  await conversation.save();

  // Appointment scheduled via stage change ("Appointment Set").
  if (update.stage === "Appointment Set" && previousStage !== "Appointment Set") {
    await notifyAppointmentFromStage({
      business: actor.business,
      conversation,
      previousStage,
    });
  }

  // Appointment/reminder scheduled via a new reminder date.
  if (
    "reminderAt" in data &&
    update.reminderAt instanceof Date &&
    (previousReminderAt === null ||
      previousReminderAt !== update.reminderAt.getTime())
  ) {
    await notifyReminderScheduled({
      business: actor.business,
      conversation,
      reminderAt: update.reminderAt,
      reminderText:
        "reminderText" in data ? update.reminderText : conversation.reminderText,
      actorId: actor.user._id,
    });
  }

  // Lead assigned / reassigned to an employee (in-app only for the employee).
  if (
    "assignedToId" in update &&
    update.assignedToId &&
    String(update.assignedToId) !== previousAssignedToId
  ) {
    await notifyLeadAssigned({
      business: actor.business,
      conversation,
      employeeId: update.assignedToId,
      actorId: actor.user._id,
      dedupeSuffix: String(Date.now()),
    });
  }

  return jsonOk({
    conversation: { _id: String(conversation._id), ...update },
  });
}

// Delete a conversation and its messages (admin only)
export async function DELETE(request, { params }) {
  const actor = await getActor();
  if (!actor) return jsonError("Not authenticated.", 401);
  if (!actor.isAdmin) {
    return jsonError("Only an admin can delete a conversation.", 403);
  }

  const limited = limitKey("inbox:delete", actor.user._id, {
    limit: 30,
    windowMs: 60 * 1000,
    message: "Too many requests. Please wait a moment and try again.",
  });
  if (limited) return limited;

  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    return jsonError("Invalid conversation id.", 400);
  }

  const conversation = await Conversation.findOne({
    _id: id,
    businessId: actor.businessId,
  });
  if (!conversation) return jsonError("Conversation not found.", 404);

  await Promise.all([
    Message.deleteMany({ conversationId: conversation._id }),
    Conversation.deleteOne({ _id: conversation._id }),
  ]);

  return jsonOk({ deleted: true });
}