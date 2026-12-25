"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { initialsOf } from "@/app/lib/inbox";
import { avatarStyle, waNumber } from "@/app/lib/leads";
import {
  REMINDER_FILTERS,
  formatDueWhen,
  formatOverdueAge,
  formatTimeAgo,
  isSameLocalDay,
  localDateKey,
  reminderGroup,
} from "@/app/lib/reminders";
import ReminderModal from "./ReminderModal";

const PAGE_SIZE = 5;

const ICON_PATHS = {
  bell: "M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0",
  clock: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2",
  alert: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 8v4M12 16h.01",
  calendar:
    "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z",
  plus: "M12 5v14M5 12h14",
  inbox: "M3 13l3-8h12l3 8v6H3zM3 13h5l1 2h6l1-2h5",
  check: "M20 6L9 17l-5-5",
  close: "M18 6L6 18M6 6l12 12",
  chevronLeft: "M15 18l-6-6 6-6",
  chevronRight: "M9 18l6-6-6-6",
  edit: "M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z",
  trash:
    "M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6",
  user: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8",
  list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
};

const STATUS_LABELS = {
  overdue: "Overdue",
  today: "Due Today",
  upcoming: "Upcoming",
  completed: "Completed",
};

const STATUS_STYLES = {
  overdue: "bg-rose-50 text-rose-600",
  today: "bg-amber-50 text-amber-700",
  upcoming: "bg-sky-50 text-sky-700",
  completed: "bg-emerald-50 text-emerald-700",
};

const CHIP_STYLES = {
  overdue: "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100",
  today: "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100",
  upcoming: "border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100",
  completed:
    "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100",
};

const STAT_TONES = {
  neutral: {
    card: "border-slate-200 bg-white",
    value: "text-slate-900",
    hint: "text-slate-400",
  },
  rose: {
    card: "border-rose-200 bg-rose-50/60",
    value: "text-rose-600",
    hint: "text-rose-500",
  },
  emerald: {
    card: "border-emerald-200 bg-emerald-50/60",
    value: "text-emerald-700",
    hint: "text-emerald-600",
  },
};

const EMPTY_STATES = {
  all: {
    icon: "bell",
    title: "No reminders scheduled",
    text: "Create a reminder to follow up with customers at the right time. Reminders you set from the inbox will also appear here.",
  },
  overdue: {
    icon: "alert",
    title: "No overdue reminders",
    text: "You're all caught up. Nothing needs urgent attention right now.",
  },
  today: {
    icon: "clock",
    title: "Nothing due today",
    text: "You have no follow-ups left for today. Check upcoming reminders to plan ahead.",
  },
  upcoming: {
    icon: "calendar",
    title: "No upcoming reminders",
    text: "Schedule a follow-up to stay on top of future customer conversations.",
  },
  completed: {
    icon: "check",
    title: "No completed reminders yet",
    text: "Check off a reminder when it's done and it will show up here.",
  },
};

function Icon({ name, className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

function WhatsAppIcon({ className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M12.04 2c-5.5 0-9.96 4.46-9.96 9.96 0 1.76.46 3.45 1.32 4.95L2 22l5.23-1.37a9.9 9.9 0 0 0 4.8 1.23h.01c5.5 0 9.96-4.46 9.96-9.96S17.54 2 12.04 2zm0 18.13h-.01a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-3.1.81.83-3.02-.2-.31a8.15 8.15 0 0 1-1.25-4.35c0-4.52 3.68-8.2 8.21-8.2 2.19 0 4.25.86 5.8 2.41a8.15 8.15 0 0 1 2.4 5.8c0 4.53-3.68 8.19-8.2 8.19zm4.5-6.13c-.25-.13-1.46-.72-1.69-.8-.23-.09-.4-.13-.56.12-.17.25-.65.8-.8.97-.14.16-.29.18-.54.06-.25-.13-1.05-.39-2-1.23-.74-.66-1.24-1.48-1.38-1.73-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.14.16-.25.25-.41.08-.17.04-.31-.02-.43-.06-.13-.56-1.35-.77-1.85-.2-.48-.41-.42-.56-.42h-.48c-.16 0-.43.06-.65.31-.23.25-.86.84-.86 2.05s.88 2.38 1 2.54c.13.17 1.73 2.64 4.2 3.7.59.25 1.05.4 1.4.51.59.19 1.13.16 1.56.1.47-.07 1.46-.6 1.66-1.18.21-.58.21-1.08.15-1.18-.06-.11-.23-.17-.48-.29z" />
    </svg>
  );
}

function reminderStateOf(reminder, now) {
  if (reminder.reminderCompletedAt) return "completed";

  const group = reminderGroup(reminder.reminderAt, now);
  if (group === "overdue" || group === "today") return group;
  return "upcoming";
}

function sortForFilter(list, filter) {
  if (filter === "completed") {
    return [...list].sort(
      (a, b) =>
        new Date(b.reminderCompletedAt || b.reminderAt).getTime() -
        new Date(a.reminderCompletedAt || a.reminderAt).getTime()
    );
  }

  return [...list].sort(
    (a, b) =>
      new Date(a.reminderAt).getTime() - new Date(b.reminderAt).getTime()
  );
}

function StatCard({ stat }) {
  const tone = STAT_TONES[stat.tone] || STAT_TONES.neutral;

  return (
    <div className={`rounded-xl border px-4 py-3.5 sm:px-5 ${tone.card}`}>
      <p className="text-[12px] font-medium text-slate-500">{stat.label}</p>
      <p
        className={`mt-1.5 text-[18px] font-bold leading-tight tracking-tight ${tone.value}`}
      >
        {stat.value}
      </p>
      <p
        className={`mt-1 text-[11px] font-medium ${
          stat.hintClass || tone.hint
        }`}
      >
        {stat.hint}
      </p>
    </div>
  );
}

function ReminderRow({
  reminder,
  now,
  state,
  busy,
  onToggle,
  onEdit,
  onDelete,
}) {
  const completed = state === "completed";
  const overdue = state === "overdue";
  const displayName =
    reminder.customerName || reminder.customerPhone || "Unknown lead";
  const when = formatDueWhen(reminder.reminderAt, now);
  const overdueAge = overdue ? formatOverdueAge(reminder.reminderAt, now) : "";
  const doneAgo =
    completed && reminder.reminderCompletedAt
      ? formatTimeAgo(reminder.reminderCompletedAt, now)
      : "";
  const task = reminder.reminderText || "No note added for this reminder.";
  const assignee = reminder.assignedTo || "";
  const firstName = assignee ? assignee.trim().split(/\s+/)[0] : "";

  return (
    <tr
      className={`border-t border-slate-100 transition hover:bg-slate-50/70 ${
        busy ? "opacity-60" : ""
      }`}
    >
      <td className="px-2 py-2.5 align-middle">
        <input
          type="checkbox"
          checked={completed}
          onChange={() => onToggle(reminder)}
          disabled={busy}
          aria-label={
            completed
              ? `Mark reminder for ${displayName} as pending`
              : `Mark reminder for ${displayName} as done`
          }
          title={
            completed
              ? "Reopen this reminder"
              : "Mark as done (moves it to Completed)"
          }
          className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-emerald-600 disabled:cursor-wait disabled:opacity-50"
        />
      </td>

      <td className="whitespace-nowrap px-2 py-2.5 align-middle">
        <span
          className={`inline-flex rounded-md px-2 py-0.5 text-[10.5px] font-semibold leading-4 ${STATUS_STYLES[state]}`}
        >
          {STATUS_LABELS[state]}
        </span>
      </td>

      <td className="px-2 py-2.5 align-middle">
        <Link
          href={`/inbox?c=${reminder._id}`}
          className="block max-w-[190px] truncate text-[13px] font-semibold leading-snug text-slate-900 transition hover:text-emerald-700"
          title={displayName}
        >
          {displayName}
        </Link>
        <p className="mt-0.5 max-w-[190px] truncate text-[11px] leading-snug text-slate-500">
          {reminder.customerPhone || "No phone number"}
        </p>
      </td>

      <td className="px-2 py-2.5 align-middle">
        <p
          className={`line-clamp-2 max-w-[340px] text-[12px] leading-[1.45] ${
            reminder.reminderText
              ? "text-slate-600"
              : "italic text-slate-400"
          }`}
          title={reminder.reminderText || undefined}
        >
          {task}
        </p>
      </td>

      <td className="whitespace-nowrap px-2 py-2.5 align-middle">
        <p className="text-[12px] font-medium leading-snug text-slate-800">
          {when}
        </p>
        {overdueAge ? (
          <p className="mt-0.5 text-[10.5px] font-medium leading-snug text-rose-500">
            (Overdue {overdueAge})
          </p>
        ) : null}
        {doneAgo ? (
          <p className="mt-0.5 text-[10.5px] font-medium leading-snug text-emerald-600">
            (Done {doneAgo})
          </p>
        ) : null}
      </td>

      <td className="px-2 py-2.5 align-middle">
        {assignee ? (
          <div className="flex items-center gap-1.5" title={assignee}>
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[9px] font-bold ${avatarStyle(
                assignee
              )}`}
            >
              {initialsOf(assignee)}
            </span>
            <span className="max-w-[76px] truncate text-[12px] font-medium text-slate-700">
              {firstName}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-slate-400">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-dashed border-slate-300 bg-white">
              <Icon name="user" className="h-3 w-3" />
            </span>
            <span className="text-[11.5px]">Unassigned</span>
          </div>
        )}
      </td>

      <td className="whitespace-nowrap px-2 py-2.5 align-middle">
        <div className="flex items-center gap-1">
          {reminder.customerPhone ? (
            <a
              href={`https://wa.me/${waNumber(reminder.customerPhone)}`}
              target="_blank"
              rel="noopener noreferrer"
              title={`Chat on WhatsApp with ${displayName}`}
              aria-label={`Chat on WhatsApp with ${displayName}`}
              className="inline-flex h-8 items-center gap-1 rounded-md bg-emerald-500 px-2 text-[10.5px] font-semibold text-white shadow-sm transition hover:bg-emerald-600"
            >
              <WhatsAppIcon className="h-3.5 w-3.5 shrink-0" />
              Chat on WhatsApp
            </a>
          ) : (
            <span
              title="No phone number available"
              className="inline-flex h-8 cursor-not-allowed items-center gap-1 rounded-md bg-slate-100 px-2 text-[10.5px] font-semibold text-slate-400"
            >
              <WhatsAppIcon className="h-3.5 w-3.5 shrink-0" />
              Chat on WhatsApp
            </span>
          )}

          <button
            type="button"
            onClick={() => onEdit(reminder)}
            disabled={busy}
            title="Edit reminder"
            aria-label={`Edit reminder for ${displayName}`}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Icon name="edit" className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onDelete(reminder)}
            disabled={busy}
            title="Delete reminder"
            aria-label={`Delete reminder for ${displayName}`}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white text-rose-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Icon name="trash" className="h-3.5 w-3.5" />
          </button>
        </div>
      </td>
    </tr>
  );
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function buildCalendarCells(monthDate) {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const cells = [];

  for (let index = 0; index < 42; index += 1) {
    const date = new Date(year, month, 1 - firstWeekday + index);
    cells.push({
      date,
      inMonth: date.getMonth() === month,
    });
  }

  return cells;
}

function ReminderCalendar({ items, now, onEdit, onOpenReminder }) {
  const [monthDate, setMonthDate] = useState(() => {
    const base = new Date(now);
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });

  const cells = useMemo(() => buildCalendarCells(monthDate), [monthDate]);

  const itemsByDay = useMemo(() => {
    const grouped = {};
    for (const item of items) {
      const key = localDateKey(item.reminderAt);
      if (!key) continue;
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(item);
    }
    return grouped;
  }, [items]);

  const monthLabel = monthDate.toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
  });
  const today = new Date(now);
  const isCurrentMonth =
    monthDate.getFullYear() === today.getFullYear() &&
    monthDate.getMonth() === today.getMonth();

  function shiftMonth(delta) {
    setMonthDate(
      (current) =>
        new Date(current.getFullYear(), current.getMonth() + delta, 1)
    );
  }

  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-3 py-2.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="Previous month"
            title="Previous month"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 hover:text-slate-700"
          >
            <Icon name="chevronLeft" className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="Next month"
            title="Next month"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 hover:text-slate-700"
          >
            <Icon name="chevronRight" className="h-4 w-4" />
          </button>
          <h2 className="ml-1.5 text-[15px] font-bold tracking-tight text-slate-900">
            {monthLabel}
          </h2>
          {!isCurrentMonth ? (
            <button
              type="button"
              onClick={() =>
                setMonthDate(new Date(today.getFullYear(), today.getMonth(), 1))
              }
              className="ml-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Today
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[10.5px] font-medium text-slate-500">
          {["overdue", "today", "upcoming", "completed"].map((key) => (
            <span key={key} className="inline-flex items-center gap-1.5">
              <span
                className={`h-2 w-2 rounded-full ${
                  key === "overdue"
                    ? "bg-rose-500"
                    : key === "today"
                      ? "bg-amber-500"
                      : key === "upcoming"
                        ? "bg-sky-500"
                        : "bg-emerald-500"
                }`}
              />
              {STATUS_LABELS[key]}
            </span>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[760px]">
          <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50/70">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="px-2 py-2 text-[10.5px] font-semibold uppercase tracking-wide text-slate-400"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {cells.map((cell) => {
              const key = localDateKey(cell.date);
              const dayItems = itemsByDay[key] || [];
              const isToday = isSameLocalDay(cell.date, now);
              const visibleItems = dayItems.slice(0, 3);
              const extraCount = dayItems.length - visibleItems.length;

              return (
                <div
                  key={key}
                  className={`min-h-[116px] border-b border-r border-slate-100 p-1.5 [&:nth-child(7n)]:border-r-0 ${
                    cell.inMonth ? "bg-white" : "bg-slate-50/60"
                  }`}
                >
                  <div className="flex items-center justify-between px-0.5">
                    <span
                      className={`flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-[11px] font-semibold ${
                        isToday
                          ? "bg-emerald-600 text-white"
                          : cell.inMonth
                            ? "text-slate-600"
                            : "text-slate-300"
                      }`}
                    >
                      {cell.date.getDate()}
                    </span>
                    {dayItems.length > 0 ? (
                      <span className="text-[10px] font-medium text-slate-400">
                        {dayItems.length}
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-1 space-y-1">
                    {visibleItems.map((item) => {
                      const itemState = reminderStateOf(item, now);
                      const label =
                        item.customerName ||
                        item.customerPhone ||
                        "Unknown lead";
                      const dueTime = new Date(item.reminderAt).toLocaleTimeString(
                        "en-US",
                        { hour: "2-digit", minute: "2-digit" }
                      );

                      return (
                        <button
                          key={item._id}
                          type="button"
                          onClick={() => onEdit(item)}
                          onDoubleClick={() => onOpenReminder(item)}
                          title={`${label} — ${dueTime}\n${
                            item.reminderText || "No note added"
                          }`}
                          className={`block w-full truncate rounded border px-1.5 py-1 text-left text-[10px] font-medium leading-tight transition ${
                            CHIP_STYLES[itemState] || CHIP_STYLES.upcoming
                          }`}
                        >
                          <span className="font-semibold">{dueTime}</span>{" "}
                          <span>{label}</span>
                        </button>
                      );
                    })}

                    {extraCount > 0 ? (
                      <p className="px-1.5 text-[10px] font-medium text-slate-400">
                        +{extraCount} more
                      </p>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RemindersView({
  reminders,
  conversationOptions,
  serverNow,
}) {
  const router = useRouter();

  const [items, setItems] = useState(reminders);
  const [options, setOptions] = useState(conversationOptions);
  const [now, setNow] = useState(() => new Date(serverNow).getTime());
  const [filter, setFilter] = useState("all");
  const [view, setView] = useState("list");
  const [page, setPage] = useState(0);
  const [modal, setModal] = useState(null);
  const [notice, setNotice] = useState(null);
  const [savingIds, setSavingIds] = useState([]);
  const [bulkBusy, setBulkBusy] = useState(false);

  const modalOpenRef = useRef(false);
  const savingRef = useRef(0);
  const headerCheckRef = useRef(null);

  useEffect(() => {
    setItems(reminders);
  }, [reminders]);

  useEffect(() => {
    setOptions(conversationOptions);
  }, [conversationOptions]);

  useEffect(() => {
    modalOpenRef.current = Boolean(modal);
  }, [modal]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      if (modalOpenRef.current || savingRef.current > 0) return;
      router.refresh();
    };

    const timer = setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);

    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);

  useEffect(() => {
    setPage(0);
  }, [filter, view]);

  const enriched = useMemo(
    () =>
      items.map((item) => ({
        ...item,
        reminderState: reminderStateOf(item, now),
      })),
    [items, now]
  );

  const counts = useMemo(() => {
    const active = enriched.filter((item) => item.reminderState !== "completed");

    return {
      all: active.length,
      overdue: active.filter((item) => item.reminderState === "overdue").length,
      today: active.filter((item) => item.reminderState === "today").length,
      upcoming: active.filter((item) => item.reminderState === "upcoming").length,
      completed: enriched.length - active.length,
    };
  }, [enriched]);

  const scheduledToday = useMemo(
    () =>
      enriched.filter((item) => isSameLocalDay(item.reminderAt, now)).length,
    [enriched, now]
  );

  const pendingToday = useMemo(
    () =>
      enriched.filter(
        (item) =>
          item.reminderState !== "completed" &&
          isSameLocalDay(item.reminderAt, now)
      ).length,
    [enriched, now]
  );

  const completedToday = useMemo(
    () =>
      enriched.filter(
        (item) =>
          item.reminderState === "completed" &&
          isSameLocalDay(item.reminderCompletedAt, now)
      ).length,
    [enriched, now]
  );

  const stats = useMemo(
    () => [
      {
        key: "today",
        label: "Today's Follow-ups",
        value: `${scheduledToday} due today`,
        hint:
          scheduledToday === 0
            ? "Nothing scheduled for today"
            : pendingToday === 0
              ? "All done for today"
              : `${pendingToday} pending`,
        tone: "neutral",
      },
      {
        key: "overdue",
        label: "Overdue Reminders",
        value: `${counts.overdue} urgent`,
        hint: counts.overdue ? "Needs attention" : "All caught up",
        tone: counts.overdue ? "rose" : "emerald",
      },
      {
        key: "completed",
        label: "Completed Today",
        value: `${completedToday} tasks`,
        hint: completedToday ? "Well done" : "Nothing completed yet",
        hintClass: completedToday ? "text-emerald-600" : "text-slate-400",
        tone: "neutral",
      },
    ],
    [scheduledToday, pendingToday, completedToday, counts.overdue]
  );

  const filtered = useMemo(() => {
    const list = enriched.filter((item) => {
      if (filter === "all") return item.reminderState !== "completed";
      if (filter === "completed") return item.reminderState === "completed";
      return item.reminderState === filter;
    });

    return sortForFilter(list, filter);
  }, [enriched, filter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pageStart = safePage * PAGE_SIZE;
  const pageItems = filtered.slice(pageStart, pageStart + PAGE_SIZE);
  const rangeStart = filtered.length === 0 ? 0 : pageStart + 1;
  const rangeEnd = Math.min(filtered.length, pageStart + PAGE_SIZE);

  useEffect(() => {
    if (page > totalPages - 1) setPage(totalPages - 1);
  }, [page, totalPages]);

  const allPageCompleted =
    pageItems.length > 0 &&
    pageItems.every((item) => item.reminderState === "completed");
  const somePageCompleted = pageItems.some(
    (item) => item.reminderState === "completed"
  );

  useEffect(() => {
    if (headerCheckRef.current) {
      headerCheckRef.current.indeterminate =
        somePageCompleted && !allPageCompleted;
    }
  }, [somePageCompleted, allPageCompleted]);

  const availableOptions = useMemo(
    () => options.filter((option) => !option.reminderAt),
    [options]
  );

  function openCreate() {
    setModal({ mode: "create" });
  }

  function openEdit(reminder) {
    setModal({ mode: "edit", reminder });
  }

  function closeModal() {
    setModal(null);
  }

  function openReminderConversation(reminder) {
    router.push(`/inbox?c=${reminder._id}`);
  }

  async function handleToggleComplete(reminder) {
    if (bulkBusy || savingIds.includes(reminder._id)) return;

    const completedNow = !reminder.reminderCompletedAt;
    const previousCompletedAt = reminder.reminderCompletedAt || null;
    const nextCompletedAt = completedNow ? new Date().toISOString() : null;
    const displayName =
      reminder.customerName || reminder.customerPhone || "this lead";

    savingRef.current += 1;
    setSavingIds((current) => [...current, reminder._id]);
    setItems((current) =>
      current.map((item) =>
        item._id === reminder._id
          ? { ...item, reminderCompletedAt: nextCompletedAt }
          : item
      )
    );
    setOptions((current) =>
      current.map((option) =>
        option._id === reminder._id
          ? { ...option, reminderCompletedAt: nextCompletedAt }
          : option
      )
    );

    try {
      const res = await fetch(`/api/inbox/${reminder._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reminderCompletedAt: nextCompletedAt }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Unable to update reminder.");
      }

      setNotice({
        tone: "ok",
        text: completedNow
          ? `Reminder for ${displayName} marked as done.`
          : `Reminder for ${displayName} moved back to pending.`,
      });
      router.refresh();
    } catch (err) {
      setItems((current) =>
        current.map((item) =>
          item._id === reminder._id
            ? { ...item, reminderCompletedAt: previousCompletedAt }
            : item
        )
      );
      setOptions((current) =>
        current.map((option) =>
          option._id === reminder._id
            ? { ...option, reminderCompletedAt: previousCompletedAt }
            : option
        )
      );
      setNotice({
        tone: "error",
        text: err.message || "Unable to update reminder.",
      });
    } finally {
      savingRef.current = Math.max(0, savingRef.current - 1);
      setSavingIds((current) =>
        current.filter((id) => id !== reminder._id)
      );
    }
  }

  async function handleTogglePage(nextCompleted) {
    if (bulkBusy || savingIds.length > 0) return;

    const targets = pageItems.filter(
      (item) => (item.reminderState === "completed") !== nextCompleted
    );
    if (targets.length === 0) return;

    const ids = new Set(targets.map((item) => item._id));
    const previousById = new Map(
      targets.map((item) => [item._id, item.reminderCompletedAt || null])
    );
    const nextCompletedAt = nextCompleted ? new Date().toISOString() : null;

    savingRef.current += 1;
    setBulkBusy(true);
    setItems((current) =>
      current.map((item) =>
        ids.has(item._id)
          ? { ...item, reminderCompletedAt: nextCompletedAt }
          : item
      )
    );
    setOptions((current) =>
      current.map((option) =>
        ids.has(option._id)
          ? { ...option, reminderCompletedAt: nextCompletedAt }
          : option
      )
    );

    try {
      const responses = await Promise.all(
        targets.map((item) =>
          fetch(`/api/inbox/${item._id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ reminderCompletedAt: nextCompletedAt }),
          })
        )
      );
      const failed = responses.filter((res) => !res.ok);
      if (failed.length > 0) {
        throw new Error(
          nextCompleted
            ? "Some reminders could not be marked as done."
            : "Some reminders could not be reopened."
        );
      }

      setNotice({
        tone: "ok",
        text: nextCompleted
          ? `${targets.length} reminder${
              targets.length === 1 ? "" : "s"
            } marked as done.`
          : `${targets.length} reminder${
              targets.length === 1 ? "" : "s"
            } moved back to pending.`,
      });
      router.refresh();
    } catch (err) {
      setItems((current) =>
        current.map((item) =>
          previousById.has(item._id)
            ? {
                ...item,
                reminderCompletedAt: previousById.get(item._id),
              }
            : item
        )
      );
      setOptions((current) =>
        current.map((option) =>
          previousById.has(option._id)
            ? {
                ...option,
                reminderCompletedAt: previousById.get(option._id),
              }
            : option
        )
      );
      setNotice({
        tone: "error",
        text: err.message || "Unable to update reminders.",
      });
      router.refresh();
    } finally {
      savingRef.current = Math.max(0, savingRef.current - 1);
      setBulkBusy(false);
    }
  }

  async function handleDelete(reminder) {
    if (bulkBusy || savingIds.includes(reminder._id)) return;

    const displayName =
      reminder.customerName || reminder.customerPhone || "this lead";
    const confirmed = window.confirm(
      `Delete the reminder for ${displayName}? This cannot be undone.`
    );
    if (!confirmed) return;

    savingRef.current += 1;
    setSavingIds((current) => [...current, reminder._id]);
    setItems((current) =>
      current.filter((item) => item._id !== reminder._id)
    );
    setOptions((current) =>
      current.map((option) =>
        option._id === reminder._id
          ? {
              ...option,
              reminderAt: null,
              reminderText: "",
              reminderCompletedAt: null,
            }
          : option
      )
    );

    try {
      const res = await fetch(`/api/inbox/${reminder._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reminderAt: null,
          reminderText: "",
          reminderCompletedAt: null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Unable to delete reminder.");
      }

      setNotice({ tone: "ok", text: "Reminder deleted." });
      router.refresh();
    } catch (err) {
      setItems((current) =>
        current.some((item) => item._id === reminder._id)
          ? current
          : [...current, reminder]
      );
      setOptions((current) =>
        current.map((option) =>
          option._id === reminder._id
            ? {
                ...option,
                reminderAt: reminder.reminderAt,
                reminderText: reminder.reminderText,
                reminderCompletedAt: reminder.reminderCompletedAt || null,
              }
            : option
        )
      );
      setNotice({
        tone: "error",
        text: err.message || "Unable to delete reminder.",
      });
    } finally {
      savingRef.current = Math.max(0, savingRef.current - 1);
      setSavingIds((current) =>
        current.filter((id) => id !== reminder._id)
      );
    }
  }

  function handleSaved(saved) {
    const option = options.find((item) => item._id === saved.id);
    const wasCompleted = items.some(
      (item) => item._id === saved.id && item.reminderCompletedAt
    );

    setItems((current) => {
      const exists = current.some((item) => item._id === saved.id);
      if (exists) {
        return current.map((item) =>
          item._id === saved.id
            ? {
                ...item,
                reminderAt: saved.reminderAt,
                reminderText: saved.reminderText,
                reminderCompletedAt: null,
              }
            : item
        );
      }

      return [
        ...current,
        {
          _id: saved.id,
          customerName: option?.customerName || "",
          customerPhone: option?.customerPhone || "",
          service: option?.service || "",
          stage: option?.stage || "New Lead",
          status: option?.status || "open",
          assignedTo: option?.assignedTo || "",
          source: option?.source || "Manual",
          reminderAt: saved.reminderAt,
          reminderText: saved.reminderText,
          reminderCompletedAt: null,
          lastContactAt: option?.lastContactAt || null,
          unreadCount: option?.unreadCount || 0,
        },
      ];
    });

    setOptions((current) =>
      current.map((item) =>
        item._id === saved.id
          ? {
              ...item,
              reminderAt: saved.reminderAt,
              reminderText: saved.reminderText,
              reminderCompletedAt: null,
            }
          : item
      )
    );

    setModal(null);

    if (saved.mode === "create" || wasCompleted) {
      setFilter("all");
      setPage(0);
    }

    setNotice({
      tone: "ok",
      text:
        saved.mode === "edit"
          ? wasCompleted
            ? "Reminder reopened and updated."
            : "Reminder updated."
          : "Reminder added.",
    });
    router.refresh();
  }

  const emptyState = EMPTY_STATES[filter] || EMPTY_STATES.all;
  const showTable = filtered.length > 0 && view === "list";
  const showCalendar = filtered.length > 0 && view === "calendar";
  const isCalendarView = view === "calendar";

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-slate-100/70">
      <div className="mx-auto max-w-[1400px] px-4 py-4 sm:px-6 sm:py-5">
        <section className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="px-4 pt-5 sm:px-6 sm:pt-6">
            {/* Header */}
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-[26px] font-bold leading-tight tracking-tight text-slate-900">
                  Reminders
                </h1>
                <p className="mt-1 text-[13px] text-slate-500">
                  Follow-ups, appointment confirmations, and team tasks
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={openCreate}
                  disabled={availableOptions.length === 0}
                  title={
                    availableOptions.length === 0
                      ? "All conversations already have a reminder"
                      : "Add a new reminder"
                  }
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-[13px] font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-200 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Icon name="plus" className="h-4 w-4" />
                  Add Reminder
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setView((current) =>
                      current === "calendar" ? "list" : "calendar"
                    )
                  }
                  aria-pressed={isCalendarView}
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-[13px] font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                >
                  <Icon
                    name={isCalendarView ? "list" : "calendar"}
                    className="h-4 w-4 text-slate-500"
                  />
                  {isCalendarView ? "List View" : "Calendar View"}
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div
              role="tablist"
              aria-label="Reminder filters"
              className="mt-5 flex items-center gap-6 overflow-x-auto overflow-y-hidden border-b border-slate-200"
            >
              {REMINDER_FILTERS.map((tab) => {
                const active = filter === tab.key;
                const count = tab.key === "completed" ? null : counts[tab.key] || 0;

                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(tab.key)}
                    className={`relative shrink-0 whitespace-nowrap pb-2.5 text-[13px] transition ${
                      active
                        ? "font-semibold text-emerald-700"
                        : "font-medium text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {tab.label}
                    {count !== null ? (
                      <span
                        className={`ml-1 text-[11px] font-medium ${
                          active ? "text-emerald-600/80" : "text-slate-400"
                        }`}
                      >
                        ({count})
                      </span>
                    ) : null}
                    {active ? (
                      <span
                        className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-emerald-600"
                        aria-hidden="true"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>

            {/* Summary cards */}
            <div className="mt-4 grid gap-3 md:grid-cols-3">
              {stats.map((stat) => (
                <StatCard key={stat.key} stat={stat} />
              ))}
            </div>
          </div>

          <div className="px-4 pb-5 sm:px-6 sm:pb-6">
            {/* Empty state */}
            {filtered.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/40 px-6 py-14 text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Icon name={emptyState.icon} className="h-6 w-6" />
                </span>
                <h2 className="mt-3.5 text-[15px] font-semibold text-slate-900">
                  {filter === "all" && items.length > 0
                    ? "No active reminders"
                    : emptyState.title}
                </h2>
                <p className="mx-auto mt-1.5 max-w-md text-[12.5px] leading-relaxed text-slate-500">
                  {filter === "all" && items.length > 0
                    ? "All of your reminders are completed. Switch to the Completed tab to review them."
                    : emptyState.text}
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  {filter === "all" && items.length === 0 ? (
                    availableOptions.length > 0 ? (
                      <button
                        type="button"
                        onClick={openCreate}
                        className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-[13px] font-semibold text-white transition hover:bg-emerald-700"
                      >
                        <Icon name="plus" className="h-4 w-4" />
                        Add Reminder
                      </button>
                    ) : (
                      <Link
                        href="/inbox"
                        className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-[13px] font-semibold text-white transition hover:bg-emerald-700"
                      >
                        <Icon name="inbox" className="h-4 w-4" />
                        Go to Inbox
                      </Link>
                    )
                  ) : filter !== "all" ? (
                    <button
                      type="button"
                      onClick={() => setFilter("all")}
                      className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-4 text-[12.5px] font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      View all reminders
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setFilter("completed")}
                      className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-4 text-[12.5px] font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      View completed
                    </button>
                  )}
                </div>
              </div>
            ) : showCalendar ? (
              <ReminderCalendar
                items={filtered}
                now={now}
                onEdit={openEdit}
                onOpenReminder={openReminderConversation}
              />
            ) : showTable ? (
              <>
                <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[690px] border-collapse text-left">
                      <thead>
                        <tr className="bg-slate-50/60">
                          <th className="w-[34px] px-2 py-2.5">
                            <input
                              ref={headerCheckRef}
                              type="checkbox"
                              checked={allPageCompleted}
                              onChange={() =>
                                handleTogglePage(!allPageCompleted)
                              }
                              disabled={bulkBusy || savingIds.length > 0}
                              aria-label={
                                allPageCompleted
                                  ? "Reopen all reminders on this page"
                                  : "Mark all reminders on this page as done"
                              }
                              title={
                                allPageCompleted
                                  ? "Reopen all on this page"
                                  : "Mark all on this page as done"
                              }
                              className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-emerald-600 disabled:cursor-wait disabled:opacity-50"
                            />
                          </th>
                          <th className="whitespace-nowrap px-2 py-2.5 text-[11px] font-semibold text-slate-500">
                            Status
                          </th>
                          <th className="whitespace-nowrap px-2 py-2.5 text-[11px] font-semibold text-slate-500">
                            Lead/Patient
                          </th>
                          <th className="whitespace-nowrap px-2 py-2.5 text-[11px] font-semibold text-slate-500">
                            Task/Purpose
                          </th>
                          <th className="whitespace-nowrap px-2 py-2.5 text-[11px] font-semibold text-slate-500">
                            Due Time
                          </th>
                          <th className="whitespace-nowrap px-2 py-2.5 text-[11px] font-semibold text-slate-500">
                            Assigned to
                          </th>
                          <th className="whitespace-nowrap px-2 py-2.5 text-[11px] font-semibold text-slate-500">
                            Quick Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {pageItems.map((reminder) => (
                          <ReminderRow
                            key={reminder._id}
                            reminder={reminder}
                            now={now}
                            state={reminder.reminderState}
                            busy={
                              bulkBusy || savingIds.includes(reminder._id)
                            }
                            onToggle={handleToggleComplete}
                            onEdit={openEdit}
                            onDelete={handleDelete}
                          />
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 px-0.5">
                  <p className="text-[11.5px] text-slate-500">
                    Showing {rangeStart}-{rangeEnd} of {filtered.length}{" "}
                    reminders
                  </p>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setPage((current) => Math.max(0, current - 1))
                      }
                      disabled={safePage === 0}
                      className="inline-flex h-8 items-center gap-1 rounded-md border border-transparent px-2.5 text-[11.5px] font-semibold text-slate-600 transition hover:border-slate-200 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-transparent disabled:hover:bg-transparent"
                    >
                      <Icon name="chevronLeft" className="h-3.5 w-3.5" />
                      Previous
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPage((current) =>
                          Math.min(totalPages - 1, current + 1)
                        )
                      }
                      disabled={safePage >= totalPages - 1}
                      className="inline-flex h-8 items-center gap-1 rounded-md border border-transparent px-2.5 text-[11.5px] font-semibold text-slate-600 transition hover:border-slate-200 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-transparent disabled:hover:bg-transparent"
                    >
                      Next
                      <Icon name="chevronRight" className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </section>
      </div>

      <ReminderModal
        open={Boolean(modal)}
        mode={modal?.mode || "create"}
        reminder={modal?.reminder || null}
        options={availableOptions}
        onClose={closeModal}
        onSaved={handleSaved}
      />

      {notice ? (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-[70] flex max-w-sm items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${
            notice.tone === "error"
              ? "border-rose-200 bg-rose-50 text-rose-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-700"
          }`}
        >
          <Icon
            name={notice.tone === "error" ? "close" : "check"}
            className="h-4 w-4 shrink-0"
          />
          {notice.text}
        </div>
      ) : null}
    </div>
  );
}
