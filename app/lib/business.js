import { connectDB } from "@/app/lib/db";
import Business from "@/app/models/Business";
import User from "@/app/models/User";
import Conversation from "@/app/models/Conversation";
import Message from "@/app/models/Message";
import WebhookLog from "@/app/models/WebhookLog";
import { normalizeWhatsapp } from "@/app/lib/onboardingRules";

// Business profile ke woh fields jo onboarding/settings se set hote hain.
export const BUSINESS_PROFILE_FIELDS = [
  "name",
  "category",
  "email",
  "phone",
  "website",
  "address",
  "city",
  "country",
  "timezone",
  "businessType",
  "employees",
  "branches",
  "yearEstablished",
  "currency",
  "services",
  "otherServices",
  "workingDays",
  "openTime",
  "closeTime",
  "description",
];

// Purane User.business (embedded) se migrate karne ke liye fields
const LEGACY_BUSINESS_FIELDS = [
  ...BUSINESS_PROFILE_FIELDS,
  "whatsappNumber",
  "whatsappConnected",
  "whatsappConnectedAt",
  "whatsappPhoneNumberId",
  "whatsappWabaId",
];

function pickLegacyBusiness(raw) {
  if (!raw || typeof raw !== "object") return {};
  const out = {};
  for (const field of LEGACY_BUSINESS_FIELDS) {
    if (raw[field] !== undefined) out[field] = raw[field];
  }
  if (out.whatsappNumber) {
    out.whatsappNumber = normalizeWhatsapp(out.whatsappNumber);
  }
  return out;
}

// Admin ka Business dhoondhta hai; agar nahi hai to purane embedded data se
// bana deta hai aur purane businessId (admin._id) wale records ko naye
// Business._id par shift kar deta hai. Idempotent hai.
export async function ensureBusinessForAdmin(adminUser) {
  if (!adminUser?._id) return null;

  await connectDB();
  const userId = adminUser._id;

  let business = adminUser.businessId
    ? await Business.findById(adminUser.businessId).lean()
    : null;
  if (!business) {
    business = await Business.findOne({ ownerId: userId }).lean();
  }

  const needsLink =
    !business ||
    !adminUser.businessId ||
    String(adminUser.businessId) !== String(business._id);

  if (!business) {
    const rawUser = await User.collection.findOne({ _id: userId });
    const legacy = pickLegacyBusiness(rawUser?.business);

    try {
      const created = await Business.create({ ownerId: userId, ...legacy });
      business = created.toObject();
    } catch (error) {
      if (error?.code !== 11000) throw error;
      business = await Business.findOne({ ownerId: userId }).lean();
    }
  }

  if (!business) return null;

  if (needsLink) {
    // Purane records jinka businessId admin User._id tha
    await Promise.all([
      Conversation.updateMany(
        { businessId: userId },
        { $set: { businessId: business._id } }
      ),
      Message.updateMany(
        { businessId: userId },
        { $set: { businessId: business._id } }
      ),
      WebhookLog.updateMany(
        { businessId: userId },
        { $set: { businessId: business._id } }
      ),
    ]);

    // Pointer update + legacy embedded field cleanup (schema strict bypass)
    await User.collection.updateOne(
      { _id: userId },
      { $set: { businessId: business._id }, $unset: { business: "" } }
    );
  }

  return business;
}

// Sirf read ke liye: admin ke businessId/ownerId se Business nikalta hai
export async function getBusinessForAdmin(adminUser) {
  if (!adminUser?._id) return null;
  await connectDB();

  if (adminUser.businessId) {
    const byId = await Business.findById(adminUser.businessId).lean();
    if (byId) return byId;
  }
  return Business.findOne({ ownerId: adminUser._id }).lean();
}
