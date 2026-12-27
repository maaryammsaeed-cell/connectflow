import mongoose from "mongoose";

const ChannelSchema = new mongoose.Schema(
  {
    inApp: { type: Boolean, default: true },
    email: { type: Boolean, default: true },
    push: { type: Boolean, default: true },
  },
  { _id: false }
);

const NotificationPreferenceSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Business",
      required: true,
      unique: true,
      index: true,
    },
    events: {
      lead_created: { type: ChannelSchema, default: () => ({}) },
      appointment_scheduled: { type: ChannelSchema, default: () => ({}) },
      urgent_inquiry: { type: ChannelSchema, default: () => ({}) },
    },
    urgentKeywords: {
      type: [String],
      default: ["urgent", "emergency", "asap"],
    },
  },
  { timestamps: true }
);

export default mongoose.models.NotificationPreference ||
  mongoose.model("NotificationPreference", NotificationPreferenceSchema);
