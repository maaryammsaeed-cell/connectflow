import mongoose from "mongoose";

const AutomationLogSchema = new mongoose.Schema(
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
      default: null,
      index: true,
    },
    type: { type: String, default: "" }, // welcome, away, keyword, assignment, opt_out
    status: {
      type: String,
      enum: ["sent", "failed", "skipped", "done"],
      default: "sent",
    },
    detail: { type: String, default: "" },
    error: { type: String, default: "" },
  },
  { timestamps: true }
);

AutomationLogSchema.index({ businessId: 1, createdAt: -1 });

export default mongoose.models.AutomationLog ||
  mongoose.model("AutomationLog", AutomationLogSchema);