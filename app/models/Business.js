import mongoose from "mongoose";

// Har business/admin ka apna workspace (tenant) record.
// Pehle ye data User.business (embedded) mein tha; ab alag collection mein hai
// taake per-business WhatsApp credentials, limits aur team mapping ho sake.
const BusinessSchema = new mongoose.Schema(
  {
    // Is business ke owner/admin ka User _id
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },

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
    workingDays: {
      type: [String],
      default: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    },
    openTime: { type: String, default: "09:00" },
    closeTime: { type: String, default: "18:00" },
    description: { type: String, default: "" },

    /* --- WhatsApp Cloud API (per-business) --- */
    whatsappNumber: { type: String, default: "", trim: true },
    whatsappConnected: { type: Boolean, default: false },
    whatsappConnectedAt: { type: Date, default: null },
    // Meta Cloud API identifiers
    whatsappPhoneNumberId: { type: String, default: "", index: true },
    whatsappWabaId: { type: String, default: "" },
    // Encrypted permanent access token (AES-256-GCM, app/lib/secrets.js)
    whatsappTokenEnc: { type: String, default: "" },
    // Meta se verify hone ke baad display info
    whatsappDisplayNumber: { type: String, default: "" },
    whatsappVerifiedName: { type: String, default: "" },
    whatsappVerifiedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

BusinessSchema.index({ whatsappNumber: 1 });
BusinessSchema.index({ createdAt: 1 });

export default mongoose.models.Business ||
  mongoose.model("Business", BusinessSchema);
