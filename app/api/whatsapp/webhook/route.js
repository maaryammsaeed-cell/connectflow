import { connectDB } from "@/app/lib/db";
import Conversation from "@/app/models/Conversation";
import Message from "@/app/models/Message";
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
    return new Response("Bad request", { status: 400 });
  }

  try {
    await processPayload(payload);
  } catch (error) {
    console.error("[whatsapp-webhook] failed to process:", error);
    return new Response("Processing error", { status: 500 });
  }

  return Response.json({ received: true });
}

async function processPayload(payload) {
  const entries = Array.isArray(payload?.entry) ? payload.entry : [];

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

      const business = await resolveBusinessForPhoneNumberId(phoneNumberId);
      if (!business) {
        console.warn(
          `[whatsapp-webhook] no business matched phone_number_id ${phoneNumberId}`
        );
        continue;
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
          await saveIncomingMessage(business._id, message, contactNames);
        }
      }

      for (const status of statuses) {
        await updateMessageStatus(business._id, status);
      }
    }
  }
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
    return;
  }

  const waMessageId = message.id ? String(message.id) : "";
  if (waMessageId) {
    const alreadySaved = await Message.exists({ businessId, waMessageId });
    if (alreadySaved) {
      console.log("[whatsapp-webhook] duplicate skipped:", waMessageId);
      return;
    }
  }

  const from = toWhatsAppNumber(message.from);
  if (!from) {
    console.warn("[whatsapp-webhook] invalid phone number:", message.from);
    return;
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
}

async function updateMessageStatus(businessId, status) {
  if (!status?.id || !STATUS_VALUES.includes(status.status)) return;

  await Message.updateOne(
    { businessId, waMessageId: String(status.id) },
    { $set: { status: status.status } }
  );
}