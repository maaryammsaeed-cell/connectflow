import { redirect } from "next/navigation";
import { getActor, conversationScope, listTeam } from "@/app/lib/access";
import Conversation from "@/app/models/Conversation";
import { INBOX_STAGES } from "@/app/lib/inbox";
import {
  LEAD_SOURCES,
  formatFullDateTime,
  formatRelativeTime,
} from "@/app/lib/leads";
import PipelineView from "./PipelineView";

export const metadata = {
  title: "Pipeline — ConnectFlow",
};

export default async function PipelinePage() {
  const actor = await getActor();
  if (!actor) {
    redirect("/login?next=/pipeline");
  }
  if (!actor.user.onboardingComplete) {
    redirect("/onboarding");
  }

  // Conversation hi lead record hai — admin ko sab, employee ko sirf assigned
  const docs = await Conversation.find(conversationScope(actor))
    .sort({ updatedAt: -1 })
    .limit(1000)
    .lean();

  const now = new Date();

  const leads = docs.map((doc) => {
    const lastContactAt =
      doc.lastMessageAt || doc.updatedAt || doc.createdAt || null;

    return {
      _id: String(doc._id),
      customerName: doc.customerName || "",
      customerPhone: doc.customerPhone || "",
      service: doc.service || "",
      source: doc.source || "Manual",
      stage: INBOX_STAGES.includes(doc.stage) ? doc.stage : "New Lead",
      status: doc.status || "open",
      assignedTo: doc.assignedTo || "",
      reminderAt: doc.reminderAt
        ? new Date(doc.reminderAt).toISOString()
        : null,
      reminderText: doc.reminderText || "",
      reminderCompletedAt: doc.reminderCompletedAt
        ? new Date(doc.reminderCompletedAt).toISOString()
        : null,
      unreadCount: doc.unreadCount || 0,
      lastContactLabel: formatRelativeTime(lastContactAt, now.getTime()),
      lastContactTitle: formatFullDateTime(lastContactAt),
      createdAt: doc.createdAt
        ? new Date(doc.createdAt).toISOString()
        : null,
    };
  });

  const members = await listTeam(actor.businessId);
  const teamSet = new Set();

  if (actor.isAdmin) {
    for (const member of members) {
      if (member.name) teamSet.add(member.name);
    }
    for (const lead of leads) {
      if (lead.assignedTo) teamSet.add(lead.assignedTo);
    }
  } else {
    teamSet.add(actor.user.name);
  }

  const team = [...teamSet].sort((a, b) => a.localeCompare(b));

  const sources = [
    ...new Set([
      ...LEAD_SOURCES,
      ...leads.map((lead) => lead.source).filter(Boolean),
    ]),
  ];

  return (
    <PipelineView
      leads={leads}
      team={team}
      sources={sources}
      ownerName={actor.user.name}
      isAdmin={actor.isAdmin}
      serverNow={now.toISOString()}
    />
  );
}
