import { getAdminActor } from "@/app/lib/access";
import { jsonError, jsonOk } from "@/app/lib/api";
import { processDueCampaigns } from "@/app/lib/campaigns";

export const runtime = "nodejs";

export async function POST(request) {
    const cronSecret = process.env.CRON_SECRET;
    const authHeader = request.headers.get("authorization") || "";

    // Ya to Cron secret match ho ya logged-in Admin call kare
    if (cronSecret && authHeader === `Bearer ${cronSecret}`) {
        const results = await processDueCampaigns();
        return jsonOk({ results });
    }

    const actor = await getAdminActor();
    if (!actor) return jsonError("Unauthorized.", 401);

    const results = await processDueCampaigns(actor.businessId);
    return jsonOk({ results });
}