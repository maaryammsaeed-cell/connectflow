import mongoose from "mongoose";
import { getAdminActor } from "@/app/lib/access";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";
import { processCampaignBatch } from "@/app/lib/campaigns";
import { connectDB } from "@/app/lib/db";
import Campaign from "@/app/models/Campaign";
import CampaignRecipient from "@/app/models/CampaignRecipient";

export const runtime = "nodejs";

export async function GET(_req, { params }) {
    const actor = await getAdminActor();
    if (!actor) return jsonError("Admin access required.", 403);

    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return jsonError("Invalid id.", 400);

    await connectDB();

    const campaign = await Campaign.findOne({
        _id: id,
        businessId: actor.businessId,
    }).lean();
    if (!campaign) return jsonError("Campaign not found.", 404);

    const recipients = await CampaignRecipient.find({
        campaignId: campaign._id,
        businessId: actor.businessId,
    })
        .sort({ updatedAt: -1 })
        .limit(500)
        .lean();

    return jsonOk({ campaign, recipients });
}

export async function PATCH(request, { params }) {
    const actor = await getAdminActor();
    if (!actor) return jsonError("Admin access required.", 403);

    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return jsonError("Invalid id.", 400);

    const body = await readJson(request);
    const action = body?.action;

    await connectDB();
    const campaign = await Campaign.findOne({
        _id: id,
        businessId: actor.businessId,
    });
    if (!campaign) return jsonError("Campaign not found.", 404);

    if (action === "pause" && campaign.status === "sending") {
        campaign.status = "paused";
        await campaign.save();
    } else if (action === "resume" && campaign.status === "paused") {
        campaign.status = "sending";
        await campaign.save();
        processCampaignBatch(campaign._id).catch(console.error);
    } else if (action === "process_batch") {
        await processCampaignBatch(campaign._id);
    }

    const updated = await Campaign.findById(campaign._id).lean();
    return jsonOk({ campaign: updated });
}

export async function DELETE(_req, { params }) {
    const actor = await getAdminActor();
    if (!actor) return jsonError("Admin access required.", 403);

    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return jsonError("Invalid id.", 400);

    await connectDB();
    await CampaignRecipient.deleteMany({
        campaignId: id,
        businessId: actor.businessId,
    });
    await Campaign.deleteOne({ _id: id, businessId: actor.businessId });

    return jsonOk({ deleted: true });
}