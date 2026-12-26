import { getAdminActor } from "@/app/lib/access";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";
import { decryptSecret } from "@/app/lib/secrets";
import {
    createWhatsAppTemplate,
    deleteWhatsAppTemplate,
    fetchAllWhatsAppTemplates,
    fetchWhatsAppTemplates,
    isWhatsAppConnected,
} from "@/app/lib/whatsapp";

export const runtime = "nodejs";

function getCreds(business) {
    if (!isWhatsAppConnected(business) || !business.whatsappWabaId) return null;
    return {
        wabaId: business.whatsappWabaId,
        token: decryptSecret(business.whatsappTokenEnc),
    };
}

export async function GET(request) {
    const actor = await getAdminActor();
    if (!actor) return jsonError("Admin access required.", 403);

    const creds = getCreds(actor.business);
    if (!creds) return jsonOk({ templates: [] });

    const { searchParams } = new URL(request.url);
    const showAll = searchParams.get("all") === "1";

    try {
        const templates = showAll
            ? await fetchAllWhatsAppTemplates(creds)
            : await fetchWhatsAppTemplates(creds);
        return jsonOk({ templates });
    } catch (err) {
        return jsonError(err.message || "Failed to fetch templates.", 502);
    }
}

export async function POST(request) {
    const actor = await getAdminActor();
    if (!actor) return jsonError("Admin access required.", 403);

    const creds = getCreds(actor.business);
    if (!creds) {
        return jsonError("Connect WhatsApp (with WABA ID) in Settings first.", 409);
    }

    const body = await readJson(request);
    const name = String(body?.name || "").trim();
    const bodyText = String(body?.bodyText || "").trim();
    const category = ["MARKETING", "UTILITY"].includes(body?.category)
        ? body.category
        : "MARKETING";
    const language = String(body?.language || "en_US").trim();
    const sampleValues = Array.isArray(body?.sampleValues)
        ? body.sampleValues
        : [];

    if (!name) return jsonError("Template name is required.", 400);
    if (!bodyText) return jsonError("Template message text is required.", 400);

    try {
        const result = await createWhatsAppTemplate({
            ...creds,
            name,
            category,
            language,
            bodyText,
            sampleValues,
        });
        return jsonOk({ created: result }, 201);
    } catch (err) {
        return jsonError(err.message || "Could not create template.", 400);
    }
}

export async function DELETE(request) {
    const actor = await getAdminActor();
    if (!actor) return jsonError("Admin access required.", 403);

    const creds = getCreds(actor.business);
    if (!creds) {
        return jsonError("Connect WhatsApp (with WABA ID) in Settings first.", 409);
    }

    const { searchParams } = new URL(request.url);
    const name = String(searchParams.get("name") || "").trim();
    if (!name) return jsonError("Template name is required.", 400);

    try {
        await deleteWhatsAppTemplate({ ...creds, name });
        return jsonOk({ deleted: true });
    } catch (err) {
        return jsonError(err.message || "Could not delete template.", 400);
    }
}