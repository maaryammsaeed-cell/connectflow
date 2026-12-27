import mongoose from "mongoose";
import { getActor } from "@/app/lib/access";
import { jsonError, jsonOk } from "@/app/lib/api";
import { serializeNotification } from "@/app/lib/notificationView";
import Notification from "@/app/models/Notification";

export const runtime = "nodejs";

// Mark one notification as read. Scoped to the caller's business + user.
export async function PATCH(request, { params }) {
  const actor = await getActor();
  if (!actor) return jsonError("Not authenticated.", 401);

  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    return jsonError("Invalid notification id.", 400);
  }

  const scope = {
    _id: id,
    businessId: actor.businessId,
    recipientId: actor.user._id,
    inApp: true,
  };

  const notification = await Notification.findOneAndUpdate(
    scope,
    { $set: { readAt: new Date() } },
    { new: true }
  ).lean();

  if (!notification) return jsonError("Notification not found.", 404);

  const unreadCount = await Notification.countDocuments({
    businessId: actor.businessId,
    recipientId: actor.user._id,
    inApp: true,
    readAt: null,
  });

  return jsonOk({
    notification: serializeNotification(notification),
    unreadCount,
  });
}
