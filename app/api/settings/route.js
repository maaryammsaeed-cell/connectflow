import { getAdminActor } from "@/app/lib/access";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";
import {
  normalizeWhatsapp,
  validateStep1,
  validateStep2,
  validateStep3,
} from "@/app/lib/onboardingRules";
import User from "@/app/models/User";

export const runtime = "nodejs";

const BUSINESS_FIELDS = [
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

const ARRAY_FIELDS = ["services", "otherServices", "workingDays"];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function plainBusiness(user) {
  const raw = user.business?.toObject
    ? user.business.toObject()
    : user.business || {};
  const result = {};
  for (const field of BUSINESS_FIELDS) {
    const value = raw[field];
    if (ARRAY_FIELDS.includes(field)) {
      result[field] = Array.isArray(value) ? [...value] : [];
    } else {
      result[field] = value ?? "";
    }
  }
  return result;
}

function cleanArray(value, { unique = true, allowed = null, limit = 50 } = {}) {
  if (!Array.isArray(value)) return [];
  let list = value
    .map((item) => String(item ?? "").trim())
    .filter(Boolean);
  if (allowed) list = list.filter((item) => allowed.includes(item));
  if (unique) list = [...new Set(list)];
  return list.slice(0, limit);
}

// Business information (onboarding fields) update karna — sirf admin
export async function PATCH(request) {
  const actor = await getAdminActor();
  if (!actor) {
    return jsonError("Only the workspace admin can update settings.", 403);
  }

  const data = await readJson(request);
  const section = String(data.section || "");

  const user = await User.findById(actor.user._id);
  if (!user) return jsonError("Account not found.", 404);
  if (!user.business) user.business = {};

  if (section === "whatsapp") {
    const raw = String(data.whatsappNumber ?? "").trim();
    const errors = validateStep3({ whatsappNumber: raw });

    if (!errors.whatsappNumber) {
      const normalized = normalizeWhatsapp(raw);
      const taken = await User.findOne({
        _id: { $ne: user._id },
        "business.whatsappNumber": normalized,
      }).lean();

      if (taken) {
        errors.whatsappNumber = "This WhatsApp number is already in use.";
      } else {
        const previous = String(user.business.whatsappNumber || "");
        const changed = previous !== normalized;

        user.business.whatsappNumber = normalized;
        if (changed) {
          // Number change hone par purani Meta mapping reset karo
          user.business.whatsappPhoneNumberId = "";
          user.business.whatsappWabaId = "";
          user.business.whatsappConnected = true;
          user.business.whatsappConnectedAt = new Date();
        } else if (!user.business.whatsappConnected) {
          user.business.whatsappConnected = true;
          user.business.whatsappConnectedAt =
            user.business.whatsappConnectedAt || new Date();
        }

        await user.save();

        return jsonOk({
          changed,
          whatsappNumber: user.business.whatsappNumber,
          whatsappConnected: Boolean(user.business.whatsappConnected),
          whatsappConnectedAt: user.business.whatsappConnectedAt
            ? new Date(user.business.whatsappConnectedAt).toISOString()
            : null,
        });
      }
    }

    return jsonError("Please fix the highlighted fields.", 400, { errors });
  }

  if (section === "business") {
    const incoming =
      data.business && typeof data.business === "object" ? data.business : {};

    const current = plainBusiness(user);
    const merged = { ...current };

    for (const field of BUSINESS_FIELDS) {
      if (incoming[field] === undefined) continue;

      if (field === "workingDays") {
        merged[field] = cleanArray(incoming[field], {
          allowed: DAYS,
          limit: 7,
        });
      } else if (field === "services") {
        merged[field] = cleanArray(incoming[field], { limit: 10 });
      } else if (field === "otherServices") {
        merged[field] = cleanArray(incoming[field], { limit: 25 });
      } else {
        merged[field] = String(incoming[field] ?? "").trim();
      }
    }

    const errors = {
      ...validateStep1(merged),
      ...validateStep2(merged),
    };

    if (Object.keys(errors).length > 0) {
      return jsonError("Please fix the highlighted fields.", 400, { errors });
    }

    for (const field of BUSINESS_FIELDS) {
      user.business[field] = merged[field];
    }
    user.markModified("business");
    await user.save();

    return jsonOk({ business: plainBusiness(user) });
  }

  return jsonError("Invalid settings section.", 400);
}
