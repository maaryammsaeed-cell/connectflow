export const AUTOMATION_DAYS = [
  { value: 0, label: "Sun" },
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
];

export function defaultAutomationSettings() {
  return {
    enabled: false,
    timezone: "Asia/Karachi",
    businessHours: {
      days: [1, 2, 3, 4, 5, 6],
      open: "10:00",
      close: "18:00",
    },
    welcome: { enabled: false, text: "" },
    away: { enabled: false, text: "", cooldownHours: 12 },
    keywords: [],
    assignment: {
      enabled: false,
      strategy: "round_robin",
      employeeIds: [],
      nextIndex: 0,
    },
  };
}

export function isValidTimezone(value) {
  if (!value || typeof value !== "string") return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

export function serializeAutomationSettings(doc, fallbackTimezone = "Asia/Karachi") {
  const base = defaultAutomationSettings();
  const fallback = isValidTimezone(fallbackTimezone)
    ? fallbackTimezone
    : base.timezone;

  if (!doc) {
    return { ...base, timezone: fallback };
  }

  const days = Array.isArray(doc.businessHours?.days)
    ? [
        ...new Set(
          doc.businessHours.days
            .map(Number)
            .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
        ),
      ]
    : base.businessHours.days;

  return {
    enabled: Boolean(doc.enabled),
    timezone: isValidTimezone(doc.timezone) ? doc.timezone : fallback,
    businessHours: {
      days,
      open: doc.businessHours?.open || base.businessHours.open,
      close: doc.businessHours?.close || base.businessHours.close,
    },
    welcome: {
      enabled: Boolean(doc.welcome?.enabled),
      text: doc.welcome?.text || "",
    },
    away: {
      enabled: Boolean(doc.away?.enabled),
      text: doc.away?.text || "",
      cooldownHours: Number(doc.away?.cooldownHours) || base.away.cooldownHours,
    },
    keywords: (Array.isArray(doc.keywords) ? doc.keywords : []).map((rule) => ({
      _id: rule._id ? String(rule._id) : "",
      enabled: rule.enabled !== false,
      name: rule.name || "",
      keywords: Array.isArray(rule.keywords) ? rule.keywords : [],
      matchType: rule.matchType === "exact" ? "exact" : "contains",
      replyText: rule.replyText || "",
    })),
    assignment: {
      enabled: Boolean(doc.assignment?.enabled),
      strategy: "round_robin",
      employeeIds: (Array.isArray(doc.assignment?.employeeIds)
        ? doc.assignment.employeeIds
        : []
      ).map(String),
      nextIndex: Number(doc.assignment?.nextIndex) || 0,
    },
  };
}