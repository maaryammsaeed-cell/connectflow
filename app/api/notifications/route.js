import { getActor } from "@/app/lib/access";
import { jsonError, jsonOk } from "@/app/lib/api";
import { serializeNotification } from "@/app/lib/notificationView";
import Notification from "@/app/models/Notification";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// List notifications for the signed-in user inside their current business.
export async function GET(request) {
  const actor = await getActor();
  if (!actor) return jsonError("Not authenticated.", 401);

  const { searchParams } = new URL(request.url);
  const rawLimit = Number(searchParams.get("limit") || 20);
  const limit = Math.min(
    Math.max(Number.isFinite(rawLimit) ? Math.trunc(rawLimit) : 20, 1),
    50
  );
  const unreadOnly = searchParams.get("unread") === "1";

  const base = {
    businessId: actor.businessId,
    recipientId: actor.user._id,
    inApp: true,
  };

  const [docs, unreadCount] = await Promise.all([
    Notification.find(unreadOnly ? { ...base, readAt: null } : base)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean(),
    Notification.countDocuments({ ...base, readAt: null }),
  ]);

  return jsonOk({
    notifications: docs.map(serializeNotification),
    unreadCount,
  });
}
