import { getAdminActor } from "@/app/lib/access";
import { jsonError, jsonOk } from "@/app/lib/api";
import Business from "@/app/models/Business";
import { decryptSecret } from "@/app/lib/secrets";
import { limitKey } from "@/app/lib/rateLimit";
import {
  publicWhatsAppStatus,
  unsubscribeAppFromWaba,
} from "@/app/lib/whatsapp";

export const runtime = "nodejs";

// POST — WhatsApp connection hatao (encrypted token + Meta IDs clear).
// Business ka profile WhatsApp number (whatsappNumber) barqarar rehta hai.
export async function POST() {
  const actor = await getAdminActor();
  if (!actor) {
    return jsonError("Only the workspace admin can disconnect WhatsApp.", 403);
  }

  const limited = limitKey("whatsapp:disconnect", actor.businessId, {
    limit: 20,
    windowMs: 60 * 60 * 1000,
    message:
      "Too many WhatsApp disconnect attempts. Please wait before trying again.",
  });
  if (limited) return limited;

  const business = await Business.findById(actor.businessId);
  if (!business) {
    return jsonError("Business workspace not found.", 404);
  }

  // Best-effort: Meta par app subscription hata do. Fail ho to bhi local
  // disconnect ho jana chahiye.
  if (business.whatsappWabaId && business.whatsappTokenEnc) {
    try {
      const token = decryptSecret(business.whatsappTokenEnc);
      await unsubscribeAppFromWaba({
        wabaId: business.whatsappWabaId,
        token,
      });
    } catch {
      // ignore — token invalid/expired ho sakta hai
    }
  }

  business.whatsappPhoneNumberId = "";
  business.whatsappWabaId = "";
  business.whatsappTokenEnc = "";
  business.whatsappDisplayNumber = "";
  business.whatsappVerifiedName = "";
  business.whatsappVerifiedAt = null;
  business.whatsappConnected = false;
  business.whatsappConnectedAt = null;
  await business.save();

  return jsonOk({ status: publicWhatsAppStatus(business) });
}
