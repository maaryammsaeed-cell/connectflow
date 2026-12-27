import { getAdminActor, listTeam } from "@/app/lib/access";
import { jsonError, jsonOk, readJson } from "@/app/lib/api";
import { limitKey } from "@/app/lib/rateLimit";
import { isWhatsAppConnected } from "@/app/lib/whatsapp";
import {
  serializeAutomationSettings,
} from "@/app/lib/automationDefaults";
import AutomationSettings from "@/app/models/AutomationSettings";

export const runtime = "nodejs";

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function cleanText(value, max) {
  return String(value ?? "").trim().slice(0, max);
}

function validTimezone(timezone) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

export async function GET() {
  const actor = await getAdminActor();
  if (!actor) {
    return jsonError("Only the workspace admin can manage automations.", 403);
  }

  const [doc, team] = await Promise.all([
    AutomationSettings.findOne({ businessId: actor.businessId }).lean(),
    listTeam(actor.businessId),
  ]);

  return jsonOk({
    settings: serializeAutomationSettings(doc, actor.business?.timezone),
    team: team.map((member) => ({
      id: String(member.id),
      name: member.name,
      role: member.role,
    })),
    whatsappConnected: isWhatsAppConnected(actor.business),
  });
}

export async function PUT(request) {
  const actor = await getAdminActor();
  if (!actor) {
    return jsonError("Only the workspace admin can manage automations.", 403);
  }

  const limited = limitKey("automations:update", actor.user._id, {
    limit: 30,
    windowMs: 60 * 1000,
    message: "Too many requests. Please wait a moment and try again.",
  });
  if (limited) return limited;

  const raw = await readJson(request);
  const input =
    raw?.settings && typeof raw.settings === "object" ? raw.settings : raw;
  if (!input || typeof input !== "object") {
    return jsonError("Invalid automation settings.", 400);
  }

  const errors = {};

  const timezone = cleanText(input.timezone, 80) || "Asia/Karachi";
  if (!validTimezone(timezone)) errors.timezone = "Invalid timezone.";

  const hoursIn = input.businessHours || {};
  const days = Array.isArray(hoursIn.days)
    ? [
        ...new Set(
          hoursIn.days
            .map(Number)
            .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
        ),
      ]
    : [];
  const open = cleanText(hoursIn.open, 5) || "10:00";
  const close = cleanText(hoursIn.close, 5) || "18:00";
  if (days.length === 0) errors.businessDays = "Select at least one working day.";
  if (!TIME_RE.test(open)) errors.open = "Open time must be HH:MM.";
  if (!TIME_RE.test(close)) errors.close = "Close time must be HH:MM.";
  if (open === close) errors.close = "Open and close time must be different.";

  const welcomeIn = input.welcome || {};
  const welcome = {
    enabled: Boolean(welcomeIn.enabled),
    text: cleanText(welcomeIn.text, 1000),
  };
  if (welcome.enabled && !welcome.text) {
    errors.welcome = "Welcome message text is required.";
  }

  const awayIn = input.away || {};
  const cooldownRaw = Number(awayIn.cooldownHours);
  const away = {
    enabled: Boolean(awayIn.enabled),
    text: cleanText(awayIn.text, 1000),
    cooldownHours: Number.isFinite(cooldownRaw)
      ? Math.min(72, Math.max(1, cooldownRaw))
      : 12,
  };
  if (away.enabled && !away.text) {
    errors.away = "Away message text is required.";
  }

  const keywordsIn = Array.isArray(input.keywords) ? input.keywords : [];
  if (keywordsIn.length > 50) {
    errors.keywords = "Maximum 50 keyword rules allowed.";
  }

  const keywords = [];
  for (let i = 0; i < Math.min(keywordsIn.length, 50); i += 1) {
    const rule = keywordsIn[i] || {};
    const words = (Array.isArray(rule.keywords) ? rule.keywords : [])
      .map((word) => cleanText(word, 60).toLowerCase())
      .filter(Boolean)
      .filter((word, index, arr) => arr.indexOf(word) === index)
      .slice(0, 30);
    const replyText = cleanText(rule.replyText, 1000);
    const enabled = rule.enabled !== false;

    if (enabled && words.length === 0) {
      errors[`keyword_${i}_words`] = "Add at least one keyword.";
    }
    if (enabled && !replyText) {
      errors[`keyword_${i}_reply`] = "Reply text is required.";
    }

    keywords.push({
      enabled,
      name: cleanText(rule.name, 80),
      keywords: words,
      matchType: rule.matchType === "exact" ? "exact" : "contains",
      replyText,
    });
  }

  const team = await listTeam(actor.businessId);
  const validEmployeeIds = new Set(team.map((member) => String(member.id)));

  const assignmentIn = input.assignment || {};
  const employeeIds = (
    Array.isArray(assignmentIn.employeeIds) ? assignmentIn.employeeIds : []
  )
    .map(String)
    .filter(
      (id, index, arr) =>
        validEmployeeIds.has(id) && arr.indexOf(id) === index
    );

  const assignment = {
    enabled: Boolean(assignmentIn.enabled),
    strategy: "round_robin",
    employeeIds,
  };

  if (Object.keys(errors).length > 0) {
    return jsonError("Please fix the highlighted fields.", 400, { errors });
  }

  const existing = await AutomationSettings.findOne({
    businessId: actor.businessId,
  }).lean();
  const nextIndex = Number(existing?.assignment?.nextIndex) || 0;

  const saved = await AutomationSettings.findOneAndUpdate(
    { businessId: actor.businessId },
    {
      $set: {
        businessId: actor.businessId,
        enabled: Boolean(input.enabled),
        timezone,
        businessHours: { days, open, close },
        welcome,
        away,
        keywords,
        assignment: { ...assignment, nextIndex },
      },
    },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  ).lean();

  return jsonOk({
    settings: serializeAutomationSettings(saved, actor.business?.timezone),
  });
}