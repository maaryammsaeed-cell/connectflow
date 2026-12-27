import { getActor } from "@/app/lib/access";
import { jsonError, jsonOk } from "@/app/lib/api";
import Notification from "@/app/models/Notification";

export const runtime = "nodejs";

// Mark all in-app notifications for the signed-in user as read.
export async function POST() {
  const actor = await getActor();
  if (!actor) return jsonError("Not authenticated.", 401);

  const result = await Notification.updateMany(
    {
      businessId: actor.businessId,
      recipientId: actor.user._id,
      inApp: true,
      readAt: null,
    },
    { $set: { readAt: new Date() } }
  );

  return jsonOk({ updated: result.modifiedCount || 0, unreadCount: 0 });
}
