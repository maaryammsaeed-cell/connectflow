import { connectDB } from "@/app/lib/db";
import { decryptSecret } from "@/app/lib/secrets";
import {
    isWhatsAppConnected,
    sendWhatsAppTemplate,
    toWhatsAppNumber,
} from "@/app/lib/whatsapp";
import Business from "@/app/models/Business";
import Campaign from "@/app/models/Campaign";
import CampaignRecipient from "@/app/models/CampaignRecipient";
import Conversation from "@/app/models/Conversation";
import Message from "@/app/models/Message";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Campaign ke stats DB se sync karta hai
export async function syncCampaignStats(campaignId) {
    const counts = await CampaignRecipient.aggregate([
        { $match: { campaignId } },
        { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);
    const map = Object.fromEntries(counts.map((c) => [c._id, c.count]));
    const total = Object.values(map).reduce((a, b) => a + b, 0);

    await Campaign.updateOne(
        { _id: campaignId },
        {
            $set: {
                "stats.total": total,
                "stats.pending": map.pending || 0,
                "stats.sent": (map.sent || 0) + (map.delivered || 0) + (map.read || 0),
                "stats.delivered": (map.delivered || 0) + (map.read || 0),
                "stats.read": map.read || 0,
                "stats.failed": map.failed || 0,
                "stats.optedOut": map.opted_out || 0,
            },
        }
    );
}

// Ek campaign ka 1 throttled batch send karta hai
export async function processCampaignBatch(campaignId) {
    await connectDB();

    const campaign = await Campaign.findById(campaignId);
    if (!campaign) return { processed: 0, done: true };
    if (campaign.status === "paused" || campaign.status === "completed") {
        return { processed: 0, done: true };
    }

    const business = await Business.findById(campaign.businessId).lean();
    if (!isWhatsAppConnected(business)) {
        campaign.status = "failed";
        await campaign.save();
        throw new Error("WhatsApp is not connected for this business.");
    }

    const token = decryptSecret(business.whatsappTokenEnc);
    const phoneNumberId = business.whatsappPhoneNumberId;

    if (campaign.status === "scheduled") {
        campaign.status = "sending";
        campaign.startedAt = new Date();
        await campaign.save();
    }

    const pending = await CampaignRecipient.find({
        campaignId: campaign._id,
        status: "pending",
    })
        .limit(campaign.batchSize || 10)
        .lean();

    if (pending.length === 0) {
        campaign.status = "completed";
        campaign.completedAt = new Date();
        await campaign.save();
        await syncCampaignStats(campaign._id);
        return { processed: 0, done: true };
    }

    let processed = 0;

    for (const item of pending) {
        // Send karne se pehle latest opt-out check
        const conv = await Conversation.findById(item.conversationId)
            .select("marketingOptOut customerPhone")
            .lean();

        if (!conv || conv.marketingOptOut) {
            await CampaignRecipient.updateOne(
                { _id: item._id },
                { $set: { status: "opted_out", error: "Customer opted out (STOP)" } }
            );
            processed += 1;
            continue;
        }

        const to = toWhatsAppNumber(conv.customerPhone || item.customerPhone);
        if (!to) {
            await CampaignRecipient.updateOne(
                { _id: item._id },
                { $set: { status: "failed", error: "Invalid phone number" } }
            );
            processed += 1;
            continue;
        }

        try {
            const sent = await sendWhatsAppTemplate({
                phoneNumberId,
                token,
                to,
                templateName: campaign.templateName,
                languageCode: campaign.templateLanguage || "en_US",
                bodyParams: campaign.templateParams || [],
            });

            await CampaignRecipient.updateOne(
                { _id: item._id },
                {
                    $set: {
                        status: "sent",
                        waMessageId: sent.id,
                        sentAt: new Date(),
                    },
                }
            );

            // Inbox history mein bhi save karein
            const preview = `[Campaign: ${campaign.name}] ${campaign.templateBody || campaign.templateName
                }`.slice(0, 4000);

            await Message.create({
                businessId: campaign.businessId,
                conversationId: item.conversationId,
                direction: "out",
                body: preview,
                status: "sent",
                waMessageId: sent.id,
            });

            await Conversation.updateOne(
                { _id: item.conversationId },
                {
                    $set: {
                        lastMessage: preview.slice(0, 140),
                        lastMessageAt: new Date(),
                        lastMessageDirection: "out",
                    },
                }
            );
        } catch (err) {
            await CampaignRecipient.updateOne(
                { _id: item._id },
                { $set: { status: "failed", error: err?.message || "Send failed" } }
            );
        }

        processed += 1;

        // Throttled sending: har message ke darmiyan delay
        if (campaign.throttleMs > 0) {
            await sleep(campaign.throttleMs);
        }
    }

    // Check if any pending remain
    const remaining = await CampaignRecipient.countDocuments({
        campaignId: campaign._id,
        status: "pending",
    });

    if (remaining === 0) {
        await Campaign.updateOne(
            { _id: campaign._id },
            { $set: { status: "completed", completedAt: new Date() } }
        );
    }

    await syncCampaignStats(campaign._id);
    return { processed, done: remaining === 0 };
}

// Saare due scheduled/sending campaigns ko process karta hai
export async function processDueCampaigns(businessId = null) {
    await connectDB();

    const filter = {
        status: { $in: ["scheduled", "sending"] },
        scheduledAt: { $lte: new Date() },
    };
    if (businessId) filter.businessId = businessId;

    const due = await Campaign.find(filter).limit(5).lean();
    const results = [];

    for (const camp of due) {
        const res = await processCampaignBatch(camp._id);
        results.push({ campaignId: String(camp._id), ...res });
    }

    return results;
}