import { getAdminActor } from "@/app/lib/access";
import { jsonError, jsonOk } from "@/app/lib/api";
import { decryptSecret } from "@/app/lib/secrets";
import { fetchWhatsAppTemplates, isWhatsAppConnected } from "@/app/lib/whatsapp";

export const runtime = "nodejs";

export async function GET() {
    const actor = await getAdminActor();
    if (!actor) return jsonError("Admin access required.", 403);

    const business = actor.business;
    if (!isWhatsAppConnected(business) || !business.whatsappWabaId) {
        return jsonError(
            "Connect WhatsApp (with WABA ID) in Settings first.",
            409
        );
    }

    try {
        const token = decryptSecret(business.whatsappTokenEnc);
        const templates = await fetchWhatsAppTemplates({
            wabaId: business.whatsappWabaId,
            token,
        });
        return jsonOk({ templates });
    } catch (err) {
        return jsonError(err.message || "Failed to fetch templates.", 502);
    }
}