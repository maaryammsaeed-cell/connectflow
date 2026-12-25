import mongoose from "mongoose";
import { getActor, conversationScope } from "@/app/lib/access";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";
import { decryptSecret } from "@/app/lib/secrets";
import {
  isWhatsAppConnected,
  sendWhatsAppText,
  toWhatsAppNumber,
} from "@/app/lib/whatsapp";
import { limitKey } from "@/app/lib/rateLimit";
import { messageSendSchema, validateBody } from "@/app/lib/schemas";
import Conversation from "@/app/models/Conversation";
import Message from "@/app/models/Message";

export const runtime = "nodejs";

// Send a reply. Replies cannot be sent before WhatsApp is connected.
export async function POST(request, { params }) {
  const actor = await getActor();
  if (!actor) return jsonError("Not authenticated.", 401);

  const limited = limitKey(
    "inbox:send",
    `${actor.businessId}:${actor.user._id}`,
    {
      limit: 30,
      windowMs: 60 * 1000,
      message:
        "You are sending messages too quickly. Please wait a moment and try again.",
    }
  );
  if (limited) return limited;

  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    return jsonError("Invalid conversation id.", 400);
  }

  const business = actor.business;
  if (!isWhatsAppConnected(business)) {
    return jsonError(
      "WhatsApp is not connected. Connect it in Settings → WhatsApp Integration first.",
      409
    );
  }

  const conversation = await Conversation.findOne({
    _id: id,
    ...conversationScope(actor),
  });
  if (!conversation) return jsonError("Conversation not found.", 404);

  const parsed = validateBody(messageSendSchema, await readJson(request));
  if (!parsed.ok) {
    return jsonError(parsed.error, 400, { errors: parsed.errors });
  }

  const body = parsed.data.body;

  // Per-business token decrypt karke use karo (env token fallback nahi)
  let token;
  try {
    token = decryptSecret(business.whatsappTokenEnc);
  } catch {
    return jsonError(
      "Stored WhatsApp token could not be read. Reconnect WhatsApp in Settings.",
      500
    );
  }
  const phoneNumberId = business.whatsappPhoneNumberId;

  if (!token || !phoneNumberId) {
    return jsonError(
      "WhatsApp is not fully configured. Reconnect it in Settings → WhatsApp Integration.",
      503
    );
  }

  const to = toWhatsAppNumber(conversation.customerPhone);
  if (!to) {
    return jsonError("Customer phone number is not valid.", 400);
  }

  let sent;
  try {
    sent = await sendWhatsAppText({ phoneNumberId, token, to, body });
  } catch (error) {
    return jsonError(error.message || "Unable to send WhatsApp message.", 502);
  }

  const message = await Message.create({
    businessId: actor.businessId,
    conversationId: conversation._id,
    direction: "out",
    body,
    status: "sent",
    waMessageId: sent.id,
  });

  conversation.lastMessage = body.slice(0, 140);
  conversation.lastMessageAt = new Date();
  conversation.lastMessageDirection = "out";
  await conversation.save();

  return jsonOk({
    message: {
      _id: String(message._id),
      body: message.body,
      direction: message.direction,
      status: message.status,
      createdAt: message.createdAt,
    },
  });
}