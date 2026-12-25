import { redirect } from "next/navigation";
import mongoose from "mongoose";
import { getActor, conversationScope, listTeam } from "@/app/lib/access";
import Conversation from "@/app/models/Conversation";
import Message from "@/app/models/Message";
import { isWhatsAppConnected } from "@/app/lib/whatsapp";
import InboxView from "./InboxView";

export const metadata = {
  title: "Inbox — ConnectFlow",
};

// Server data ko client component mein bhejne se pehle plain banao
const plain = (value) => JSON.parse(JSON.stringify(value));

export default async function InboxPage({ searchParams }) {
  const actor = await getActor();
  if (!actor) {
    redirect("/login?next=/inbox");
  }
  if (!actor.user.onboardingComplete) {
    redirect("/onboarding");
  }

  const scope = conversationScope(actor);

  const conversations = await Conversation.find(scope)
    .sort({ lastMessageAt: -1, updatedAt: -1 })
    .limit(50)
    .lean();

  const params = await searchParams;
  const selectedId = typeof params?.c === "string" ? params.c : "";

  let selected = null;
  if (selectedId && mongoose.isValidObjectId(selectedId)) {
    // Scoped query — employee kisi aur ki conversation URL se bhi nahi khol sakta
    const conversation = await Conversation.findOne({
      _id: selectedId,
      ...scope,
    }).lean();

    if (conversation) {
      const messages = await Message.find({ conversationId: conversation._id })
        .sort({ createdAt: 1 })
        .limit(200)
        .lean();

      // Conversation khulne pe unread clear
      if (conversation.unreadCount > 0) {
        await Conversation.updateOne(
          { _id: conversation._id },
          { $set: { unreadCount: 0 } }
        );
        conversation.unreadCount = 0;
      }

      selected = {
        conversation: plain(conversation),
        messages: plain(messages),
      };
    }
  }

  const members = await listTeam(actor.businessId);
  const assignedNames = conversations
    .map((item) => item.assignedTo)
    .filter(Boolean);

  const team = actor.isAdmin
    ? [
        ...new Set([
          ...members.map((member) => member.name),
          ...assignedNames,
        ]),
      ].sort((a, b) => a.localeCompare(b))
    : [actor.user.name];

  return (
    <InboxView
      conversations={plain(conversations)}
      selected={selected}
      whatsappConnected={isWhatsAppConnected(actor.business)}
      businessName={actor.business?.name || "Your business"}
      ownerName={actor.user.name}
      team={team}
      isAdmin={actor.isAdmin}
    />
  );
}
