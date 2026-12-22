import crypto from "crypto";
import { connectDB } from "@/app/lib/db";
import User from "@/app/models/User";
import { normalizeWhatsapp } from "@/app/lib/onboardingRules";

// Server-side helpers for WhatsApp Cloud API (Meta).

// "0300 1234567", "3001234567", "+92 300 1234567" -> "923001234567"
export function toWhatsAppNumber(value) {
  const digits = String(value || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("92")) return digits;
  if (digits.startsWith("00")) return digits.slice(2);
  if (digits.startsWith("0")) return `92${digits.slice(1)}`;
  if (digits.length === 10 && digits.startsWith("3")) return `92${digits}`;
  return digits;
}

// Conversation.customerPhone purane records mein kisi bhi format mein ho sakta hai
export function phoneVariants(value) {
  const intl = toWhatsAppNumber(value);
  if (!intl) return [];

  const local10 =
    intl.startsWith("92") && intl.length === 12 ? intl.slice(2) : "";

  return [
    ...new Set(
      [intl, `+${intl}`, local10, local10 ? `0${local10}` : ""].filter(Boolean)
    ),
  ];
}

// Webhook POST ki x-hub-signature-256 verify karta hai (HMAC SHA256)
export function verifyWebhookSignature(rawBody, signatureHeader, appSecret) {
  if (!signatureHeader || !signatureHeader.startsWith("sha256=")) return false;

  const expected = crypto
    .createHmac("sha256", appSecret)
    .update(rawBody, "utf8")
    .digest("hex");

  const received = signatureHeader.slice("sha256=".length);

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(received, "utf8");
  if (a.length !== b.length) return false;

  return crypto.timingSafeEqual(a, b);
}

// Webhook mein aane wale phone_number_id se admin/business dhoondta hai
export async function resolveBusinessForPhoneNumberId(phoneNumberId) {
  if (!phoneNumberId) return null;

  await connectDB();

  // 1) Business record par directly saved Phone Number ID
  const direct = await User.findOne({
    role: { $ne: "employee" },
    "business.whatsappPhoneNumberId": String(phoneNumberId),
  }).lean();
  if (direct) return direct;

  // 2) .env.local wala Phone Number ID
  const envPhoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!envPhoneNumberId || String(envPhoneNumberId) !== String(phoneNumberId)) {
    return null;
  }

  // 2a) Agar WHATSAPP_BUSINESS_NUMBER diya hai to us number wale admin se match karo
  const businessNumber = normalizeWhatsapp(
    process.env.WHATSAPP_BUSINESS_NUMBER || ""
  );
  if (businessNumber) {
    const byNumber = await User.findOne({
      role: { $ne: "employee" },
      "business.whatsappNumber": businessNumber,
    }).lean();
    if (byNumber) return byNumber;
  }

  // 2b) Single-business setup ke liye fallback: pehla onboarded admin
  return User.findOne({
    role: { $ne: "employee" },
    onboardingComplete: true,
  })
    .sort({ createdAt: 1 })
    .lean();
}

// Meta Graph API se text message bhejta hai
export async function sendWhatsAppText({ phoneNumberId, token, to, body }) {
  const version = process.env.WHATSAPP_API_VERSION || "v23.0";
  const url = `https://graph.facebook.com/${version}/${phoneNumberId}/messages`;

  let res;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to,
        type: "text",
        text: { preview_url: false, body },
      }),
    });
  } catch {
    throw new Error(
      "Could not reach WhatsApp API. Check your internet connection and try again."
    );
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const metaError = data?.error || {};
    const code = metaError.code;
    let message = metaError.message || "WhatsApp could not send the message.";

    if (code === 131047) {
      message =
        "The 24-hour customer service window has passed. The customer must message you first before you can send a free-text reply.";
    } else if (code === 131030) {
      message =
        "This number is not in the Meta test number's allowed recipient list. Add and verify it in Meta → API Setup → To.";
    } else if (code === 190) {
      message =
        "WhatsApp access token is invalid or expired. Update WHATSAPP_TOKEN in .env.local and restart the server.";
    } else if (code === 100) {
      message = `WhatsApp API rejected the request: ${message}`;
    }

    const error = new Error(message);
    error.code = code;
    error.status = res.status;
    throw error;
  }

  return { id: data?.messages?.[0]?.id || "" };
}
