import mongoose from "mongoose";

const CampaignSchema = new mongoose.Schema(
    {
        businessId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Business",
            required: true,
            index: true,
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },
        name: { type: String, required: true, trim: true, maxlength: 120 },

        // Meta-approved template details
        templateName: { type: String, required: true, trim: true },
        templateLanguage: { type: String, default: "en_US", trim: true },
        templateBody: { type: String, default: "" },
        templateParams: { type: [String], default: [] },

        // Audience targeting
        targetMode: {
            type: String,
            enum: ["all", "tags", "contacts"],
            default: "contacts",
        },
        targetTags: { type: [String], default: [] },
        targetContactIds: {
            type: [mongoose.Schema.Types.ObjectId],
            ref: "Conversation",
            default: [],
        },

        // Schedule & Throttling
        scheduledAt: { type: Date, default: Date.now, index: true },
        startedAt: { type: Date, default: null },
        completedAt: { type: Date, default: null },
        throttleMs: { type: Number, default: 1500, min: 300, max: 30000 },
        batchSize: { type: Number, default: 10, min: 1, max: 50 },

        status: {
            type: String,
            enum: ["scheduled", "sending", "paused", "completed", "failed"],
            default: "scheduled",
            index: true,
        },

        stats: {
            total: { type: Number, default: 0 },
            pending: { type: Number, default: 0 },
            sent: { type: Number, default: 0 },
            delivered: { type: Number, default: 0 },
            read: { type: Number, default: 0 },
            failed: { type: Number, default: 0 },
            optedOut: { type: Number, default: 0 },
        },
    },
    { timestamps: true }
);

CampaignSchema.index({ businessId: 1, createdAt: -1 });

export default mongoose.models.Campaign ||
    mongoose.model("Campaign", CampaignSchema);