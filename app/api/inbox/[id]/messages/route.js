import mongoose from "mongoose";
import { getActor, conversationScope } from "@/app/lib/access";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";
import { sendWhatsAppText, toWhatsAppNumber } from "@/app/lib/whatsapp";
import Conversation from "@/app/models/Conversation";
import Message from "@/app/models/Message";

export const runtime = "nodejs";

// Send a reply. Replies cannot be sent before WhatsApp is connected.
export async function POST(request, { params }) {
  const actor = await getActor();
  if (!actor) return jsonError("Not authenticated.", 401);

  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    return jsonError("Invalid conversation id.", 400);
  }

  const business = actor.admin;
  if (!business?.business?.whatsappConnected) {
    return jsonError(
      "WhatsApp is not connected. Please connect WhatsApp first.",
      409
    );
  }

  const conversation = await Conversation.findOne({
    _id: id,
    ...conversationScope(actor),
  });
  if (!conversation) return jsonError("Conversation not found.", 404);

  const data = await readJson(request);
  const body = typeof data.body === "string" ? data.body.trim() : "";

  if (!body) return jsonError("Message cannot be empty.", 400);
  if (body.length > 4000) {
    return jsonError("Message is too long (max 4000 characters).", 400);
  }

  const token = process.env.WHATSAPP_TOKEN;
  const phoneNumberId =
    business.business?.whatsappPhoneNumberId ||
    process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (!token || !phoneNumberId) {
    return jsonError(
      "WhatsApp API is not configured on the server. Add WHATSAPP_TOKEN and WHATSAPP_PHONE_NUMBER_ID to .env.local and restart the server.",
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