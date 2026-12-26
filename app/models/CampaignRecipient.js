import mongoose from "mongoose";

const CampaignRecipientSchema = new mongoose.Schema(
    {
        businessId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Business",
            required: true,
            index: true,
        },
        campaignId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Campaign",
            required: true,
            index: true,
        },
        conversationId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Conversation",
            required: true,
        },
        customerName: { type: String, default: "" },
        customerPhone: { type: String, required: true },

        status: {
            type: String,
            enum: ["pending", "sent", "delivered", "read", "failed", "opted_out"],
            default: "pending",
            index: true,
        },
        waMessageId: { type: String, default: "", index: true },
        error: { type: String, default: "" },
        sentAt: { type: Date, default: null },
        deliveredAt: { type: Date, default: null },
        readAt: { type: Date, default: null },
    },
    { timestamps: true }
);

CampaignRecipientSchema.index({ campaignId: 1, status: 1 });

export default mongoose.models.CampaignRecipient ||
    mongoose.model("CampaignRecipient", CampaignRecipientSchema);