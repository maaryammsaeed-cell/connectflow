import { getAdminActor } from "@/app/lib/access";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";
import { processCampaignBatch } from "@/app/lib/campaigns";
import { connectDB } from "@/app/lib/db";
import Campaign from "@/app/models/Campaign";
import CampaignRecipient from "@/app/models/CampaignRecipient";
import Conversation from "@/app/models/Conversation";

export const runtime = "nodejs";

export async function GET() {
    const actor = await getAdminActor();
    if (!actor) return jsonError("Admin access required.", 403);

    await connectDB();

    const [campaigns, contacts] = await Promise.all([
        Campaign.find({ businessId: actor.businessId })
            .sort({ createdAt: -1 })
            .limit(50)
            .lean(),
        Conversation.find({ businessId: actor.businessId })
            .select("customerName customerPhone tags marketingOptOut stage")
            .sort({ lastMessageAt: -1 })
            .lean(),
    ]);

    const tagSet = new Set();
    for (const c of contacts) {
        for (const t of c.tags || []) {
            if (t) tagSet.add(t);
        }
    }

    return jsonOk({
        campaigns,
        contacts,
        tags: [...tagSet].sort(),
    });
}

export async function POST(request) {
    const actor = await getAdminActor();
    if (!actor) return jsonError("Admin access required.", 403);

    const body = await readJson(request);
    const name = String(body?.name || "").trim();
    const templateName = String(body?.templateName || "").trim();
    const templateLanguage = String(body?.templateLanguage || "en_US").trim();
    const templateBody = String(body?.templateBody || "");
    const templateParams = Array.isArray(body?.templateParams)
        ? body.templateParams.map((p) => String(p ?? ""))
        : [];

    const targetMode = ["all", "tags", "contacts"].includes(body?.targetMode)
        ? body.targetMode
        : "contacts";
    const targetTags = Array.isArray(body?.targetTags) ? body.targetTags : [];
    const targetContactIds = Array.isArray(body?.targetContactIds)
        ? body.targetContactIds
        : [];

    const scheduledAt = body?.scheduledAt
        ? new Date(body.scheduledAt)
        : new Date();
    const throttleMs = Math.min(30000, Math.max(300, Number(body?.throttleMs) || 1500));
    const batchSize = Math.min(50, Math.max(1, Number(body?.batchSize) || 10));

    if (!name) return jsonError("Campaign name is required.", 400);
    if (!templateName) return jsonError("Please select an approved template.", 400);

    await connectDB();

    // Audience filter (Opted-out customers automatically excluded)
    const query = {
        businessId: actor.businessId,
        marketingOptOut: { $ne: true },
    };
    if (targetMode === "tags") {
        if (targetTags.length === 0) {
            return jsonError("Select at least one tag/segment.", 400);
        }
        query.tags = { $in: targetTags };
    } else if (targetMode === "contacts") {
        if (targetContactIds.length === 0) {
            return jsonError("Select at least one contact.", 400);
        }
        query._id = { $in: targetContactIds };
    }

    const recipients = await Conversation.find(query)
        .select("_id customerName customerPhone")
        .lean();

    if (recipients.length === 0) {
        return jsonError(
            "No eligible contacts found (opted-out contacts are excluded).",
            400
        );
    }

    const campaign = await Campaign.create({
        businessId: actor.businessId,
        createdBy: actor.user._id,
        name,
        templateName,
        templateLanguage,
        templateBody,
        templateParams,
        targetMode,
        targetTags,
        targetContactIds,
        scheduledAt,
        throttleMs,
        batchSize,
        status: "scheduled",
        stats: {
            total: recipients.length,
            pending: recipients.length,
            sent: 0,
            delivered: 0,
            read: 0,
            failed: 0,
            optedOut: 0,
        },
    });

    await CampaignRecipient.insertMany(
        recipients.map((r) => ({
            businessId: actor.businessId,
            campaignId: campaign._id,
            conversationId: r._id,
            customerName: r.customerName || "",
            customerPhone: r.customerPhone,
            status: "pending",
        }))
    );

    // Agar schedule time abhi ka hai to pehla throttled batch start kar do
    if (scheduledAt <= new Date()) {
        processCampaignBatch(campaign._id).catch((err) =>
            console.error("[campaign-start]", err)
        );
    }

    return jsonOk({ campaign }, 201);
}