import mongoose from "mongoose";

const MessageSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Business",
      required: true,
      index: true,
    },

    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      index: true,
    },

    direction: { type: String, enum: ["in", "out"], required: true },
    body: { type: String, required: true, trim: true, maxlength: 4000 },

    // Meta ka message id (dedup + delivery status updates ke liye)
    waMessageId: { type: String, default: "", index: true },

    status: {
      type: String,
      enum: ["received", "queued", "sent", "delivered", "read", "failed"],
      default: "queued",
    },
        automated: { type: Boolean, default: false },
    automationType: { type: String, default: "" },
  },
  { timestamps: true }
);

MessageSchema.index({ conversationId: 1, createdAt: 1 });
MessageSchema.index({ businessId: 1, createdAt: 1, direction: 1 });

export default mongoose.models.Message ||
  mongoose.model("Message", MessageSchema);
