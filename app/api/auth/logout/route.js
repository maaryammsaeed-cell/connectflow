import { destroySession } from "@/app/lib/auth";
import { jsonOk } from "@/app/lib/api";

export const runtime = "nodejs";

export async function POST() {
  await destroySession();
  return jsonOk({ message: "Logged out." });
}
