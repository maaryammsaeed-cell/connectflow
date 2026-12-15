import mongoose from "mongoose";

const BusinessSchema = new mongoose.Schema(
  {
    name: { type: String, default: "" },
    category: { type: String, default: "" },
    email: { type: String, default: "" },
    phone: { type: String, default: "" },
    website: { type: String, default: "" },
    address: { type: String, default: "" },
    city: { type: String, default: "" },
    country: { type: String, default: "Pakistan" },
    timezone: { type: String, default: "Asia/Karachi" },
    businessType: { type: String, default: "" },
employees: { type: String, default: "" },
branches: { type: String, default: "" },
yearEstablished: { type: String, default: "" },
currency: { type: String, default: "PKR - Pakistani Rupee" },
services: { type: [String], default: [] },
otherServices: { type: [String], default: [] },
workingDays: { type: [String], default: ["Mon", "Tue", "Wed", "Thu", "Fri"] },
openTime: { type: String, default: "09:00" },
closeTime: { type: String, default: "18:00" },
    description: { type: String, default: "" },
    whatsappNumber: { type: String, default: "" },
    whatsappConnected: { type: Boolean, default: false },
    whatsappConnectedAt: { type: Date, default: null },
  },
  { _id: false }
);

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

    passwordHash: { type: String, required: true },

    emailVerified: { type: Boolean, default: false },

    /* --- 2-step verification (email OTP) --- */
    otpHash: { type: String, default: null },
    otpExpiresAt: { type: Date, default: null },
    otpAttempts: { type: Number, default: 0 },
    otpLastSentAt: { type: Date, default: null },

    /* --- Business onboarding --- */
    business: { type: BusinessSchema, default: () => ({}) },
    onboardingStep: { type: Number, default: 1 },
    onboardingComplete: { type: Boolean, default: false },
    onboardingCompletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.models.User || mongoose.model("User", UserSchema);