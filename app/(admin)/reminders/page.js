import { redirect } from "next/navigation";
import { getActor, conversationScope } from "@/app/lib/access";
import Conversation from "@/app/models/Conversation";
import RemindersView from "./RemindersView";

export const metadata = {
  title: "Reminders — ConnectFlow",
};

const toIso = (value) => (value ? new Date(value).toISOString() : null);

export default async function RemindersPage() {
  const actor = await getActor();
  if (!actor) {
    redirect("/login?next=/reminders");
  }
  if (!actor.user.onboardingComplete) {
    redirect("/onboarding");
  }

  const now = new Date();
  const scope = conversationScope(actor);

  const [docs, optionDocs] = await Promise.all([
    Conversation.find({ ...scope, reminderAt: { $ne: null } })
      .sort({ reminderAt: 1 })
      .limit(1000)
      .lean(),
    Conversation.find(scope)
      .sort({ updatedAt: -1 })
      .limit(300)
      .select({
        customerName: 1,
        customerPhone: 1,
        service: 1,
        stage: 1,
        status: 1,
        assignedTo: 1,
        source: 1,
        reminderAt: 1,
        reminderText: 1,
        reminderCompletedAt: 1,
        lastMessageAt: 1,
        unreadCount: 1,
      })
      .lean(),
  ]);

  const mapConversation = (doc) => ({
    _id: String(doc._id),
    customerName: doc.customerName || "",
    customerPhone: doc.customerPhone || "",
    service: doc.service || "",
    stage: doc.stage || "New Lead",
    status: doc.status || "open",
    assignedTo: doc.assignedTo || "",
    source: doc.source || "Manual",
    reminderAt: toIso(doc.reminderAt),
    reminderText: doc.reminderText || "",
    reminderCompletedAt: toIso(doc.reminderCompletedAt),
    lastContactAt: toIso(doc.lastMessageAt),
    unreadCount: doc.unreadCount || 0,
  });

  const reminders = docs.map(mapConversation);
  const conversationOptions = optionDocs.map(mapConversation);

  return (
    <RemindersView
      reminders={reminders}
      conversationOptions={conversationOptions}
      isAdmin={actor.isAdmin}
      serverNow={now.toISOString()}
    />
  );
}
