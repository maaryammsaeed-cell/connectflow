import { redirect } from "next/navigation";
import { getActor, conversationScope, listTeam } from "@/app/lib/access";
import Conversation from "@/app/models/Conversation";
import {
  LEAD_SOURCES,
  formatFullDateTime,
  formatRelativeTime,
} from "@/app/lib/leads";
import LeadsView from "./LeadsView";

export const metadata = {
  title: "Leads — ConnectFlow",
};

const DAY = 24 * 60 * 60 * 1000;

export default async function LeadsPage() {
  const actor = await getActor();
  if (!actor) {
    redirect("/login?next=/leads");
  }
  if (!actor.user.onboardingComplete) {
    redirect("/onboarding");
  }

  // Conversation hi lead/customer record hai — admin ko sab, employee ko sirf assigned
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
      stage: doc.stage || "New Lead",
      assignedTo: doc.assignedTo || "",
      status: doc.status || "open",
      lastContactAt: lastContactAt
        ? new Date(lastContactAt).toISOString()
        : null,
      lastContactLabel: formatRelativeTime(lastContactAt, now.getTime()),
      lastContactTitle: formatFullDateTime(lastContactAt),
      createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
    };
  });

  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const weekAgo = new Date(now.getTime() - 7 * DAY);

  const stageCount = (stage) =>
    leads.filter((lead) => lead.stage === stage).length;

  const createdSince = (stage, since) =>
    leads.filter(
      (lead) =>
        lead.stage === stage &&
        lead.createdAt &&
        new Date(lead.createdAt) >= since
    ).length;

  const stats = [
    {
      label: actor.isAdmin ? "Total Leads" : "Assigned Leads",
      value: leads.length,
      delta: `+${
        leads.filter(
          (lead) =>
            lead.createdAt && new Date(lead.createdAt) >= weekAgo
        ).length
      } this week`,
      tone: "violet",
      icon: "users",
    },
    {
      label: "New Leads",
      value: stageCount("New Lead"),
      delta: `+${createdSince("New Lead", startOfToday)} today`,
      tone: "amber",
      icon: "userPlus",
    },
    {
      label: "Interested",
      value: stageCount("Interested"),
      delta: `+${createdSince("Interested", weekAgo)} this week`,
      tone: "sky",
      icon: "userCheck",
    },
    {
      label: "Appointments Set",
      value: stageCount("Appointment Set"),
      delta: `+${createdSince("Appointment Set", startOfToday)} today`,
      tone: "emerald",
      icon: "calendar",
    },
  ];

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
    <LeadsView
      leads={leads}
      stats={stats}
      team={team}
      sources={sources}
      ownerName={actor.user.name}
      isAdmin={actor.isAdmin}
    />
  );
}
