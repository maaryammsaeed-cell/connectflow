import { getAdminActor } from "@/app/lib/access";
import { jsonError, jsonOk } from "@/app/lib/api";
import { publicWhatsAppStatus } from "@/app/lib/whatsapp";

export const runtime = "nodejs";

// GET — safe WhatsApp connection status (token kabhi return nahi hota)
export async function GET() {
  const actor = await getAdminActor();
  if (!actor) {
    return jsonError("Only the workspace admin can view WhatsApp settings.", 403);
  }

  return jsonOk({ status: publicWhatsAppStatus(actor.business) });
}
