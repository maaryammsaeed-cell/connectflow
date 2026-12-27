import mongoose from "mongoose";

const ConversationSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Business",
      required: true,
      index: true,
    },

    customerName: { type: String, default: "", trim: true },
    customerPhone: { type: String, required: true, trim: true },
    customerEmail: { type: String, default: "", trim: true },

    stage: { type: String, default: "New Lead" },
    status: { type: String, enum: ["open", "resolved"], default: "open" },
    // Display/legacy: assignee ka naam
    assignedTo: { type: String, default: "" },
    // Real assignment: employee/admin User ka ObjectId
    assignedToId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    // Lead details — inquiry/service aur lead kahan se aaya
    service: { type: String, default: "", trim: true },
    source: { type: String, default: "Manual", trim: true },

    unreadCount: { type: Number, default: 0, min: 0 },
    lastMessage: { type: String, default: "" },
    lastMessageAt: { type: Date, default: null },
    lastMessageDirection: {
      type: String,
      enum: ["in", "out", ""],
      default: "",
    },

    notes: { type: String, default: "" },
    reminderAt: { type: Date, default: null },
    reminderText: { type: String, default: "" },
    reminderCompletedAt: { type: Date, default: null },
        lastInboundAt: { type: Date, default: null },
    welcomeSentAt: { type: Date, default: null },
    awayLastSentAt: { type: Date, default: null },
    optedOutAt: { type: Date, default: null },
    lastKeywordRuleId: { type: String, default: "" },
    lastKeywordAt: { type: Date, default: null },

    tags: { type: [String], default: [] },
  },
  { timestamps: true }
);

ConversationSchema.index({ businessId: 1, lastMessageAt: -1 });
ConversationSchema.index({ businessId: 1, reminderAt: 1 });

export default mongoose.models.Conversation ||
  mongoose.model("Conversation", ConversationSchema);
