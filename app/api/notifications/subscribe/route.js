import { getActor } from "@/app/lib/access";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";
import { limitKey } from "@/app/lib/rateLimit";
import {
  pushSubscribeSchema,
  pushUnsubscribeSchema,
  validateBody,
} from "@/app/lib/schemas";
import PushSubscription from "@/app/models/PushSubscription";

export const runtime = "nodejs";

// Save the browser push subscription for the signed-in business owner.
export async function POST(request) {
  const actor = await getActor();
  if (!actor) return jsonError("Not authenticated.", 401);
  if (!actor.isAdmin) {
    return jsonError(
      "Browser notifications are available for the business owner only.",
      403
    );
  }

  const limited = limitKey("notifications:subscribe", actor.user._id, {
    limit: 30,
    windowMs: 60 * 1000,
    message: "Too many requests. Please wait a moment and try again.",
  });
  if (limited) return limited;

  const parsed = validateBody(pushSubscribeSchema, await readJson(request));
  if (!parsed.ok) {
    return jsonError(parsed.error, 400, { errors: parsed.errors });
  }

  const { endpoint, keys } = parsed.data;
  const userAgent = String(request.headers.get("user-agent") || "").slice(0, 400);

  await PushSubscription.findOneAndUpdate(
    { endpoint },
    {
      $set: {
        businessId: actor.businessId,
        userId: actor.user._id,
        keys: { p256dh: keys.p256dh, auth: keys.auth },
        userAgent,
      },
    },
    { upsert: true, setDefaultsOnInsert: true }
  );

  return jsonOk({ subscribed: true });
}

// Remove this browser's push subscription for the signed-in business owner.
export async function DELETE(request) {
  const actor = await getActor();
  if (!actor) return jsonError("Not authenticated.", 401);

  const parsed = validateBody(pushUnsubscribeSchema, await readJson(request));
  if (!parsed.ok) {
    return jsonError(parsed.error, 400, { errors: parsed.errors });
  }

  const result = await PushSubscription.deleteOne({
    endpoint: parsed.data.endpoint,
    businessId: actor.businessId,
    userId: actor.user._id,
  });

  return jsonOk({ removed: (result.deletedCount || 0) > 0 });
}
