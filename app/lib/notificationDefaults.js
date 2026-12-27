// Notification event metadata and defaults.
// Client-safe: no mongoose / server-only imports.

export const NOTIFICATION_EVENTS = [
  {
    key: "lead_created",
    label: "New lead created",
    description:
      "When a genuinely new lead arrives (new WhatsApp contact or manually added lead).",
  },
  {
    key: "appointment_scheduled",
    label: "Appointment / reminder scheduled",
    description:
      'When a lead moves to "Appointment Set" or a reminder date is set.',
  },
  {
    key: "urgent_inquiry",
    label: "Urgent customer inquiry",
    description:
      "When an incoming WhatsApp message contains one of your urgent keywords.",
  },
];

export const NOTIFICATION_EVENT_KEYS = NOTIFICATION_EVENTS.map(
  (event) => event.key
);

export const NOTIFICATION_CHANNELS = [
  { key: "inApp", label: "In-app" },
  { key: "email", label: "Email" },
  { key: "push", label: "Browser push" },
];

export const DEFAULT_URGENT_KEYWORDS = ["urgent", "emergency", "asap"];

export const DEFAULT_CHANNEL_PREFS = {
  inApp: true,
  email: true,
  push: true,
};

export function defaultEventPrefs() {
  return {
    lead_created: { ...DEFAULT_CHANNEL_PREFS },
    appointment_scheduled: { ...DEFAULT_CHANNEL_PREFS },
    urgent_inquiry: { ...DEFAULT_CHANNEL_PREFS },
  };
}

export function defaultNotificationPreferences() {
  return {
    events: defaultEventPrefs(),
    urgentKeywords: [...DEFAULT_URGENT_KEYWORDS],
  };
}

export function normalizeUrgentKeywords(value) {
  const list = Array.isArray(value) ? value : [];
  const seen = new Set();
  const out = [];

  for (const item of list) {
    const clean = String(item || "").trim().toLowerCase().slice(0, 40);
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
    if (out.length >= 20) break;
  }

  return out;
}

// Merge a stored preference document (or null) with defaults so new events
// always have a complete matrix.
export function mergeNotificationPreferences(doc) {
  const defaults = defaultNotificationPreferences();
  const rawEvents = doc?.events || {};
  const events = {};

  for (const key of NOTIFICATION_EVENT_KEYS) {
    const source = rawEvents[key] || {};
    events[key] = {
      inApp: source.inApp !== undefined ? Boolean(source.inApp) : true,
      email: source.email !== undefined ? Boolean(source.email) : true,
      push: source.push !== undefined ? Boolean(source.push) : true,
    };
  }

  // An explicitly saved empty list means "no urgent keywords" (feature off).
  const hasKeywordsField = Boolean(doc && Array.isArray(doc.urgentKeywords));
  return {
    events,
    urgentKeywords: hasKeywordsField
      ? normalizeUrgentKeywords(doc.urgentKeywords)
      : defaults.urgentKeywords,
  };
}

// Type keys that can be stored on Notification documents.
export const OWNER_NOTIFICATION_TYPES = NOTIFICATION_EVENT_KEYS;
export const EMPLOYEE_NOTIFICATION_TYPES = ["lead_assigned", "reminder_assigned"];
