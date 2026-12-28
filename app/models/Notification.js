import mongoose from "mongoose";

const NotificationSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Business",
      required: true,
      index: true,
    },
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    // lead_created | appointment_scheduled | urgent_inquiry | lead_assigned | reminder_assigned
    type: { type: String, required: true, index: true },
    title: { type: String, default: "", maxlength: 140 },
    body: { type: String, default: "", maxlength: 600 },
    link: { type: String, default: "", maxlength: 300 },
    entityId: { type: String, default: "" },
    // Stable per-event key; unique per business + recipient to block duplicates.
    dedupeKey: { type: String, required: true },
    // Optional key shared by events that should email only once (e.g. urgent
    // inquiry emails once per conversation per day; in-app/push still repeat).
    emailDedupeKey: { type: String, default: "" },

    // False when the business disabled the in-app channel for this event.
    // The document is still stored for dedupe / audit.
    inApp: { type: Boolean, default: true },
    readAt: { type: Date, default: null },

    // Email delivery state (kept on the owner's notification)
    emailClaimedAt: { type: Date, default: null },
    emailSentAt: { type: Date, default: null },
    emailError: { type: String, default: "" },

    // Browser push delivery state
    pushSentAt: { type: Date, default: null },
  },
  { timestamps: true }
);

NotificationSchema.index({
  businessId: 1,
  recipientId: 1,
  inApp: 1,
  readAt: 1,
  createdAt: -1,
});
NotificationSchema.index(
  { businessId: 1, recipientId: 1, dedupeKey: 1 },
  { unique: true }
);

export default mongoose.models.Notification ||
  mongoose.model("Notification", NotificationSchema);
