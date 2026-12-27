import { getAdminActor } from "@/app/lib/access";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";
import { NOTIFICATION_EVENTS } from "@/app/lib/notificationDefaults";
import { getNotificationPreferences } from "@/app/lib/notifications";
import { limitKey } from "@/app/lib/rateLimit";
import {
  notificationPreferencesSchema,
  validateBody,
} from "@/app/lib/schemas";
import NotificationPreference from "@/app/models/NotificationPreference";

export const runtime = "nodejs";

function pushConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY
  );
}

// Only the business owner/admin can read or change notification preferences.
export async function GET() {
  const actor = await getAdminActor();
  if (!actor) {
    return jsonError("Only the workspace admin can manage notification settings.", 403);
  }

  const preferences = await getNotificationPreferences(actor.businessId);

  return jsonOk({
    preferences,
    events: NOTIFICATION_EVENTS,
    pushConfigured: pushConfigured(),
  });
}

export async function PUT(request) {
  const actor = await getAdminActor();
  if (!actor) {
    return jsonError("Only the workspace admin can manage notification settings.", 403);
  }

  const limited = limitKey("notifications:preferences", actor.user._id, {
    limit: 30,
    windowMs: 60 * 1000,
    message: "Too many requests. Please wait a moment and try again.",
  });
  if (limited) return limited;

  const parsed = validateBody(
    notificationPreferencesSchema,
    await readJson(request)
  );
  if (!parsed.ok) {
    return jsonError(parsed.error, 400, { errors: parsed.errors });
  }

  const data = parsed.data;
  const urgentKeywords = [
    ...new Set(
      (data.urgentKeywords || [])
        .map((keyword) => String(keyword || "").trim().toLowerCase())
        .filter(Boolean)
    ),
  ].slice(0, 20);

  await NotificationPreference.findOneAndUpdate(
    { businessId: actor.businessId },
    {
      $set: {
        events: data.events,
        urgentKeywords,
      },
    },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  ).lean();

  const preferences = await getNotificationPreferences(actor.businessId);

  return jsonOk({ preferences, events: NOTIFICATION_EVENTS });
}
