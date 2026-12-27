// Read-only, tenant-scoped tools for the Phase 1 AI assistant.
// Every query is filtered by the signed-in admin's businessId. Tool arguments
// never carry a businessId, so the model cannot access another workspace.

import { listTeam } from "@/app/lib/access";
import { AI_DEFAULT_RANGE, AI_RANGE_KEYS } from "@/app/lib/aiConstants";
import { getDashboardData } from "@/app/lib/dashboardData";
import {
  addDaysToKey,
  dateKeyInTimeZone,
  formatClockInTimeZone,
  getDayBounds,
  resolveDashboardRange,
} from "@/app/lib/dashboardRange";
import { INBOX_STAGES } from "@/app/lib/inbox";
import Conversation from "@/app/models/Conversation";
import Message from "@/app/models/Message";

const RANGE_SET = new Set(AI_RANGE_KEYS);
const REMINDER_FILTERS = [
  "pending",
  "overdue",
  "today",
  "tomorrow",
  "upcoming",
  "completed",
];

const MAX_LEADS = 10;
const MAX_REMINDERS = 15;
const MAX_MESSAGES = 12;

const RANGE_PROPERTY = {
  type: "string",
  enum: AI_RANGE_KEYS,
  description:
    "Date range preset. Omit to use the range currently selected on the admin dashboard.",
};

export const AI_TOOLS = [
  {
    type: "function",
    function: {
      name: "get_dashboard_summary",
      description:
        "Get the admin dashboard summary for a date range: key stats (total conversations, new leads, appointments set, customers won, conversion rate) with change vs the previous period, message totals, conversion funnel, top agents, and today's reminders. Use this for general performance, counts, and trend questions.",
      parameters: {
        type: "object",
        properties: {
          range: RANGE_PROPERTY,
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_leads",
      description:
        "Search leads (conversations) in the current business by name, phone, email, service, source, or assignee. Optionally filter by pipeline stage. Returns matching leads with stage, source, service, assignee, last message preview, notes preview, and any pending reminder. Use with no arguments to list recently updated leads and see total lead counts.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description:
              "Name, phone number, email, service, source, or assignee text to match (case-insensitive substring).",
          },
          stage: {
            type: "string",
            enum: INBOX_STAGES,
            description: "Exact pipeline stage filter.",
          },
          limit: {
            type: "integer",
            minimum: 1,
            maximum: MAX_LEADS,
            description: "Maximum number of leads to return (default 5).",
          },
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_reminders",
      description:
        "List lead reminders/follow-ups in the current business, using the business timezone. Filters: 'pending' (all incomplete), 'overdue' (incomplete and past due), 'today' (due anytime today, incomplete), 'tomorrow' (due tomorrow, incomplete), 'upcoming' (incomplete and due now or later), 'completed'. Returns lead name, phone, task, due date/time, assignee, and completion status.",
      parameters: {
        type: "object",
        properties: {
          filter: {
            type: "string",
            enum: REMINDER_FILTERS,
            description: "Which reminders to list (default 'pending').",
          },
          limit: {
            type: "integer",
            minimum: 1,
            maximum: MAX_REMINDERS,
            description: "Maximum number of reminders to return (default 10).",
          },
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_team_performance",
      description:
        "Get team performance for a date range: top agents ranked by deals won, then appointments set, then conversations handled, with conversion rate per agent. Only team members with at least one conversation in the range are included (top 5). Use for questions about the best performer, agents, or staff performance.",
      parameters: {
        type: "object",
        properties: {
          range: RANGE_PROPERTY,
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_conversation_messages",
      description:
        "Read recent WhatsApp messages for one lead in the current business. Identify the lead by name or phone number. Returns the lead summary and the most recent messages in chronological order. If multiple leads match, returns an ambiguous result with candidates instead of guessing.",
      parameters: {
        type: "object",
        properties: {
          lead: {
            type: "string",
            description: "Lead name or phone number to identify the conversation.",
          },
          limit: {
            type: "integer",
            minimum: 1,
            maximum: MAX_MESSAGES,
            description: "Maximum number of recent messages to return (default 8).",
          },
        },
        required: ["lead"],
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_business_overview",
      description:
        "Get the current business profile: name, category, business type, location, timezone, currency, services, working hours, description, website, WhatsApp connection status, and team roster (owner and active employees). Use for questions about the business setup or team size.",
      parameters: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
    },
  },
];

export const AI_TOOL_LABELS = {
  get_dashboard_summary: "Dashboard summary",
  search_leads: "Leads",
  list_reminders: "Reminders",
  get_team_performance: "Team performance",
  get_conversation_messages: "Conversation messages",
  get_business_overview: "Business profile",
};

function cleanText(value, max = 200) {
  const text = String(value ?? "")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= max) return text;
  return `${text.slice(0, Math.max(0, max - 3)).trimEnd()}...`;
}

function clampInt(value, fallback, min, max) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(Math.max(Math.trunc(number), min), max);
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildLeadMatch(query) {
  const clean = cleanText(query, 80);
  if (!clean) return null;

  const escaped = escapeRegExp(clean);
  const fields = [
    "customerName",
    "customerPhone",
    "customerEmail",
    "service",
    "assignedTo",
    "source",
  ];
  const or = fields.map((field) => ({
    [field]: { $regex: escaped, $options: "i" },
  }));

  // Phone numbers are often typed with a leading 0 or without country code.
  // Matching the last 9 digits catches those variants.
  const digits = clean.replace(/\D/g, "");
  if (digits.length >= 6) {
    const tail = digits.slice(-9);
    or.push({
      customerPhone: { $regex: escapeRegExp(tail), $options: "i" },
    });
  }

  return or;
}

function formatDueLabel(due, now, timeZone) {
  if (!due) return "";
  const clock = formatClockInTimeZone(due, timeZone);
  const dueKey = dateKeyInTimeZone(due, timeZone);
  const todayKey = dateKeyInTimeZone(now, timeZone);
  const tomorrowKey = addDaysToKey(todayKey, 1);
  const yesterdayKey = addDaysToKey(todayKey, -1);

  if (dueKey === todayKey) return `Today, ${clock}`;
  if (dueKey === tomorrowKey) return `Tomorrow, ${clock}`;
  if (dueKey === yesterdayKey) return `Yesterday, ${clock}`;
  return `${dueKey}, ${clock}`;
}

function reminderDueGroup(due, now, timeZone) {
  const dueKey = dateKeyInTimeZone(due, timeZone);
  const todayKey = dateKeyInTimeZone(now, timeZone);
  if (due.getTime() < now.getTime()) return "overdue";
  if (dueKey === todayKey) return "today";
  if (dueKey === addDaysToKey(todayKey, 1)) return "tomorrow";
  return "upcoming";
}

function mapReminder(doc, ctx) {
  const due = doc.reminderAt ? new Date(doc.reminderAt) : null;
  const completedAt = doc.reminderCompletedAt
    ? new Date(doc.reminderCompletedAt)
    : null;
  const completed = Boolean(completedAt);
  const leadName = doc.customerName || doc.customerPhone || "Unknown lead";

  return {
    lead: leadName,
    phone: doc.customerPhone || "",
    task: doc.reminderText || `Follow up with ${leadName}`,
    dueAt: due ? due.toISOString() : null,
    due: due ? formatDueLabel(due, ctx.now, ctx.timeZone) : "",
    status: completed
      ? "completed"
      : due
        ? reminderDueGroup(due, ctx.now, ctx.timeZone)
        : "unknown",
    completed,
    completedAt: completedAt ? completedAt.toISOString() : null,
    assignedTo: doc.assignedTo || "Unassigned",
  };
}

export function createAiToolContext(actor, { defaultRange } = {}) {
  const now = new Date();
  const { timeZone } = resolveDashboardRange(
    {},
    actor?.business?.timezone,
    now
  );

  return {
    actor,
    businessId: actor.businessId,
    now,
    timeZone,
    defaultRange: RANGE_SET.has(defaultRange) ? defaultRange : AI_DEFAULT_RANGE,
    dashboardCache: new Map(),
  };
}

function resolveToolRange(ctx, value) {
  const rangeKey = RANGE_SET.has(value) ? value : ctx.defaultRange;
  return resolveDashboardRange({ range: rangeKey }, ctx.timeZone, ctx.now);
}

function loadDashboard(ctx, rangeKey) {
  const key = RANGE_SET.has(rangeKey) ? rangeKey : ctx.defaultRange;
  if (!ctx.dashboardCache.has(key)) {
    const range = resolveToolRange(ctx, key);
    ctx.dashboardCache.set(key, {
      range,
      data: getDashboardData(ctx.actor, range, ctx.now),
    });
  }
  return ctx.dashboardCache.get(key);
}

async function getDashboardSummary(input, ctx) {
  const { range, data } = loadDashboard(ctx, input.range);
  const dashboard = await data;

  return {
    range: {
      key: range.key,
      label: range.label,
      from: range.fromKey,
      to: range.toKey,
      timeZone: range.timeZone,
      comparison: range.comparisonLabel,
      currentTime: ctx.now.toISOString(),
    },
    stats: dashboard.stats.map((stat) => ({
      label: stat.label,
      value: stat.displayValue,
      change: stat.delta?.text || "",
    })),
    messages: {
      received: dashboard.messages.totals.received,
      sent: dashboard.messages.totals.sent,
    },
    funnel: dashboard.funnel.map((stage) => ({
      stage: stage.label,
      leads: stage.count,
      percentOfNewLeads: stage.percent,
    })),
    topAgents: dashboard.leaderboard.map((agent) => ({
      name: agent.name,
      conversations: agent.conversations,
      appointments: agent.appointments,
      won: agent.won,
      conversionRate: agent.displayConversionRate,
    })),
    remindersToday: dashboard.reminders.map((reminder) => ({
      lead: reminder.leadName,
      task: reminder.task,
      due: reminder.timeLabel,
    })),
    notes:
      "Stats cover the selected date range in the business timezone. Conversion Rate = customers won divided by new leads created in the range. Funnel percent = share of new leads from the range that reached each stage. Top agents are ranked within the range. remindersToday lists up to 4 pending reminders due today.",
  };
}

async function searchLeads(input, ctx) {
  const filter = { businessId: ctx.businessId };
  const stage = typeof input.stage === "string" ? input.stage.trim() : "";

  if (stage) {
    if (!INBOX_STAGES.includes(stage)) {
      return { error: "Unknown pipeline stage.", validStages: INBOX_STAGES };
    }
    filter.stage = stage;
  }

  const patterns = buildLeadMatch(input.query);
  if (patterns) filter.$or = patterns;

  const limit = clampInt(input.limit, 5, 1, MAX_LEADS);
  const [totalCount, docs] = await Promise.all([
    Conversation.countDocuments(filter),
    Conversation.find(filter)
      .sort({ updatedAt: -1 })
      .limit(limit)
      .select({
        customerName: 1,
        customerPhone: 1,
        customerEmail: 1,
        stage: 1,
        source: 1,
        service: 1,
        assignedTo: 1,
        lastMessage: 1,
        lastMessageAt: 1,
        notes: 1,
        reminderAt: 1,
        reminderText: 1,
        reminderCompletedAt: 1,
        updatedAt: 1,
      })
      .lean(),
  ]);

  return {
    totalCount,
    showing: docs.length,
    truncated: totalCount > docs.length,
    leads: docs.map((doc) => {
      const pendingReminder =
        doc.reminderAt && !doc.reminderCompletedAt
          ? new Date(doc.reminderAt)
          : null;
      const leadName = doc.customerName || "Unknown lead";

      return {
        name: leadName,
        phone: doc.customerPhone || "",
        email: doc.customerEmail || "",
        stage: doc.stage || "New Lead",
        source: doc.source || "",
        service: doc.service || "",
        assignedTo: doc.assignedTo || "Unassigned",
        lastMessage: cleanText(doc.lastMessage, 160),
        lastMessageAt: doc.lastMessageAt
          ? new Date(doc.lastMessageAt).toISOString()
          : null,
        notes: cleanText(doc.notes, 240),
        nextReminder: pendingReminder
          ? {
              task: doc.reminderText || `Follow up with ${leadName}`,
              dueAt: pendingReminder.toISOString(),
              due: formatDueLabel(pendingReminder, ctx.now, ctx.timeZone),
            }
          : null,
        updatedAt: doc.updatedAt
          ? new Date(doc.updatedAt).toISOString()
          : null,
      };
    }),
  };
}

// reminderCompletedAt is null or missing on legacy documents.
const INCOMPLETE_REMINDER = {
  $or: [
    { reminderCompletedAt: null },
    { reminderCompletedAt: { $exists: false } },
  ],
};

async function listReminders(input, ctx) {
  const filterKey =
    typeof input.filter === "string"
      ? input.filter.trim().toLowerCase()
      : "pending";

  if (!REMINDER_FILTERS.includes(filterKey)) {
    return {
      error: "Unknown reminder filter.",
      validFilters: REMINDER_FILTERS,
    };
  }

  const limit = clampInt(input.limit, 10, 1, MAX_REMINDERS);
  const todayKey = dateKeyInTimeZone(ctx.now, ctx.timeZone);
  const today = getDayBounds(todayKey, ctx.timeZone);
  const tomorrow = getDayBounds(addDaysToKey(todayKey, 1), ctx.timeZone);
  const base = { businessId: ctx.businessId, reminderAt: { $ne: null } };

  let filter;
  let sort;

  if (filterKey === "pending") {
    filter = { ...base, ...INCOMPLETE_REMINDER };
    sort = { reminderAt: 1 };
  } else if (filterKey === "overdue") {
    filter = { ...base, ...INCOMPLETE_REMINDER, reminderAt: { $lt: ctx.now } };
    sort = { reminderAt: 1 };
  } else if (filterKey === "today") {
    filter = {
      ...base,
      ...INCOMPLETE_REMINDER,
      reminderAt: { $gte: today.start, $lt: today.end },
    };
    sort = { reminderAt: 1 };
  } else if (filterKey === "tomorrow") {
    filter = {
      ...base,
      ...INCOMPLETE_REMINDER,
      reminderAt: { $gte: tomorrow.start, $lt: tomorrow.end },
    };
    sort = { reminderAt: 1 };
  } else if (filterKey === "upcoming") {
    filter = { ...base, ...INCOMPLETE_REMINDER, reminderAt: { $gte: ctx.now } };
    sort = { reminderAt: 1 };
  } else {
    filter = {
      businessId: ctx.businessId,
      reminderAt: { $ne: null },
      reminderCompletedAt: { $ne: null },
    };
    sort = { reminderCompletedAt: -1 };
  }

  const [totalCount, docs] = await Promise.all([
    Conversation.countDocuments(filter),
    Conversation.find(filter)
      .sort(sort)
      .limit(limit)
      .select({
        customerName: 1,
        customerPhone: 1,
        reminderAt: 1,
        reminderText: 1,
        reminderCompletedAt: 1,
        assignedTo: 1,
      })
      .lean(),
  ]);

  return {
    filter: filterKey,
    timeZone: ctx.timeZone,
    currentTime: ctx.now.toISOString(),
    totalCount,
    showing: docs.length,
    truncated: totalCount > docs.length,
    reminders: docs.map((doc) => mapReminder(doc, ctx)),
  };
}

async function getTeamPerformance(input, ctx) {
  const { range, data } = loadDashboard(ctx, input.range);
  const dashboard = await data;

  return {
    range: {
      key: range.key,
      label: range.label,
      from: range.fromKey,
      to: range.toKey,
      comparison: range.comparisonLabel,
      timeZone: range.timeZone,
    },
    topAgents: dashboard.leaderboard.map((agent) => ({
      rank: agent.rank,
      name: agent.name,
      isOwner: agent.isOwner,
      conversations: agent.conversations,
      appointments: agent.appointments,
      won: agent.won,
      conversionRate: agent.displayConversionRate,
    })),
    notes:
      "Only team members with at least one conversation in the selected range are listed (top 5). Ranking order: won, then appointments, then conversations.",
  };
}

async function getConversationMessages(input, ctx) {
  const lead = cleanText(input.lead, 80);
  if (!lead) return { error: "Provide a lead name or phone number." };

  const limit = clampInt(input.limit, 8, 1, MAX_MESSAGES);
  const patterns = buildLeadMatch(lead);

  const matches = await Conversation.find({
    businessId: ctx.businessId,
    $or: patterns,
  })
    .sort({ lastMessageAt: -1, updatedAt: -1 })
    .limit(3)
    .select({
      customerName: 1,
      customerPhone: 1,
      stage: 1,
      assignedTo: 1,
      service: 1,
      source: 1,
      notes: 1,
      reminderAt: 1,
      reminderText: 1,
      reminderCompletedAt: 1,
    })
    .lean();

  if (matches.length === 0) {
    return {
      found: false,
      message: `No lead matched "${lead}" in this business.`,
    };
  }

  if (matches.length > 1) {
    return {
      found: false,
      ambiguous: true,
      message:
        "Multiple leads match. Ask the user which lead they mean, or search again with the full name or phone number.",
      candidates: matches.map((doc) => ({
        name: doc.customerName || "Unknown lead",
        phone: doc.customerPhone || "",
        stage: doc.stage || "New Lead",
      })),
    };
  }

  const conversation = matches[0];
  const scope = {
    businessId: ctx.businessId,
    conversationId: conversation._id,
  };
  const [totalMessages, recent] = await Promise.all([
    Message.countDocuments(scope),
    Message.find(scope)
      .sort({ createdAt: -1 })
      .limit(limit)
      .select({ direction: 1, body: 1, automated: 1, createdAt: 1 })
      .lean(),
  ]);

  const messages = recent.reverse().map((message) => ({
    from: message.direction === "in" ? "lead" : "business",
    body: cleanText(message.body, 500),
    at: message.createdAt ? new Date(message.createdAt).toISOString() : null,
    automated: Boolean(message.automated),
  }));

  const pendingReminder =
    conversation.reminderAt && !conversation.reminderCompletedAt
      ? new Date(conversation.reminderAt)
      : null;
  const leadName = conversation.customerName || "Unknown lead";

  return {
    found: true,
    lead: {
      name: leadName,
      phone: conversation.customerPhone || "",
      stage: conversation.stage || "New Lead",
      source: conversation.source || "",
      service: conversation.service || "",
      assignedTo: conversation.assignedTo || "Unassigned",
      notes: cleanText(conversation.notes, 300),
      nextReminder: pendingReminder
        ? {
            task: conversation.reminderText || `Follow up with ${leadName}`,
            dueAt: pendingReminder.toISOString(),
            due: formatDueLabel(pendingReminder, ctx.now, ctx.timeZone),
          }
        : null,
    },
    totalMessages,
    showing: messages.length,
    truncated: totalMessages > messages.length,
    messages,
  };
}

async function getBusinessOverview(_input, ctx) {
  const business = ctx.actor.business || {};
  const owner = ctx.actor.owner || ctx.actor.user || {};
  const employees = await listTeam(ctx.businessId);

  const services = Array.isArray(business.services)
    ? business.services
        .slice(0, 20)
        .map((item) => cleanText(item, 80))
        .filter(Boolean)
    : [];
  const otherServices = Array.isArray(business.otherServices)
    ? business.otherServices
        .slice(0, 10)
        .map((item) => cleanText(item, 80))
        .filter(Boolean)
    : [];

  return {
    name: cleanText(business.name, 100),
    category: cleanText(business.category, 80),
    businessType: cleanText(business.businessType, 80),
    city: cleanText(business.city, 80),
    country: cleanText(business.country, 80),
    timezone: ctx.timeZone,
    currency: cleanText(business.currency, 60),
    services,
    otherServices,
    workingDays: Array.isArray(business.workingDays)
      ? business.workingDays.slice(0, 7)
      : [],
    workingHours:
      business.openTime || business.closeTime
        ? `${business.openTime || "?"} - ${business.closeTime || "?"}`
        : "",
    website: cleanText(business.website, 200),
    description: cleanText(business.description, 300),
    whatsappConnected: Boolean(business.whatsappConnected),
    whatsappNumber: cleanText(
      business.whatsappDisplayNumber || business.whatsappNumber,
      40
    ),
    employeesBand: cleanText(business.employees, 40),
    branches: cleanText(business.branches, 40),
    team: {
      owner: cleanText(owner.name || "Admin", 80),
      activeEmployees: employees.length,
      totalMembers: employees.length + 1,
      employeeNames: employees
        .slice(0, 15)
        .map((employee) => cleanText(employee.name || "Team member", 80)),
    },
  };
}

export async function executeAiTool(name, args, ctx) {
  const input =
    args && typeof args === "object" && !Array.isArray(args) ? args : {};

  switch (name) {
    case "get_dashboard_summary":
      return getDashboardSummary(input, ctx);
    case "search_leads":
      return searchLeads(input, ctx);
    case "list_reminders":
      return listReminders(input, ctx);
    case "get_team_performance":
      return getTeamPerformance(input, ctx);
    case "get_conversation_messages":
      return getConversationMessages(input, ctx);
    case "get_business_overview":
      return getBusinessOverview(input, ctx);
    default:
      return { error: "Unknown tool." };
  }
}
