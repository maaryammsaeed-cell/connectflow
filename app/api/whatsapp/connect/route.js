import { getAdminActor } from "@/app/lib/access";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";
import Business from "@/app/models/Business";
import { encryptSecret } from "@/app/lib/secrets";
import { limitKey } from "@/app/lib/rateLimit";
import { whatsappConnectSchema, validateBody } from "@/app/lib/schemas";
import {
  publicWhatsAppStatus,
  subscribeAppToWaba,
  verifyPhoneNumberBelongsToWaba,
  verifyWhatsAppPhoneNumber,
} from "@/app/lib/whatsapp";

export const runtime = "nodejs";

// Meta Phone Number ID / WABA ID numeric hote hain
const META_ID_RE = /^\d{5,30}$/;

// POST — Meta credentials verify karo, WABA par app subscribe karo,
// token encrypt karke Business record par save karo.
export async function POST(request) {
  const actor = await getAdminActor();
  if (!actor) {
    return jsonError("Only the workspace admin can connect WhatsApp.", 403);
  }

  const limited = limitKey("whatsapp:connect", actor.businessId, {
    limit: 10,
    windowMs: 60 * 60 * 1000,
    message:
      "Too many WhatsApp connect attempts. Please wait before trying again.",
  });
  if (limited) return limited;

  const raw = await readJson(request);
  const parsed = validateBody(whatsappConnectSchema, raw);
  if (!parsed.ok) {
    return jsonError(parsed.error, 400, { errors: parsed.errors });
  }

  const { phoneNumberId, wabaId, accessToken } = parsed.data;

  const errors = {};
  if (!phoneNumberId) {
    errors.phoneNumberId = "Phone Number ID is required.";
  } else if (!META_ID_RE.test(phoneNumberId)) {
    errors.phoneNumberId =
      "Phone Number ID should contain digits only (see Meta → API Setup).";
  }

  if (!wabaId) {
    errors.wabaId = "WhatsApp Business Account (WABA) ID is required.";
  } else if (!META_ID_RE.test(wabaId)) {
    errors.wabaId =
      "WABA ID should contain digits only (see Meta → API Setup).";
  }

  if (!accessToken) {
    errors.accessToken = "Access token is required.";
  } else if (accessToken.length < 20 || /\s/.test(accessToken)) {
    errors.accessToken = "Enter a valid Meta access token (no spaces).";
  }

  if (Object.keys(errors).length > 0) {
    return jsonError("Please fix the highlighted fields.", 400, { errors });
  }

  const business = await Business.findById(actor.businessId);
  if (!business) {
    return jsonError("Business workspace not found.", 404);
  }

  const taken = await Business.findOne({
    whatsappPhoneNumberId: phoneNumberId,
    _id: { $ne: business._id },
  }).lean();
  if (taken) {
    return jsonError(
      "This WhatsApp number is already connected to another workspace.",
      409,
      {
        errors: {
          phoneNumberId: "This Phone Number ID is already connected to another workspace.",
        },
      }
    );
  }

  // Token ko save karne se pehle encrypt karo (agar key missing ho to
  // Meta ko subscribe kiye baghair hi saaf error mile)
  let encryptedToken;
  try {
    encryptedToken = encryptSecret(accessToken);
  } catch {
    return jsonError(
      "Server token encryption is not configured. Set WHATSAPP_ENCRYPTION_KEY in .env.local and restart the server.",
      500
    );
  }
  if (!encryptedToken) {
    return jsonError("Could not encrypt the access token. Please try again.", 500);
  }

  try {
    // 1) Token + Phone Number ID verify karo
    const phoneInfo = await verifyWhatsAppPhoneNumber({
      phoneNumberId,
      token: accessToken,
    });

    // 2) Confirm karo ke Phone Number ID isi WABA ka hai
    const wabaInfo = await verifyPhoneNumberBelongsToWaba({
      wabaId,
      phoneNumberId,
      token: accessToken,
    });

    // 3) Webhook events ke liye app ko WABA par subscribe karo
    await subscribeAppToWaba({ wabaId, token: accessToken });

    // 4) Encrypted token + verified info save karo — token response mein
    //    kabhi wapas nahi jata
    const now = new Date();
    business.whatsappPhoneNumberId = phoneNumberId;
    business.whatsappWabaId = wabaId;
    business.whatsappTokenEnc = encryptedToken;
    business.whatsappDisplayNumber =
      phoneInfo.displayPhoneNumber || wabaInfo.displayPhoneNumber || "";
    business.whatsappVerifiedName = phoneInfo.verifiedName || "";
    business.whatsappVerifiedAt = now;
    business.whatsappConnected = true;
    business.whatsappConnectedAt = now;
    await business.save();

    return jsonOk({ status: publicWhatsAppStatus(business) });
  } catch (error) {
    return jsonError(
      error?.message ||
        "Could not connect WhatsApp. Please check the details and try again.",
      error?.status || 400
    );
  }
}
