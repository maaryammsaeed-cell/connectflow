import { getActor } from "@/app/lib/access";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";
import { AVAILABILITY_OPTIONS } from "@/app/lib/constants";
import User from "@/app/models/User";

export const runtime = "nodejs";

// Apna availability status change karna (employee header dropdown)
export async function PATCH(request) {
  const actor = await getActor();
  if (!actor) return jsonError("Not authenticated.", 401);

  const data = await readJson(request);

  if (!AVAILABILITY_OPTIONS.includes(data.availability)) {
    return jsonError("Invalid availability status.", 400);
  }

  await User.updateOne(
    { _id: actor.user._id },
    { $set: { availability: data.availability } }
  );

  return jsonOk({ availability: data.availability });
}
