// Leads page ke shared helpers — client aur server dono jagah use hote hain,
// is liye yahan koi mongoose / DB import nahi hai.

export const LEAD_SOURCES = [
  "WhatsApp",
  "Instagram",
  "Facebook",
  "Website",
  "Walk-in",
  "Referral",
  "Manual",
  "Other",
];

export const LEAD_STAGE_TABS = [
  { key: "All", label: "All" },
  { key: "New Lead", label: "New Lead" },
  { key: "Contacted", label: "Contacted" },
  { key: "Interested", label: "Interested" },
  { key: "Appointment Set", label: "Appointment Set" },
  { key: "Follow-up", label: "Follow-up" },
  { key: "Won", label: "Won" },
  { key: "Lost", label: "Lost" },
];

const AVATAR_STYLES = [
  "bg-rose-100 text-rose-700",
  "bg-amber-100 text-amber-700",
  "bg-emerald-100 text-emerald-700",
  "bg-sky-100 text-sky-700",
  "bg-violet-100 text-violet-700",
  "bg-teal-100 text-teal-700",
];

// Naam se ek stable pastel avatar colour nikalta hai
export function avatarStyle(name) {
  const text = String(name || "");
  let hash = 0;

  for (let index = 0; index < text.length; index += 1) {
    hash = (hash * 31 + text.charCodeAt(index)) >>> 0;
  }

  return AVATAR_STYLES[hash % AVATAR_STYLES.length];
}

export function phoneDigits(value) {
  return String(value || "").replace(/\D/g, "");
}

// Pakistan default hai — local 0300... ko 92300... bana dete hain
export function waNumber(value) {
  const digits = phoneDigits(value);
  if (digits.startsWith("0")) return `92${digits.slice(1)}`;
  return digits;
}

export function formatRelativeTime(value, now = Date.now()) {
  if (!value) return "—";

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  const diff = Math.max(0, now - date.getTime());
  const minutes = Math.floor(diff / 60000);

  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  const options = { day: "numeric", month: "short" };
  if (date.getFullYear() !== new Date(now).getFullYear()) {
    options.year = "numeric";
  }

  return date.toLocaleDateString("en-GB", options);
}

export function formatFullDateTime(value) {
  if (!value) return "";

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function csvEscape(value) {
  const text = value === null || value === undefined ? "" : String(value);
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}
