import { getAdminActor } from "@/app/lib/access";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";
import {
  normalizeWhatsapp,
  validateStep1,
  validateStep2,
  validateStep3,
} from "@/app/lib/onboardingRules";
import { BUSINESS_PROFILE_FIELDS } from "@/app/lib/business";
import { isWhatsAppConnected } from "@/app/lib/whatsapp";
import { limitKey } from "@/app/lib/rateLimit";
import { settingsSchema, validateBody } from "@/app/lib/schemas";
import Business from "@/app/models/Business";

export const runtime = "nodejs";

const ARRAY_FIELDS = ["services", "otherServices", "workingDays"];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function plainBusiness(business) {
  const raw = business?.toObject ? business.toObject() : business || {};
  const result = {};
  for (const field of BUSINESS_PROFILE_FIELDS) {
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

  const limited = limitKey("settings:update", actor.user._id, {
    limit: 60,
    windowMs: 60 * 1000,
    message: "Too many requests. Please wait a moment and try again.",
  });
  if (limited) return limited;

  const raw = await readJson(request);
  const parsed = validateBody(settingsSchema, raw);
  if (!parsed.ok) {
    return jsonError(parsed.error, 400, { errors: parsed.errors });
  }

  const data = parsed.data;
  const section = data.section;

  const business = await Business.findById(actor.businessId);
  if (!business) return jsonError("Business workspace not found.", 404);

  if (section === "whatsapp") {
    const raw = String(data.whatsappNumber ?? "").trim();
    const errors = validateStep3({ whatsappNumber: raw });

    if (!errors.whatsappNumber) {
      const normalized = normalizeWhatsapp(raw);
      const taken = await Business.findOne({
        _id: { $ne: business._id },
        whatsappNumber: normalized,
      }).lean();

      if (taken) {
        errors.whatsappNumber = "This WhatsApp number is already in use.";
      } else {
        const previous = String(business.whatsappNumber || "");
        const changed = previous !== normalized;

        // Sirf business profile/contact number update hota hai. Meta
        // connection (Phone Number ID / WABA / token) alag "Connect" flow
        // se hoti hai.
        business.whatsappNumber = normalized;
        await business.save();

        return jsonOk({
          changed,
          whatsappNumber: business.whatsappNumber,
          whatsappConnected: isWhatsAppConnected(business),
        });
      }
    }

    return jsonError("Please fix the highlighted fields.", 400, { errors });
  }

  if (section === "business") {
    const incoming =
      data.business && typeof data.business === "object" ? data.business : {};

    const current = plainBusiness(business);
    const merged = { ...current };

    for (const field of BUSINESS_PROFILE_FIELDS) {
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

    for (const field of BUSINESS_PROFILE_FIELDS) {
      business[field] = merged[field];
    }
    await business.save();

    return jsonOk({ business: plainBusiness(business) });
  }

  return jsonError("Invalid settings section.", 400);
}
