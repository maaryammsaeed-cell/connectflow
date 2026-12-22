// Inbox ke shared helpers — client aur server dono jagah use hote hain,
// is liye yahan koi mongoose / DB import nahi hai.

export const INBOX_STAGES = [
  "New Lead",
  "Contacted",
  "Interested",
  "Appointment Set",
  "Follow-up",
  "Won",
  "Lost",
];

export const STAGE_STYLES = {
  "New Lead": "bg-blue-50 text-blue-700 ring-blue-100",
  Contacted: "bg-indigo-50 text-indigo-700 ring-indigo-100",
  Interested: "bg-amber-50 text-amber-700 ring-amber-100",
  "Appointment Set": "bg-cyan-50 text-cyan-700 ring-cyan-100",
  "Follow-up": "bg-violet-50 text-violet-700 ring-violet-100",
  Won: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  Lost: "bg-rose-50 text-rose-700 ring-rose-100",
};

export const INBOX_FILTERS = [
  { key: "all", label: "All" },
  { key: "unread", label: "Unread" },
  { key: "mine", label: "Mine" },
  { key: "unassigned", label: "Unassigned" },
  { key: "resolved", label: "Resolved" },
];

export function stageStyle(stage) {
  return STAGE_STYLES[stage] || STAGE_STYLES["New Lead"];
}

export function initialsOf(name) {
  return (
    String(name || "")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase() || "?"
  );
}

// "10:42 AM"
export function formatClock(value) {
  if (!value) return "";
  return new Date(value).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

// List mein: aaj -> time, kal -> "Yesterday", warna date
export function formatListTime(value) {
  if (!value) return "";
  const date = new Date(value);
  const now = new Date();

  const isSameDay =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  if (isSameDay) return formatClock(value);

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear();

  if (isYesterday) return "Yesterday";

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}
