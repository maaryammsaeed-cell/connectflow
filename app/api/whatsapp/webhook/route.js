import { connectDB } from "@/app/lib/db";
import Conversation from "@/app/models/Conversation";
import Message from "@/app/models/Message";
import WebhookLog from "@/app/models/WebhookLog";
import {
  phoneVariants,
  resolveBusinessForPhoneNumberId,
  toWhatsAppNumber,
  verifyWebhookSignature,
} from "@/app/lib/whatsapp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATUS_VALUES = ["sent", "delivered", "read", "failed"];

const TYPE_LABELS = {
  image: "📷 Image",
  video: "🎥 Video",
  audio: "🎤 Audio",
  voice: "🎤 Voice message",
  sticker: "🧩 Sticker",
  document: "📄 Document",
  location: "📍 Location",
  contacts: "👤 Contact",
  button: "🔘 Button reply",
  interactive: "💬 Reply",
  reaction: "❤️ Reaction",
};

// GET — Meta webhook verification
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");
  const expected = process.env.WHATSAPP_VERIFY_TOKEN;

  if (mode === "subscribe" && expected && token === expected) {
    return new Response(challenge || "", { status: 200 });
  }

  return new Response("Forbidden", { status: 403 });
}

// POST — Meta se incoming messages aur delivery statuses
export async function POST(request) {
  const rawBody = await request.text();
  const appSecret = process.env.WHATSAPP_APP_SECRET;

  if (appSecret) {
    const signature = request.headers.get("x-hub-signature-256") || "";
    if (!verifyWebhookSignature(rawBody, signature, appSecret)) {
      console.warn("[whatsapp-webhook] Invalid signature");
      await recordWebhookLog({
        outcome: "invalid_signature",
        error: "Invalid signature",
        rawBody: truncate(rawBody, 8000),
      });
      return new Response("Invalid signature", { status: 401 });
    }
  } else {
    console.warn(
      "[whatsapp-webhook] WHATSAPP_APP_SECRET is missing — signature check skipped."
    );
  }

  let payload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    await recordWebhookLog({
      outcome: "bad_json",
      error: "Request body is not valid JSON",
      rawBody: truncate(rawBody, 8000),
    });
    return new Response("Bad request", { status: 400 });
  }

  try {
    const summary = await processPayload(payload);

    await recordWebhookLog({
      outcome: "processed",
      phoneNumberId: summary.phoneNumberIds[0] || "",
      businessId: summary.businessId || null,
      messagesSeen: summary.messagesSeen,
      messagesSaved: summary.messagesSaved,
      duplicates: summary.duplicates,
      statusesSeen: summary.statusesSeen,
      statusesUpdated: summary.statusesUpdated,
      unmatchedPhoneNumberIds: summary.unmatchedPhoneNumberIds,
      detail: JSON.stringify(summary),
    });
  } catch (error) {
    console.error("[whatsapp-webhook] failed to process:", error);
    await recordWebhookLog({
      outcome: "processing_error",
      error: error?.message || String(error),
      rawBody: truncate(rawBody, 8000),
    });
    return new Response("Processing error", { status: 500 });
  }

  return Response.json({ received: true });
}

function truncate(value, max = 4000) {
  const text = String(value || "");
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

// Logging kabhi webhook ko fail na kare
async function recordWebhookLog(data) {
  try {
    await connectDB();
    await WebhookLog.create(data);
  } catch (error) {
    console.error("[whatsapp-webhook] could not save log:", error?.message);
  }
}

async function processPayload(payload) {
  const entries = Array.isArray(payload?.entry) ? payload.entry : [];
  const summary = {
    entries: entries.length,
    phoneNumberIds: [],
    businessId: null,
    messagesSeen: 0,
    messagesSaved: 0,
    duplicates: 0,
    statusesSeen: 0,
    statusesUpdated: 0,
    unmatchedPhoneNumberIds: [],
  };

  // DB connection pehle karein taake business lookup fail na ho
  await connectDB();

  for (const entry of entries) {
    const changes = Array.isArray(entry?.changes) ? entry.changes : [];

    for (const change of changes) {
      if (change?.field !== "messages") continue;

      const value = change?.value || {};
      const phoneNumberId = String(value?.metadata?.phone_number_id || "");
      const messages = Array.isArray(value?.messages) ? value.messages : [];
      const statuses = Array.isArray(value?.statuses) ? value.statuses : [];

      console.log("[whatsapp-webhook] event:", {
        phoneNumberId,
        messagesCount: messages.length,
        statusesCount: statuses.length,
      });

      if (!phoneNumberId || (messages.length === 0 && statuses.length === 0)) {
        continue;
      }

      if (!summary.phoneNumberIds.includes(phoneNumberId)) {
        summary.phoneNumberIds.push(phoneNumberId);
      }
      summary.messagesSeen += messages.length;
      summary.statusesSeen += statuses.length;

      const business = await resolveBusinessForPhoneNumberId(phoneNumberId);
      if (!business) {
        console.warn(
          `[whatsapp-webhook] no business matched phone_number_id ${phoneNumberId}`
        );
        if (!summary.unmatchedPhoneNumberIds.includes(phoneNumberId)) {
          summary.unmatchedPhoneNumberIds.push(phoneNumberId);
        }
        continue;
      }

      if (!summary.businessId) {
        summary.businessId = business._id;
      }

      if (messages.length > 0) {
        const contactNames = new Map();
        for (const contact of value.contacts || []) {
          if (contact?.wa_id) {
            contactNames.set(
              String(contact.wa_id),
              contact?.profile?.name || ""
            );
          }
        }

        for (const message of messages) {
          const result = await saveIncomingMessage(
            business._id,
            message,
            contactNames
          );
          if (result === "saved") summary.messagesSaved += 1;
          else if (result === "duplicate") summary.duplicates += 1;
        }
      }

      for (const status of statuses) {
        const updated = await updateMessageStatus(business._id, status);
        if (updated) summary.statusesUpdated += 1;
      }
    }
  }

  return summary;
}

function extractMessageText(message) {
  if (!message) return "";

  if (message.type === "text") return message.text?.body || "";
  if (message.type === "button") return message.button?.text || "";

  if (message.type === "interactive") {
    return (
      message.interactive?.button_reply?.title ||
      message.interactive?.list_reply?.title ||
      message.interactive?.button_reply?.id ||
      message.interactive?.list_reply?.id ||
      ""
    );
  }

  if (message.type === "location") {
    const loc = message.location || {};
    return loc.name || loc.address || "[📍 Location]";
  }

  return `[${TYPE_LABELS[message.type] || message.type || "Message"}]`;
}

async function saveIncomingMessage(businessId, message, contactNames) {
  if (!message?.from) {
    console.warn("[whatsapp-webhook] skipped message: missing message.from");
    return "skipped";
  }

  const waMessageId = message.id ? String(message.id) : "";
  if (waMessageId) {
    const alreadySaved = await Message.exists({ businessId, waMessageId });
    if (alreadySaved) {
      console.log("[whatsapp-webhook] duplicate skipped:", waMessageId);
      return "duplicate";
    }
  }

  const from = toWhatsAppNumber(message.from);
  if (!from) {
    console.warn("[whatsapp-webhook] invalid phone number:", message.from);
    return "skipped";
  }

  const rawText = extractMessageText(message).trim();
  const body = (rawText || "[Message]").slice(0, 4000);
  const customerName = contactNames.get(String(message.from)) || "";

  const variants = phoneVariants(from);
  let conversation = await Conversation.findOne({
    businessId,
    customerPhone: { $in: variants.length ? variants : [from] },
  });

  if (!conversation) {
    conversation = new Conversation({
      businessId,
      customerPhone: from,
      source: "WhatsApp",
      status: "open",
    });
  }

  if (!conversation.customerName && customerName) {
    conversation.customerName = customerName.slice(0, 80);
  }

  conversation.lastMessage = body.slice(0, 140);
  conversation.lastMessageAt = new Date();
  conversation.lastMessageDirection = "in";
  conversation.unreadCount = (conversation.unreadCount || 0) + 1;
  if (conversation.status === "resolved") conversation.status = "open";

  await conversation.save();

  const created = await Message.create({
    businessId,
    conversationId: conversation._id,
    direction: "in",
    body,
    status: "received",
    waMessageId,
  });

  console.log("[whatsapp-webhook] saved message:", created._id.toString());
  return "saved";
}

async function updateMessageStatus(businessId, status) {
  if (!status?.id || !STATUS_VALUES.includes(status.status)) return false;

  const result = await Message.updateOne(
    { businessId, waMessageId: String(status.id) },
    { $set: { status: status.status } }
  );
  return result.matchedCount > 0;
}