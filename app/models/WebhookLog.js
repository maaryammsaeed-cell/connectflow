import mongoose from "mongoose";

// Har incoming webhook request ka short diagnostic record.
// 7 din baad automatically delete ho jata hai (TTL index).
const WebhookLogSchema = new mongoose.Schema(
  {
    outcome: {
      type: String,
      enum: [
        "processed",
        "invalid_signature",
        "bad_json",
        "processing_error",
      ],
      default: "processed",
      index: true,
    },
    phoneNumberId: { type: String, default: "" },
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Business",
      default: null,
    },
    messagesSeen: { type: Number, default: 0 },
    messagesSaved: { type: Number, default: 0 },
    duplicates: { type: Number, default: 0 },
    statusesSeen: { type: Number, default: 0 },
    statusesUpdated: { type: Number, default: 0 },
    unmatchedPhoneNumberIds: { type: [String], default: [] },
    error: { type: String, default: "" },
    detail: { type: String, default: "" },
    rawBody: { type: String, default: "" },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

WebhookLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 7 });

export default mongoose.models.WebhookLog ||
  mongoose.model("WebhookLog", WebhookLogSchema);
