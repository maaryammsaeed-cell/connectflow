import mongoose from "mongoose";

// Atomic lock per conversation/day so a repeated urgent message creates new
// in-app + push notifications but the email goes out only once.
const NotificationEmailClaimSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, index: true },
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Business",
      default: null,
    },
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    notificationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Notification",
      default: null,
    },
    createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 7 },
  },
  { versionKey: false }
);

export default mongoose.models.NotificationEmailClaim ||
  mongoose.model("NotificationEmailClaim", NotificationEmailClaimSchema);
