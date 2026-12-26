import crypto from "crypto";
import { connectDB } from "@/app/lib/db";
import Business from "@/app/models/Business";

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

// Webhook mein aane wale phone_number_id se Business (tenant) dhoondta hai.
// Sirf wahi business match hota hai jisne ye Phone Number ID khud connect
// kiya hai (verified + encrypted token ke saath). Koi env/first-admin
// fallback nahi — warna messages ghalat tenant ke inbox mein ja sakte hain.
export async function resolveBusinessForPhoneNumberId(phoneNumberId) {
  if (!phoneNumberId) return null;

  await connectDB();

  return Business.findOne({
    whatsappPhoneNumberId: String(phoneNumberId),
    whatsappConnected: true,
    whatsappTokenEnc: { $exists: true, $ne: "" },
  }).lean();
}

// Connection sirf tab valid hai jab Meta verified IDs aur encrypted token maujood hon
export function isWhatsAppConnected(business) {
  const b = business || {};
  return Boolean(
    b.whatsappConnected &&
    b.whatsappPhoneNumberId &&
    b.whatsappTokenEnc
  );
}

// Client/UI ke liye safe WhatsApp status — token kabhi include nahi hota
export function publicWhatsAppStatus(business) {
  const b = business || {};
  return {
    connected: isWhatsAppConnected(b),
    number: b.whatsappNumber || "",
    phoneNumberId: b.whatsappPhoneNumberId || "",
    wabaId: b.whatsappWabaId || "",
    displayPhoneNumber: b.whatsappDisplayNumber || "",
    verifiedName: b.whatsappVerifiedName || "",
    verifiedAt: b.whatsappVerifiedAt
      ? new Date(b.whatsappVerifiedAt).toISOString()
      : null,
    connectedAt: b.whatsappConnectedAt
      ? new Date(b.whatsappConnectedAt).toISOString()
      : null,
    hasStoredToken: Boolean(b.whatsappTokenEnc),
  };
}

/* ------------------------------------------------------------------ */
/*  Meta Graph API — connect/verify helpers (per-business)             */
/* ------------------------------------------------------------------ */
function graphBaseUrl() {
  const version = process.env.WHATSAPP_API_VERSION || "v23.0";
  return `https://graph.facebook.com/${version}`;
}

function metaGraphError(data, fallbackMessage) {
  const metaError = data?.error || {};
  const code = metaError.code;
  let message = metaError.message || fallbackMessage;

  if (code === 190 || metaError.type === "OAuthException") {
    message =
      "The Meta access token is invalid or expired. Generate a new permanent System User token and try again.";
  } else if (code === 10 || code === 200) {
    message =
      "This access token does not have permission for this WhatsApp Business Account. Check the whatsapp_business_messaging and whatsapp_business_management permissions.";
  } else if (code === 100) {
    message = `Meta rejected the request: ${message}`;
  }

  const error = new Error(message);
  error.code = code;
  error.status = 400;
  return error;
}

async function metaFetch(url, options, fallbackMessage) {
  let res;
  try {
    res = await fetch(url, { cache: "no-store", ...options });
  } catch {
    const error = new Error(
      "Could not reach Meta's WhatsApp API. Check the server's internet connection and try again."
    );
    error.status = 502;
    throw error;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data?.error) {
    const error = metaGraphError(data, fallbackMessage);
    error.status = res.status >= 500 ? 502 : 400;
    throw error;
  }
  return data;
}

// Phone Number ID + token verify karke display info deta hai
export async function verifyWhatsAppPhoneNumber({ phoneNumberId, token }) {
  const url = `${graphBaseUrl()}/${encodeURIComponent(
    phoneNumberId
  )}?fields=display_phone_number,verified_name`;

  const data = await metaFetch(
    url,
    { headers: { Authorization: `Bearer ${token}` } },
    "Meta could not verify this Phone Number ID."
  );

  return {
    displayPhoneNumber: data?.display_phone_number || "",
    verifiedName: data?.verified_name || "",
  };
}

// Confirm karta hai ke Phone Number ID isi WABA ka hai
export async function verifyPhoneNumberBelongsToWaba({
  wabaId,
  phoneNumberId,
  token,
}) {
  const url = `${graphBaseUrl()}/${encodeURIComponent(
    wabaId
  )}/phone_numbers?fields=id,display_phone_number&limit=100`;

  const data = await metaFetch(
    url,
    { headers: { Authorization: `Bearer ${token}` } },
    "Meta could not read this WhatsApp Business Account."
  );

  const numbers = Array.isArray(data?.data) ? data.data : [];
  const match = numbers.find(
    (item) => String(item?.id) === String(phoneNumberId)
  );

  if (!match) {
    const error = new Error(
      "This Phone Number ID does not belong to the given WhatsApp Business Account (WABA) ID. Check both IDs in Meta → API Setup."
    );
    error.status = 400;
    throw error;
  }

  return { displayPhoneNumber: match?.display_phone_number || "" };
}

// App ko WABA par subscribe karta hai taake webhook events aana shuru hon
export async function subscribeAppToWaba({ wabaId, token }) {
  const url = `${graphBaseUrl()}/${encodeURIComponent(
    wabaId
  )}/subscribed_apps`;

  const data = await metaFetch(
    url,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    },
    "Meta could not subscribe the app to this WhatsApp Business Account."
  );

  if (data?.success !== true) {
    const error = new Error(
      "Meta did not confirm the webhook subscription for this WhatsApp Business Account. Check the token permissions and try again."
    );
    error.status = 400;
    throw error;
  }

  return { success: true };
}

// Best-effort unsubscribe (disconnect ke waqt)
export async function unsubscribeAppFromWaba({ wabaId, token }) {
  if (!wabaId || !token) return false;
  try {
    const url = `${graphBaseUrl()}/${encodeURIComponent(
      wabaId
    )}/subscribed_apps`;
    const res = await fetch(url, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    return res.ok;
  } catch {
    return false;
  }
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
    } else if (code === 190) {
      message =
        "WhatsApp access token is invalid or expired. Reconnect WhatsApp in Settings → WhatsApp Integration with a new permanent token.";
    } else if (code === 131030) {
      message =
        "This number is not in the Meta test number's allowed recipient list. Add and verify it in Meta → API Setup → To.";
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
const HIDDEN_SAMPLE_PREFIXES = ["jaspers_market", "sample_"];

function isHiddenSampleTemplate(name) {
  const clean = String(name || "").toLowerCase();
  return HIDDEN_SAMPLE_PREFIXES.some((prefix) => clean.startsWith(prefix));
}

// Meta se WABA ke approved message templates fetch karta hai
export async function fetchWhatsAppTemplates({ wabaId, token }) {
  const url = `${graphBaseUrl()}/${encodeURIComponent(
    wabaId
  )}/message_templates?fields=name,status,language,category,components&limit=100`;

  const data = await metaFetch(
    url,
    { headers: { Authorization: `Bearer ${token}` } },
    "Meta could not load message templates."
  );

  const list = Array.isArray(data?.data) ? data.data : [];
  return list
    .filter(
      (t) =>
        String(t?.status).toUpperCase() === "APPROVED" &&
        !isHiddenSampleTemplate(t?.name)
    )
    .map((t) => {
      const bodyComp = (t.components || []).find((c) => c.type === "BODY");
      const bodyText = bodyComp?.text || "";
      const varMatches = bodyText.match(/\{\{\d+\}\}/g) || [];
      const uniqueVars = [...new Set(varMatches)].sort();
      return {
        name: t.name,
        language: t.language || "en_US",
        category: t.category || "MARKETING",
        bodyText,
        variableCount: uniqueVars.length,
      };
    });
}

// Meta Cloud API se approved template message bhejta hai
export async function sendWhatsAppTemplate({
  phoneNumberId,
  token,
  to,
  templateName,
  languageCode = "en_US",
  bodyParams = [],
}) {
  const version = process.env.WHATSAPP_API_VERSION || "v23.0";
  const url = `https://graph.facebook.com/${version}/${phoneNumberId}/messages`;

  const payload = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to,
    type: "template",
    template: {
      name: templateName,
      language: { code: languageCode },
    },
  };

  if (Array.isArray(bodyParams) && bodyParams.length > 0) {
    payload.template.components = [
      {
        type: "body",
        parameters: bodyParams.map((text) => ({
          type: "text",
          text: String(text ?? ""),
        })),
      },
    ];
  }

  let res;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error(
      "Could not reach WhatsApp API. Check your internet connection and try again."
    );
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const metaError = data?.error || {};
    const error = new Error(
      metaError.message || "WhatsApp could not send the template message."
    );
    error.code = metaError.code;
    error.status = res.status;
    throw error;
  }

  return { id: data?.messages?.[0]?.id || "" };
}
// Saare templates (APPROVED, PENDING, REJECTED) fetch karta hai
export async function fetchAllWhatsAppTemplates({ wabaId, token }) {
  const url = `${graphBaseUrl()}/${encodeURIComponent(
    wabaId
  )}/message_templates?fields=name,status,language,category,components&limit=100`;

  const data = await metaFetch(
    url,
    { headers: { Authorization: `Bearer ${token}` } },
    "Meta could not load message templates."
  );

  const list = Array.isArray(data?.data) ? data.data : [];
  return list
    .filter((t) => !isHiddenSampleTemplate(t?.name))
    .map((t) => {
    const bodyComp = (t.components || []).find((c) => c.type === "BODY");
    return {
      name: t.name,
      status: String(t.status || "PENDING").toUpperCase(),
      language: t.language || "en_US",
      category: t.category || "MARKETING",
      bodyText: bodyComp?.text || "",
    };
  });
}

// Meta par naya custom template create/submit karta hai
export async function createWhatsAppTemplate({
  wabaId,
  token,
  name,
  category = "MARKETING",
  language = "en_US",
  bodyText,
  sampleValues = [],
}) {
  const url = `${graphBaseUrl()}/${encodeURIComponent(
    wabaId
  )}/message_templates`;

  const cleanName = String(name || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "");

  const bodyComponent = { type: "BODY", text: String(bodyText || "").trim() };

  // Agar {{1}}, {{2}} variables hain to Meta ko sample values dena zaroori hai
  const varMatches = bodyComponent.text.match(/\{\{\d+\}\}/g) || [];
  const uniqueVars = [...new Set(varMatches)];
  if (uniqueVars.length > 0) {
    const samples = uniqueVars.map(
      (_, i) => String(sampleValues[i] || `Sample ${i + 1}`)
    );
    bodyComponent.example = { body_text: [samples] };
  }

  return metaFetch(
    url,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: cleanName,
        category,
        language,
        components: [bodyComponent],
      }),
    },
    "Meta could not create this template."
  );
}

// Meta se template delete karta hai
export async function deleteWhatsAppTemplate({ wabaId, token, name }) {
  const url = `${graphBaseUrl()}/${encodeURIComponent(
    wabaId
  )}/message_templates?name=${encodeURIComponent(name)}`;

  return metaFetch(
    url,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    },
    "Meta could not delete this template."
  );
}