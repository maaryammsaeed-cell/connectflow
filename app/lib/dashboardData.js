import { listTeam } from "@/app/lib/access";
import {
  formatClockInTimeZone,
  getDayBounds,
} from "@/app/lib/dashboardRange";
import Conversation from "@/app/models/Conversation";
import Message from "@/app/models/Message";

// Pipeline order used for cumulative funnel/reached-stage calculations.
const STAGE_ORDER = {
  "New Lead": 0,
  Contacted: 1,
  Interested: 2,
  "Appointment Set": 3,
  "Follow-up": 4,
  Won: 5,
};

const FUNNEL_STAGES = [
  { key: "new", label: "New Leads", minOrder: 0 },
  { key: "contacted", label: "Contacted", minOrder: 1 },
  { key: "appointment", label: "Appointment Set", minOrder: 3 },
  { key: "won", label: "Won", minOrder: 5 },
];

const numberFormatter = new Intl.NumberFormat("en-US");

function formatNumber(value) {
  return numberFormatter.format(Number(value) || 0);
}

function maxReachedOrder(doc) {
  let max = -1;
  const currentOrder = STAGE_ORDER[doc?.stage];
  if (typeof currentOrder === "number") max = currentOrder;

  const history = Array.isArray(doc?.stageHistory) ? doc.stageHistory : [];
  for (const entry of history) {
    const order = STAGE_ORDER[entry?.stage];
    if (typeof order === "number" && order > max) max = order;
  }
  return max;
}

function hasStageEvent(doc, stage, startMs, endMs) {
  const history = Array.isArray(doc?.stageHistory) ? doc.stageHistory : [];

  for (const entry of history) {
    if (entry?.stage !== stage) continue;
    const at = new Date(entry.changedAt).getTime();
    if (Number.isFinite(at) && at >= startMs && at < endMs) return true;
  }

  // Legacy docs created before stageHistory existed still count from updatedAt.
  if (history.length === 0 && doc?.stage === stage && doc?.updatedAt) {
    const at = new Date(doc.updatedAt).getTime();
    return Number.isFinite(at) && at >= startMs && at < endMs;
  }

  return false;
}

function stageEventFilter(stage, start, end) {
  return {
    $or: [
      {
        stageHistory: {
          $elemMatch: {
            stage,
            changedAt: { $gte: start, $lt: end },
          },
        },
      },
      {
        $and: [
          {
            $or: [
              { stageHistory: { $exists: false } },
              { stageHistory: { $size: 0 } },
            ],
          },
          { stage },
          { updatedAt: { $gte: start, $lt: end } },
        ],
      },
    ],
  };
}

function countStageEvents(businessId, stage, start, end) {
  return Conversation.countDocuments({
    businessId,
    ...stageEventFilter(stage, start, end),
  });
}

function buildDelta(current, previous, comparisonLabel) {
  if (current === null || current === undefined) {
    return { direction: "flat", text: "No new leads in this period" };
  }

  const prev = Number(previous) || 0;
  if (prev <= 0) {
    if (current > 0) return { direction: "up", text: `New ${comparisonLabel}` };
    return { direction: "flat", text: `No change ${comparisonLabel}` };
  }

  const percent = ((current - prev) / prev) * 100;
  if (Math.abs(percent) < 0.05) {
    return { direction: "flat", text: `0.0% ${comparisonLabel}` };
  }

  return {
    direction: percent > 0 ? "up" : "down",
    text: `${Math.abs(percent).toFixed(1)}% ${comparisonLabel}`,
  };
}

function bucketKeyExpression(range) {
  if (range.bucketUnit === "hour3") {
    return {
      $hour: {
        date: "$createdAt",
        timezone: range.timeZone,
      },
    };
  }

  return {
    $dateToString: {
      format: "%Y-%m-%d",
      date: "$createdAt",
      timezone: range.timeZone,
    },
  };
}

async function loadMessageFacet(businessId, start, end, range) {
  const rows = await Message.aggregate([
    {
      $match: {
        businessId,
        createdAt: { $gte: start, $lt: end },
      },
    },
    {
      $facet: {
        volume: [
          {
            $group: {
              _id: {
                key: bucketKeyExpression(range),
                direction: "$direction",
              },
              count: { $sum: 1 },
            },
          },
        ],
        conversations: [{ $group: { _id: "$conversationId" } }],
      },
    },
  ]);

  return rows[0] || { volume: [], conversations: [] };
}

async function countActiveConversations(businessId, start, end) {
  const rows = await Message.aggregate([
    {
      $match: {
        businessId,
        createdAt: { $gte: start, $lt: end },
      },
    },
    { $group: { _id: "$conversationId" } },
    { $count: "count" },
  ]);

  return rows[0]?.count || 0;
}

function buildMessageSeries(range, volumeRows) {
  const series = range.buckets.map((bucket) => ({
    label: bucket.label,
    fullLabel: bucket.fullLabel,
    received: 0,
    sent: 0,
  }));

  const bucketByKey = new Map();
  range.buckets.forEach((bucket, index) => {
    for (const key of bucket.keys) {
      bucketByKey.set(String(key), index);
    }
  });

  for (const row of volumeRows) {
    const index = bucketByKey.get(String(row?._id?.key));
    if (index === undefined) continue;
    const count = Number(row?.count) || 0;
    if (row?._id?.direction === "in") {
      series[index].received += count;
    } else if (row?._id?.direction === "out") {
      series[index].sent += count;
    }
  }

  const totals = series.reduce(
    (sum, point) => ({
      received: sum.received + point.received,
      sent: sum.sent + point.sent,
    }),
    { received: 0, sent: 0 }
  );

  return { series, totals };
}

async function loadTodayReminders(actor, range, now) {
  const timeZone = range.timeZone;
  const bounds = getDayBounds(range.todayKey, timeZone);

  const docs = await Conversation.find({
    businessId: actor.businessId,
    reminderAt: { $gte: bounds.start, $lt: bounds.end },
    reminderCompletedAt: null,
  })
    .sort({ reminderAt: 1 })
    .limit(4)
    .select({
      customerName: 1,
      customerPhone: 1,
      reminderAt: 1,
      reminderText: 1,
    })
    .lean();

  return docs.map((doc) => {
    const leadName =
      doc.customerName || doc.customerPhone || "Unknown lead";
    const task = doc.reminderText || `Follow up with ${leadName}`;
    const dueAt = doc.reminderAt ? new Date(doc.reminderAt) : null;

    return {
      id: String(doc._id),
      leadName,
      task,
      dueAt: dueAt ? dueAt.toISOString() : null,
      timeLabel: dueAt ? formatClockInTimeZone(dueAt, timeZone) : "",
    };
  });
}

export async function getDashboardData(actor, range, now = new Date()) {
  const businessId = actor.businessId;
  const start = new Date(range.start);
  const end = new Date(range.end);
  const prevStart = new Date(range.prevStart);
  const prevEnd = new Date(range.prevEnd);
  const startMs = start.getTime();
  const endMs = end.getTime();

  const [
    cohortDocs,
    messageFacet,
    prevActiveConversations,
    prevNewLeads,
    appointmentsSet,
    prevAppointmentsSet,
    customersWon,
    prevCustomersWon,
  ] = await Promise.all([
    Conversation.find({
      businessId,
      createdAt: { $gte: start, $lt: end },
    })
      .select({
        stage: 1,
        stageHistory: 1,
        createdAt: 1,
        updatedAt: 1,
      })
      .lean(),
    loadMessageFacet(businessId, start, end, range),
    countActiveConversations(businessId, prevStart, prevEnd),
    Conversation.countDocuments({
      businessId,
      createdAt: { $gte: prevStart, $lt: prevEnd },
    }),
    countStageEvents(businessId, "Appointment Set", start, end),
    countStageEvents(businessId, "Appointment Set", prevStart, prevEnd),
    countStageEvents(businessId, "Won", start, end),
    countStageEvents(businessId, "Won", prevStart, prevEnd),
  ]);

  const activeIds = messageFacet.conversations
    .map((row) => row?._id)
    .filter(Boolean);
  const totalConversations = activeIds.length;
  const newLeads = cohortDocs.length;

  const conversionRate =
    newLeads > 0 ? (customersWon / newLeads) * 100 : null;
  const prevConversionRate =
    prevNewLeads > 0 ? (prevCustomersWon / prevNewLeads) * 100 : null;
  const comparison = range.comparisonLabel;

  const stats = [
    {
      key: "conversations",
      label: "Total Conversations",
      value: totalConversations,
      displayValue: formatNumber(totalConversations),
      delta: buildDelta(totalConversations, prevActiveConversations, comparison),
    },
    {
      key: "leads",
      label: "New Leads",
      value: newLeads,
      displayValue: formatNumber(newLeads),
      delta: buildDelta(newLeads, prevNewLeads, comparison),
    },
    {
      key: "appointments",
      label: "Appointments Set",
      value: appointmentsSet,
      displayValue: formatNumber(appointmentsSet),
      delta: buildDelta(appointmentsSet, prevAppointmentsSet, comparison),
    },
    {
      key: "customers",
      label: "Customers",
      value: customersWon,
      displayValue: formatNumber(customersWon),
      delta: buildDelta(customersWon, prevCustomersWon, comparison),
    },
    {
      key: "conversion",
      label: "Conversion Rate",
      value: conversionRate,
      displayValue:
        conversionRate === null ? "—" : `${conversionRate.toFixed(1)}%`,
      delta: buildDelta(conversionRate, prevConversionRate, comparison),
    },
  ];

  const reachedOrders = cohortDocs.map(maxReachedOrder);
  const funnelCounts = FUNNEL_STAGES.map((stage, index) => {
    if (index === 0) return newLeads;
    return reachedOrders.filter((order) => order >= stage.minOrder).length;
  });
  const topFunnelCount = funnelCounts[0] || 0;

  const funnel = FUNNEL_STAGES.map((stage, index) => ({
    key: stage.key,
    label: stage.label,
    count: funnelCounts[index],
    displayCount: formatNumber(funnelCounts[index]),
    percent:
      topFunnelCount > 0
        ? Math.round((funnelCounts[index] / topFunnelCount) * 100)
        : 0,
  }));

  const { series, totals } = buildMessageSeries(range, messageFacet.volume);

  const owner = actor.owner || actor.user;
  const employees = await listTeam(businessId);
  const team = [
    { id: String(owner._id), name: owner.name || "Admin", isOwner: true },
  ];
  for (const employee of employees) {
    if (!team.some((member) => member.id === String(employee.id))) {
      team.push({
        id: String(employee.id),
        name: employee.name || "Team member",
        isOwner: false,
      });
    }
  }

  const teamById = new Map();
  const teamByName = new Map();
  for (const member of team) {
    teamById.set(member.id, {
      ...member,
      conversations: 0,
      appointments: 0,
      won: 0,
    });
    const normalized = member.name.trim().toLowerCase();
    if (normalized) teamByName.set(normalized, member.id);
  }

  const candidateFilter = {
    businessId,
    $or: [
      ...(activeIds.length ? [{ _id: { $in: activeIds } }] : []),
      { createdAt: { $gte: start, $lt: end } },
      {
        stageHistory: {
          $elemMatch: { changedAt: { $gte: start, $lt: end } },
        },
      },
    ],
  };

  const candidateDocs = await Conversation.find(candidateFilter)
    .select({
      assignedTo: 1,
      assignedToId: 1,
      stage: 1,
      stageHistory: 1,
      createdAt: 1,
      updatedAt: 1,
    })
    .lean();

  for (const doc of candidateDocs) {
    let agentId = doc.assignedToId ? String(doc.assignedToId) : "";
    if (!teamById.has(agentId)) {
      agentId =
        teamByName.get(String(doc.assignedTo || "").trim().toLowerCase()) || "";
    }
    if (!agentId) continue;

    const agent = teamById.get(agentId);
    agent.conversations += 1;
    if (hasStageEvent(doc, "Appointment Set", startMs, endMs)) {
      agent.appointments += 1;
    }
    if (hasStageEvent(doc, "Won", startMs, endMs)) {
      agent.won += 1;
    }
  }

  const leaderboard = [...teamById.values()]
    .filter((agent) => agent.conversations > 0)
    .sort(
      (a, b) =>
        b.won - a.won ||
        b.appointments - a.appointments ||
        b.conversations - a.conversations ||
        a.name.localeCompare(b.name)
    )
    .slice(0, 5)
    .map((agent, index) => {
      const rate =
        agent.conversations > 0
          ? (agent.won / agent.conversations) * 100
          : null;
      return {
        rank: index + 1,
        id: agent.id,
        name: agent.name,
        isOwner: agent.isOwner,
        conversations: agent.conversations,
        appointments: agent.appointments,
        won: agent.won,
        conversionRate: rate,
        displayConversionRate: rate === null ? "—" : `${rate.toFixed(1)}%`,
      };
    });

  const reminders = await loadTodayReminders(actor, range, now);

  return {
    generatedAt: now.toISOString(),
    stats,
    messages: {
      bucketUnit: range.bucketUnit,
      totals,
      series,
    },
    funnel,
    leaderboard,
    reminders,
  };
}
