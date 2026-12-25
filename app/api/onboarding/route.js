import { connectDB } from "@/app/lib/db";
import User from "@/app/models/User";
import Business from "@/app/models/Business";
import { getSession } from "@/app/lib/auth";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";
import { normalizeWhatsapp, validateStep } from "@/app/lib/onboardingRules";
import {
  BUSINESS_PROFILE_FIELDS,
  ensureBusinessForAdmin,
} from "@/app/lib/business";
import { limitKey } from "@/app/lib/rateLimit";
import { onboardingSchema, validateBody } from "@/app/lib/schemas";

export const runtime = "nodejs";

// Onboarding se business profile fields hi update ho sakte hain
const ONBOARDING_FIELDS = [...BUSINESS_PROFILE_FIELDS, "whatsappNumber"];

export async function POST(request) {
  const session = await getSession();
  if (!session) return jsonError("Please log in again.", 401);

  const limited = limitKey("onboarding:save", String(session.id), {
    limit: 120,
    windowMs: 60 * 1000,
    message: "Too many requests. Please wait a moment and try again.",
  });
  if (limited) return limited;

  const raw = await readJson(request);
  const parsed = validateBody(onboardingSchema, raw);
  if (!parsed.ok) {
    return jsonError(parsed.error, 400, { errors: parsed.errors });
  }

  const { step, business, fields, complete } = parsed.data;
  const mode = parsed.data.mode === "check" ? "check" : "save";

  // Final save par business information aur business setup dono validate karo
  let errors = complete
    ? {
        ...validateStep(1, business),
        ...validateStep(2, business),
        ...(step === 3 ? validateStep(3, business) : {}),
      }
    : validateStep(step, business);

  // Live check: sirf wahi fields return karo jo client ne maange hain
  if (Array.isArray(fields)) {
    const only = {};
    for (const field of fields) {
      if (errors[field]) only[field] = errors[field];
    }
    errors = only;
  }

  await connectDB();

  const user = await User.findById(session.id);
  if (!user) return jsonError("Account not found.", 404);
  if (user.role === "employee") {
    return jsonError("Only a business owner can complete onboarding.", 403);
  }

  const businessRecord = await ensureBusinessForAdmin(user);
  if (!businessRecord) {
    return jsonError("Business workspace not found. Please try again.", 500);
  }

  if (!errors.whatsappNumber && business.whatsappNumber) {
    const number = normalizeWhatsapp(business.whatsappNumber);
    if (number) {
      const taken = await Business.findOne({
        whatsappNumber: number,
        _id: { $ne: businessRecord._id },
      }).lean();
      if (taken) errors.whatsappNumber = "This WhatsApp number is already in use.";
    }
  }

  if (Object.keys(errors).length > 0) {
    return jsonError("Please fix the highlighted fields.", 400, { errors });
  }

  if (mode === "check") return jsonOk({ valid: true });

  const businessDoc = await Business.findById(businessRecord._id);
  if (!businessDoc) {
    return jsonError("Business workspace not found. Please try again.", 500);
  }

  for (const field of ONBOARDING_FIELDS) {
    if (business[field] !== undefined) {
      businessDoc[field] = business[field];
    }
  }
  if (business.whatsappNumber !== undefined) {
    businessDoc.whatsappNumber = normalizeWhatsapp(business.whatsappNumber);
  }

  user.onboardingStep = step;

  if (complete) {
    // NOTE: WhatsApp connection yahan se nahi hoti. Number sirf business
    // profile/contact detail hai — Meta connect Settings → WhatsApp
    // Integration se verify hota hai.
    user.onboardingComplete = true;
    user.onboardingCompletedAt = new Date();
  }

  await businessDoc.save();
  await user.save();

  return jsonOk({ onboardingComplete: user.onboardingComplete });
}
