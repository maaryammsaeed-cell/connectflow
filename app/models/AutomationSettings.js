import mongoose from "mongoose";

const KeywordRuleSchema = new mongoose.Schema(
  {
    enabled: { type: Boolean, default: true },
    name: { type: String, default: "", trim: true, maxlength: 80 },
    keywords: { type: [String], default: [] },
    matchType: {
      type: String,
      enum: ["contains", "exact"],
      default: "contains",
    },
    replyText: { type: String, default: "", trim: true, maxlength: 1000 },
  },
  { _id: true }
);

const AutomationSettingsSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Business",
      required: true,
      unique: true,
      index: true,
    },
    enabled: { type: Boolean, default: false },
    timezone: { type: String, default: "Asia/Karachi" },
    businessHours: {
      days: { type: [Number], default: [1, 2, 3, 4, 5, 6] },
      open: { type: String, default: "10:00" },
      close: { type: String, default: "18:00" },
    },
    welcome: {
      enabled: { type: Boolean, default: false },
      text: { type: String, default: "", trim: true, maxlength: 1000 },
    },
    away: {
      enabled: { type: Boolean, default: false },
      text: { type: String, default: "", trim: true, maxlength: 1000 },
      cooldownHours: { type: Number, default: 12, min: 1, max: 72 },
    },
    keywords: { type: [KeywordRuleSchema], default: [] },
    assignment: {
      enabled: { type: Boolean, default: false },
      strategy: {
        type: String,
        enum: ["round_robin"],
        default: "round_robin",
      },
      employeeIds: [
        { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      ],
      nextIndex: { type: Number, default: 0, min: 0 },
    },
  },
  { timestamps: true }
);

export default mongoose.models.AutomationSettings ||
  mongoose.model("AutomationSettings", AutomationSettingsSchema);