import { connectDB } from "@/app/lib/db";
import User from "@/app/models/User";
import { getSession } from "@/app/lib/auth";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";
import { normalizeWhatsapp, validateStep } from "@/app/lib/onboardingRules";

export const runtime = "nodejs";

export async function POST(request) {
  const session = await getSession();
  if (!session) return jsonError("Please log in again.", 401);

  const body = await readJson(request);
  const mode = body.mode === "check" ? "check" : "save";
  const step = Math.min(Math.max(Number(body.step) || 1, 1), 3);
  const business = body.business || {};

  let errors = validateStep(step, business);

  // Live check: sirf wahi fields return karo jo client ne maange hain
  if (Array.isArray(body.fields)) {
    const only = {};
    for (const field of body.fields) {
      if (errors[field]) only[field] = errors[field];
    }
    errors = only;
  }

  await connectDB();

  if (!errors.whatsappNumber && business.whatsappNumber) {
    const number = normalizeWhatsapp(business.whatsappNumber);
    if (number) {
      const taken = await User.findOne({
        "business.whatsappNumber": number,
        _id: { $ne: session.id },
      }).lean();
      if (taken) errors.whatsappNumber = "This WhatsApp number is already in use.";
    }
  }

  if (Object.keys(errors).length > 0) {
    return jsonError("Please fix the highlighted fields.", 400, { errors });
  }

  if (mode === "check") return jsonOk({ valid: true });

  const user = await User.findById(session.id);
  if (!user) return jsonError("Account not found.", 404);

  user.business = {
    ...(user.business?.toObject?.() || {}),
    ...business,
    whatsappNumber: normalizeWhatsapp(business.whatsappNumber),
  };
  user.onboardingStep = step;

  if (body.complete) {
    user.business.whatsappConnected = true;
    user.business.whatsappConnectedAt = new Date();
    user.onboardingComplete = true;
    user.onboardingCompletedAt = new Date();
  }

  await user.save();
  return jsonOk({ onboardingComplete: user.onboardingComplete });
}
