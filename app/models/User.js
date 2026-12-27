import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },

    // Pending invite employees ka password empty hota hai; accept ke waqt set hota hai
    passwordHash: { type: String, default: "" },

    emailVerified: { type: Boolean, default: false },

    /* --- Role & team access --- */
    // "admin" = business owner, "employee" = staff/assistant
    role: {
      type: String,
      enum: ["admin", "employee"],
      default: "admin",
      index: true,
    },
    // Employee ka account jis business/admin ka hai (admin ke liye khud ka _id)
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    // Kis Business (tenant) ka member hai — admin aur employee dono ke liye
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Business",
      default: null,
      index: true,
    },
    active: { type: Boolean, default: true },
    availability: {
      type: String,
      enum: ["Available", "Away", "Busy"],
      default: "Available",
    },

    /* --- Invite flow (employee ko email invite) --- */
    inviteTokenHash: { type: String, default: null, index: true },
    inviteExpiresAt: { type: Date, default: null },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    invitedAt: { type: Date, default: null },

    /* --- 2-step verification (email OTP) --- */
    otpHash: { type: String, default: null },
    otpExpiresAt: { type: Date, default: null },
    otpAttempts: { type: Number, default: 0 },
    otpLastSentAt: { type: Date, default: null },

    /* --- Password reset (forgot password) --- */
    resetTokenHash: { type: String, default: null, index: true },
    resetExpiresAt: { type: Date, default: null },
    resetLastSentAt: { type: Date, default: null },

    /* --- Onboarding --- */
    onboardingStep: { type: Number, default: 1 },
    onboardingComplete: { type: Boolean, default: false },
    onboardingCompletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.models.User || mongoose.model("User", UserSchema);
