// Reminders page ke shared helpers — client aur server dono jagah use hote hain,
// is liye yahan koi mongoose / DB import nahi hai.

export const REMINDER_FILTERS = [
  { key: "all", label: "All" },
  { key: "overdue", label: "Overdue" },
  { key: "today", label: "Today" },
  { key: "upcoming", label: "Upcoming" },
  { key: "completed", label: "Completed" },
];

export const REMINDER_GROUPS = ["overdue", "today", "tomorrow", "upcoming"];

export const REMINDER_GROUP_LABELS = {
  overdue: "Overdue",
  today: "Today",
  tomorrow: "Tomorrow",
  upcoming: "Upcoming",
};

export function toLocalDateTimeInput(value) {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function defaultReminderInput(now = Date.now()) {
  const date = new Date(now);
  date.setDate(date.getDate() + 1);
  date.setHours(10, 0, 0, 0);
  return toLocalDateTimeInput(date);
}

export function presetReminderInput({ days = 1, hour = 10 } = {}, now = Date.now()) {
  const date = new Date(now);
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return toLocalDateTimeInput(date);
}

function startOfDay(value) {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
}

// overdue | today | tomorrow | upcoming
export function reminderGroup(value, now = Date.now()) {
  if (!value) return "upcoming";

  const date = new Date(value);
  const target = date.getTime();
  const current = new Date(now).getTime();
  if (Number.isNaN(target)) return "upcoming";

  if (target < current) return "overdue";

  const today = startOfDay(current);
  const reminderDay = startOfDay(target);
  const diffDays = Math.round((reminderDay - today) / 86400000);

  if (diffDays === 0) return "today";
  if (diffDays === 1) return "tomorrow";
  return "upcoming";
}

// "Today, 3:00 PM", "Tomorrow, 10:00 AM", "Fri, 26 Dec, 10:00 AM"
export function formatDueWhen(value, now = Date.now()) {
  if (!value) return "—";

  const date = new Date(value);
  const target = date.getTime();
  const current = new Date(now).getTime();
  if (Number.isNaN(target)) return "—";

  const time = date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const today = startOfDay(current);
  const reminderDay = startOfDay(target);
  const diffDays = Math.round((reminderDay - today) / 86400000);

  if (diffDays === 0) return `Today, ${time}`;
  if (diffDays === 1) return `Tomorrow, ${time}`;
  if (diffDays === -1) return `Yesterday, ${time}`;

  const options = { weekday: "short", day: "numeric", month: "short" };
  if (date.getFullYear() !== new Date(current).getFullYear()) {
    options.year = "numeric";
  }

  const day = date.toLocaleDateString("en-GB", options);
  return `${day}, ${time}`;
}

function humanDuration(ms) {
  const minutes = Math.max(1, Math.floor(ms / 60000));

  if (minutes < 60) return `${minutes}m`;

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (hours < 24) {
    return remainingMinutes ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
  }

  const days = Math.floor(hours / 24);
  const remainingHours = hours % 24;
  return remainingHours ? `${days}d ${remainingHours}h` : `${days}d`;
}

// "Overdue by 2h 10m", "In 35m", "Due now"
export function formatDueRelative(value, now = Date.now()) {
  if (!value) return "";

  const target = new Date(value).getTime();
  const current = new Date(now).getTime();
  if (Number.isNaN(target)) return "";

  const diff = target - current;
  if (Math.abs(diff) < 60000) return "Due now";

  const duration = humanDuration(Math.abs(diff));
  return diff < 0 ? `Overdue by ${duration}` : `In ${duration}`;
}

// Overdue rows mein "Overdue 3h" dikhane ke liye — sirf duration.
export function formatOverdueAge(value, now = Date.now()) {
  const target = new Date(value).getTime();
  const current = new Date(now).getTime();
  if (Number.isNaN(target) || target >= current) return "";
  return humanDuration(current - target);
}

// "just now", "2h ago", "3d ago", "25 Dec"
export function formatTimeAgo(value, now = Date.now()) {
  if (!value) return "";

  const date = new Date(value);
  const target = date.getTime();
  const current = new Date(now).getTime();
  if (Number.isNaN(target)) return "";

  const diff = Math.max(0, current - target);
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

export function isSameLocalDay(first, second) {
  const a = new Date(first);
  const b = new Date(second);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return false;

  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function localDateKey(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}`;
}

// Calendar tile ke liye: { month: "DEC", day: "25" }
export function calendarParts(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { month: "", day: "—" };

  return {
    month: date
      .toLocaleDateString("en-GB", { month: "short" })
      .toUpperCase(),
    day: date.toLocaleDateString("en-GB", { day: "2-digit" }),
  };
}

export function snoozePresets(now = Date.now()) {
  const base = new Date(now);

  const inHours = (hours) => new Date(base.getTime() + hours * 60 * 60 * 1000);

  const atMorning = (daysAhead) => {
    const date = new Date(base);
    date.setDate(date.getDate() + daysAhead);
    date.setHours(9, 0, 0, 0);
    return date;
  };

  return [
    { key: "1h", label: "In 1 hour", at: inHours(1) },
    { key: "3h", label: "In 3 hours", at: inHours(3) },
    { key: "tomorrow", label: "Tomorrow morning", at: atMorning(1) },
    { key: "week", label: "Next week", at: atMorning(7) },
  ];
}
