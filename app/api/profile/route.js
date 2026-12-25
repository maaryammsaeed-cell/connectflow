import { getActor } from "@/app/lib/access";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";
import { limitKey } from "@/app/lib/rateLimit";
import { profilePatchSchema, validateBody } from "@/app/lib/schemas";
import User from "@/app/models/User";

export const runtime = "nodejs";

// Apna availability status change karna (employee header dropdown)
export async function PATCH(request) {
  const actor = await getActor();
  if (!actor) return jsonError("Not authenticated.", 401);

  const limited = limitKey("profile:update", actor.user._id, {
    limit: 60,
    windowMs: 60 * 1000,
    message: "Too many requests. Please wait a moment and try again.",
  });
  if (limited) return limited;

  const parsed = validateBody(profilePatchSchema, await readJson(request));
  if (!parsed.ok) {
    return jsonError(parsed.error, 400, { errors: parsed.errors });
  }

  const availability = parsed.data.availability;

  await User.updateOne(
    { _id: actor.user._id },
    { $set: { availability } }
  );

  return jsonOk({ availability });
}
