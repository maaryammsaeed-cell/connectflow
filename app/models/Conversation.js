import mongoose from "mongoose";

const StageHistorySchema = new mongoose.Schema(
  {
    stage: { type: String, required: true },
    changedAt: { type: Date, default: Date.now },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { _id: false }
);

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
    // Additive audit trail for stage transitions (used by range reports).
    stageHistory: { type: [StageHistorySchema], default: [] },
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
ConversationSchema.index({ businessId: 1, createdAt: 1 });
ConversationSchema.index({ businessId: 1, stage: 1 });
ConversationSchema.index({ businessId: 1, assignedToId: 1 });
ConversationSchema.index({ businessId: 1, "stageHistory.changedAt": 1 });

// Keep an accurate stage audit trail without changing callers that save docs.
ConversationSchema.pre("save", function recordStageHistory() {
  const stage = this.stage || "New Lead";

  if (this.isNew) {
    const changedAt = this.createdAt || new Date();
    this.stageHistory = [
      {
        stage,
        changedAt,
        changedBy: this.createdBy || null,
      },
    ];
    return;
  }

  if (!this.isModified("stage")) return;

  const history = Array.isArray(this.stageHistory) ? this.stageHistory : [];
  const last = history[history.length - 1];
  if (last?.stage === stage) return;

  const actorId = this.$locals?.stageActorId || null;
  this.stageHistory = [
    ...history,
    {
      stage,
      changedAt: new Date(),
      changedBy: actorId,
    },
  ];
});

export default mongoose.models.Conversation ||
  mongoose.model("Conversation", ConversationSchema);
