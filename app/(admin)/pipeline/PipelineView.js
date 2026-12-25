"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { INBOX_STAGES, initialsOf } from "@/app/lib/inbox";
import {
  PIPELINE_STAGE_META,
  isClosedStage,
  stageLabel,
} from "@/app/lib/pipeline";
import { avatarStyle, waNumber } from "@/app/lib/leads";
import {
  formatDueRelative,
  formatDueWhen,
  reminderGroup,
} from "@/app/lib/reminders";
import AddLeadModal from "../leads/AddLeadModal";

const ICON_PATHS = {
  users:
    "M16 19v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 9a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 19v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
  funnel: "M22 3H2l8 9.46V19l4 2v-8.54L22 3z",
  board: "M4 5h4v14H4zM10 5h4v14h-4zM16 5h4v14h-4z",
  list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35",
  plus: "M12 5v14M5 12h14",
  inbox: "M3 13l3-8h12l3 8v6H3zM3 13h5l1 2h6l1-2h5",
  phone:
    "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.81.33 1.6.62 2.35a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.73-1.18a2 2 0 0 1 2.11-.45c.75.29 1.54.5 2.35.62A2 2 0 0 1 22 16.92z",
  ellipsis:
    "M12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM19 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM5 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z",
  check: "M20 6L9 17l-5-5",
  close: "M18 6L6 18M6 6l12 12",
  chevronDown: "M6 9l6 6 6-6",
  clock: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2",
  user: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8",
};

const SOURCE_STYLES = {
  WhatsApp: "bg-teal-50 text-teal-700 ring-teal-100",
  Instagram: "bg-pink-50 text-pink-700 ring-pink-100",
  Facebook: "bg-blue-50 text-blue-700 ring-blue-100",
  Website: "bg-indigo-50 text-indigo-700 ring-indigo-100",
  "Walk-in": "bg-amber-50 text-amber-700 ring-amber-100",
  Referral: "bg-violet-50 text-violet-700 ring-violet-100",
  Manual: "bg-slate-100 text-slate-600 ring-slate-200",
  Other: "bg-slate-100 text-slate-600 ring-slate-200",
};

const REMINDER_CHIP_STYLES = {
  overdue: "bg-rose-50 text-rose-700 ring-rose-100",
  today: "bg-amber-50 text-amber-700 ring-amber-100",
  tomorrow: "bg-teal-50 text-teal-700 ring-teal-100",
  upcoming: "bg-teal-50 text-teal-700 ring-teal-100",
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

function StageMenu({ lead, onMove, disabled }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const buttonRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return;

    function handleOutside(event) {
      if (menuRef.current?.contains(event.target)) return;
      if (buttonRef.current?.contains(event.target)) return;
      setOpen(false);
    }

    function handleKey(event) {
      if (event.key === "Escape") setOpen(false);
    }

    function closeOnViewportChange() {
      setOpen(false);
    }

    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    window.addEventListener("scroll", closeOnViewportChange, true);
    window.addEventListener("resize", closeOnViewportChange);

    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
      window.removeEventListener("scroll", closeOnViewportChange, true);
      window.removeEventListener("resize", closeOnViewportChange);
    };
  }, [open]);

  function toggleMenu() {
    if (!open && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const width = 200;
      const height = INBOX_STAGES.length * 36 + 44;
      const spaceBelow = window.innerHeight - rect.bottom;
      const top =
        spaceBelow >= height + 8
          ? rect.bottom + 6
          : Math.max(8, rect.top - height - 6);
      const left = Math.max(
        8,
        Math.min(rect.right - width, window.innerWidth - width - 8)
      );

      setPos({ top, left });
    }
    setOpen((value) => !value);
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={toggleMenu}
        disabled={disabled}
        aria-label={`Change stage for ${lead.customerName || lead.customerPhone}`}
        aria-haspopup="menu"
        aria-expanded={open}
        title="Move to another stage"
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-600 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Icon name="ellipsis" className="h-3.5 w-3.5" />
      </button>

      {open
        ? createPortal(
            <div
              ref={menuRef}
              role="menu"
              style={{
                top: pos.top,
                left: pos.left,
                maxHeight: "calc(100vh - 16px)",
              }}
              className="fixed z-[60] w-[200px] overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl"
            >
              <p className="px-3 pb-1 pt-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Move to stage
              </p>
              {INBOX_STAGES.map((stage) => {
                const active = lead.stage === stage;
                return (
                  <button
                    key={stage}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setOpen(false);
                      if (!active) onMove(lead._id, stage);
                    }}
                    className={`flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] font-medium transition ${
                      active
                        ? "bg-slate-50 text-slate-400"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        PIPELINE_STAGE_META[stage]?.dot || "bg-slate-400"
                      }`}
                    />
                    <span className="flex-1">{stageLabel(stage)}</span>
                    {active ? (
                      <Icon name="check" className="h-3.5 w-3.5" />
                    ) : null}
                  </button>
                );
              })}
            </div>,
            document.body
          )
        : null}
    </>
  );
}

function LeadCard({
  lead,
  now,
  dragging,
  busy,
  onDragStart,
  onDragEnd,
  onMove,
}) {
  const displayName = lead.customerName || lead.customerPhone || "Unknown lead";
  const sourceStyle = SOURCE_STYLES[lead.source] || SOURCE_STYLES.Other;

  const reminder =
    lead.reminderAt && !lead.reminderCompletedAt && !isClosedStage(lead.stage)
      ? (() => {
          const group = reminderGroup(lead.reminderAt, now);
          return {
            group,
            label:
              group === "overdue"
                ? formatDueRelative(lead.reminderAt, now)
                : formatDueWhen(lead.reminderAt, now),
            title: `${lead.reminderText || "Reminder"} — ${formatDueWhen(
              lead.reminderAt,
              now
            )} (${formatDueRelative(lead.reminderAt, now)})`,
          };
        })()
      : null;

  return (
    <article
      draggable={!busy}
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", lead._id);
        onDragStart(lead._id);
      }}
      onDragEnd={onDragEnd}
      className={`group overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-slate-300 hover:shadow-md ${
        dragging ? "opacity-50 ring-2 ring-emerald-200" : ""
      } ${busy ? "cursor-wait opacity-70" : "cursor-grab active:cursor-grabbing"}`}
    >
      <div className="p-3 pb-2.5">
        <Link
          href={`/inbox?c=${lead._id}`}
          className="block truncate text-[13px] font-bold leading-snug text-slate-900 transition hover:text-emerald-700"
        >
          {displayName}
        </Link>

        <p className="mt-0.5 truncate text-[11px] leading-snug text-slate-500">
          {lead.service ? lead.service : "General inquiry"}
        </p>

        {lead.customerPhone ? (
          <a
            href={`tel:+${waNumber(lead.customerPhone)}`}
            title="Call lead"
            className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-slate-700 transition hover:text-emerald-700"
          >
            <Icon
              name="phone"
              className="h-3 w-3 shrink-0 text-slate-400"
            />
            <span className="truncate">{lead.customerPhone}</span>
          </a>
        ) : (
          <p className="mt-1.5 text-[11px] text-slate-400">No phone number</p>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-1">
          <span
            className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-semibold ring-1 ${sourceStyle}`}
          >
            {lead.source || "Manual"}
          </span>

          {reminder ? (
            <span
              title={reminder.title}
              className={`inline-flex max-w-full items-center gap-1 overflow-hidden rounded-md px-2 py-0.5 text-[10px] font-semibold ring-1 ${
                REMINDER_CHIP_STYLES[reminder.group] ||
                REMINDER_CHIP_STYLES.upcoming
              }`}
            >
              <Icon name="clock" className="h-2.5 w-2.5 shrink-0" />
              <span className="truncate">{reminder.label}</span>
            </span>
          ) : null}

          {lead.unreadCount > 0 ? (
            <span
              title={`${lead.unreadCount} unread messages`}
              className="rounded-md bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white"
            >
              {lead.unreadCount}
            </span>
          ) : null}
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-3 py-2">
        <div className="flex min-w-0 items-center gap-1.5">
          {lead.assignedTo ? (
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[9px] font-bold ${avatarStyle(
                lead.assignedTo
              )}`}
            >
              {initialsOf(lead.assignedTo)}
            </span>
          ) : (
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-dashed border-slate-300 bg-white text-slate-400">
              <Icon name="user" className="h-3 w-3" />
            </span>
          )}
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[10.5px] font-semibold text-slate-700">
              {lead.assignedTo || "Unassigned"}
            </p>
            <p
              className="truncate text-[9.5px] text-slate-400"
              title={lead.lastContactTitle}
            >
              {lead.lastContactLabel}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <StageMenu lead={lead} onMove={onMove} disabled={busy} />
          {lead.customerPhone ? (
            <a
              href={`https://wa.me/${waNumber(lead.customerPhone)}`}
              target="_blank"
              rel="noopener noreferrer"
              title="Open WhatsApp"
              aria-label={`Open WhatsApp chat with ${displayName}`}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-emerald-600 transition hover:bg-emerald-50 hover:text-emerald-700"
            >
              <WhatsAppIcon className="h-3.5 w-3.5" />
            </a>
          ) : (
            <Link
              href={`/inbox?c=${lead._id}`}
              title="Open conversation"
              aria-label={`Open conversation with ${displayName}`}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            >
              <Icon name="inbox" className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

function FilterSelect({ icon, label, value, onChange, children }) {
  return (
    <div className="relative inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white pl-3 pr-8 shadow-sm">
      <Icon name={icon} className="h-3.5 w-3.5 shrink-0 text-slate-400" />
      <select
        aria-label={label}
        value={value}
        onChange={onChange}
        className="max-w-[150px] appearance-none bg-transparent pr-1 text-[12px] font-medium text-slate-700 outline-none"
      >
        {children}
      </select>
      <Icon
        name="chevronDown"
        className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
      />
    </div>
  );
}

export default function PipelineView({
  leads,
  team,
  sources = [],
  ownerName,
  isAdmin = true,
  serverNow,
}) {
  const router = useRouter();

  const [items, setItems] = useState(leads);
  const [now, setNow] = useState(() => new Date(serverNow).getTime());
  const [query, setQuery] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [view, setView] = useState("board");
  const [addOpen, setAddOpen] = useState(false);
  const [notice, setNotice] = useState(null);
  const [dragId, setDragId] = useState("");
  const [overStage, setOverStage] = useState("");
  const [savingId, setSavingId] = useState("");

  const draggingRef = useRef(false);
  const savingRef = useRef(0);

  useEffect(() => {
    setItems(leads);
  }, [leads]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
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
      if (draggingRef.current || savingRef.current > 0) return;
      router.refresh();
    };

    const timer = setInterval(refresh, 20000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);

    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);

  const filteredLeads = useMemo(() => {
    const q = query.trim().toLowerCase();

    return items.filter((lead) => {
      if (q) {
        const haystack = `${lead.customerName} ${lead.customerPhone} ${lead.service} ${lead.source}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      if (assigneeFilter === "unassigned") {
        if (lead.assignedTo) return false;
      } else if (
        assigneeFilter !== "all" &&
        lead.assignedTo !== assigneeFilter
      ) {
        return false;
      }

      if (sourceFilter !== "all" && lead.source !== sourceFilter) {
        return false;
      }

      return true;
    });
  }, [items, query, assigneeFilter, sourceFilter]);

  const columns = useMemo(() => {
    const grouped = Object.fromEntries(
      INBOX_STAGES.map((stage) => [stage, []])
    );

    for (const lead of filteredLeads) {
      if (grouped[lead.stage]) grouped[lead.stage].push(lead);
    }

    return grouped;
  }, [filteredLeads]);

  const hasFilters =
    query.trim() !== "" || assigneeFilter !== "all" || sourceFilter !== "all";

  function clearFilters() {
    setQuery("");
    setAssigneeFilter("all");
    setSourceFilter("all");
  }

  function handleAdded() {
    setAddOpen(false);
    clearFilters();
    setNotice({ tone: "ok", text: "Lead added to the pipeline." });
  }

  function handleDragStart(leadId) {
    draggingRef.current = true;
    setDragId(leadId);
  }

  function handleDragEnd() {
    draggingRef.current = false;
    setDragId("");
    setOverStage("");
  }

  async function moveLead(leadId, stage) {
    const lead = items.find((item) => item._id === leadId);
    if (!lead || lead.stage === stage || savingRef.current > 0) return;

    const previousStage = lead.stage;
    savingRef.current += 1;
    setSavingId(leadId);
    setItems((current) =>
      current.map((item) =>
        item._id === leadId ? { ...item, stage } : item
      )
    );

    try {
      const res = await fetch(`/api/inbox/${leadId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Unable to move lead.");

      setNotice({
        tone: "ok",
        text: `${lead.customerName || "Lead"} moved to ${stageLabel(stage)}.`,
      });
      router.refresh();
    } catch (err) {
      setItems((current) =>
        current.map((item) =>
          item._id === leadId ? { ...item, stage: previousStage } : item
        )
      );
      setNotice({
        tone: "error",
        text: err.message || "Unable to move lead.",
      });
    } finally {
      savingRef.current = Math.max(0, savingRef.current - 1);
      setSavingId("");
    }
  }

  function handleDrop(event, stage) {
    event.preventDefault();
    const leadId = event.dataTransfer.getData("text/plain") || dragId;
    handleDragEnd();
    if (leadId) moveLead(leadId, stage);
  }

  const boardEmpty = items.length === 0;
  const filteredEmpty = !boardEmpty && filteredLeads.length === 0;

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-slate-50/50">
      <div className="mx-auto max-w-[1600px] px-5 py-6 sm:px-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-[26px] font-bold leading-tight tracking-tight text-slate-900">
              Lead Pipeline
            </h1>
            <p className="mt-1 text-[13px] text-slate-500">
              Track leads through your sales and booking stages
            </p>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-[13px] font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            >
              <Icon name="plus" className="h-4 w-4" />
              Add Lead
            </button>

            <div className="relative min-w-0 flex-1 sm:w-[260px] sm:flex-none">
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search lead..."
                aria-label="Search pipeline leads"
                className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-3 pr-9 text-[13px] text-slate-700 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
              />
              <Icon
                name="search"
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              />
            </div>
          </div>
        </div>

        {/* Toolbar */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {isAdmin ? (
              <FilterSelect
                icon="users"
                label="Filter pipeline by staff"
                value={assigneeFilter}
                onChange={(event) => setAssigneeFilter(event.target.value)}
              >
                <option value="all">All Staff</option>
                <option value="unassigned">Unassigned</option>
                {team.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </FilterSelect>
            ) : (
              <span className="inline-flex h-9 items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-[12px] font-semibold text-emerald-700">
                <Icon name="users" className="h-3.5 w-3.5" />
                {ownerName || "My"} Leads
              </span>
            )}

            <FilterSelect
              icon="funnel"
              label="Filter pipeline by source"
              value={sourceFilter}
              onChange={(event) => setSourceFilter(event.target.value)}
            >
              <option value="all">All Sources</option>
              {sources.map((source) => (
                <option key={source} value={source}>
                  {source}
                </option>
              ))}
            </FilterSelect>
          </div>

          <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5 shadow-sm">
            <button
              type="button"
              onClick={() => setView("board")}
              aria-pressed={view === "board"}
              className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[12px] font-semibold transition ${
                view === "board"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Icon name="board" className="h-3.5 w-3.5" />
              Board View
            </button>
            <button
              type="button"
              onClick={() => setView("list")}
              aria-pressed={view === "list"}
              className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[12px] font-semibold transition ${
                view === "list"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Icon name="list" className="h-3.5 w-3.5" />
              List View
            </button>
          </div>
        </div>

        {/* Content */}
        {boardEmpty ? (
          <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <Icon name="funnel" className="h-7 w-7" />
            </span>
            <h2 className="mt-4 text-base font-semibold text-slate-900">
              No leads yet
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-slate-500">
              Add your first lead to start tracking customer inquiries on the
              pipeline. New WhatsApp conversations will appear here
              automatically.
            </p>
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              <Icon name="plus" className="h-4 w-4" />
              Add your first lead
            </button>
          </div>
        ) : filteredEmpty ? (
          <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
              <Icon name="search" className="h-5 w-5" />
            </span>
            <h2 className="mt-3 text-sm font-semibold text-slate-900">
              No leads match your filters
            </h2>
            <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
              Try a different search, or clear the filters to see the full
              pipeline.
            </p>
            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 rounded-lg border border-slate-200 px-4 py-2 text-[13px] font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Clear filters
              </button>
            ) : null}
          </div>
        ) : view === "board" ? (
          <div className="-mx-5 mt-4 overflow-x-auto px-5 pb-4 sm:-mx-6 sm:px-6">
            <div className="flex min-h-[560px] items-stretch gap-3">
              {INBOX_STAGES.map((stage) => {
                const meta = PIPELINE_STAGE_META[stage] || {
                  label: stage,
                  dot: "bg-slate-400",
                  header: "bg-slate-100",
                  accent: "border-slate-300",
                  pill: "bg-slate-400",
                  hint: "",
                };
                const stageLeads = columns[stage] || [];
                const isOver = overStage === stage;

                return (
                  <section
                    key={stage}
                    onDragOver={(event) => {
                      if (!dragId) return;
                      event.preventDefault();
                      event.dataTransfer.dropEffect = "move";
                      if (overStage !== stage) setOverStage(stage);
                    }}
                    onDragLeave={(event) => {
                      if (event.currentTarget.contains(event.relatedTarget)) {
                        return;
                      }
                      setOverStage((current) =>
                        current === stage ? "" : current
                      );
                    }}
                    onDrop={(event) => handleDrop(event, stage)}
                    className={`flex min-w-[152px] flex-1 flex-col overflow-hidden rounded-xl border bg-slate-50/60 shadow-sm transition ${
                      isOver
                        ? "border-emerald-400 ring-2 ring-emerald-100"
                        : "border-slate-200/80"
                    }`}
                  >
                    <header
                      title={meta.hint}
                      className={`flex shrink-0 items-center justify-between gap-1.5 border-b-2 px-3 py-2.5 ${meta.header} ${meta.accent}`}
                    >
                      <h2 className="truncate text-[12px] font-bold text-slate-800">
                        {meta.label}
                      </h2>
                      <span
                        className={`inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[10px] font-bold text-white ${meta.pill}`}
                      >
                        {stageLeads.length}
                      </span>
                    </header>

                    <div className="flex flex-1 flex-col gap-2.5 p-2.5">
                      {stageLeads.length === 0 ? (
                        <div
                          className={`flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed px-2 py-8 text-center text-[10px] leading-relaxed ${
                            isOver
                              ? "border-emerald-300 bg-emerald-50/60 text-emerald-700"
                              : "border-slate-200 text-slate-400"
                          }`}
                        >
                          {dragId ? `Drop here to move to ${meta.label}` : "No leads"}
                        </div>
                      ) : (
                        stageLeads.map((lead) => (
                          <LeadCard
                            key={lead._id}
                            lead={lead}
                            now={now}
                            dragging={dragId === lead._id}
                            busy={savingId === lead._id}
                            onDragStart={handleDragStart}
                            onDragEnd={handleDragEnd}
                            onMove={moveLead}
                          />
                        ))
                      )}
                    </div>
                  </section>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] border-collapse text-left">
                <thead>
                  <tr className="bg-slate-50/80">
                    <th className="w-[24%] px-4 py-3 text-[11px] font-semibold text-slate-500">
                      Lead
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold text-slate-500">
                      Phone
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold text-slate-500">
                      Stage
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold text-slate-500">
                      Source
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold text-slate-500">
                      Assigned To
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold text-slate-500">
                      Last Contact
                    </th>
                    <th className="px-4 py-3 text-right text-[11px] font-semibold text-slate-500">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLeads.map((lead) => {
                    const displayName =
                      lead.customerName || lead.customerPhone || "Unknown lead";
                    const sourceStyle =
                      SOURCE_STYLES[lead.source] || SOURCE_STYLES.Other;

                    return (
                      <tr
                        key={lead._id}
                        className="border-t border-slate-100 transition hover:bg-slate-50/60"
                      >
                        <td className="px-4 py-3">
                          <Link
                            href={`/inbox?c=${lead._id}`}
                            className="block truncate text-[13px] font-semibold text-slate-900 transition hover:text-emerald-700"
                          >
                            {displayName}
                          </Link>
                          <p className="mt-0.5 truncate text-[11px] text-slate-500">
                            {lead.service || "General inquiry"}
                          </p>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-[12px] text-slate-600">
                          {lead.customerPhone || "—"}
                        </td>

                        <td className="px-4 py-3">
                          <select
                            value={lead.stage}
                            onChange={(event) =>
                              moveLead(lead._id, event.target.value)
                            }
                            disabled={savingId === lead._id}
                            aria-label={`Stage for ${displayName}`}
                            className="h-8 max-w-[150px] rounded-lg border border-slate-200 bg-white px-2 text-[12px] font-medium text-slate-700 outline-none transition focus:border-emerald-400 disabled:opacity-60"
                          >
                            {INBOX_STAGES.map((stage) => (
                              <option key={stage} value={stage}>
                                {stageLabel(stage)}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-md px-2 py-0.5 text-[10px] font-semibold ring-1 ${sourceStyle}`}
                          >
                            {lead.source || "Manual"}
                          </span>
                        </td>

                        <td className="px-4 py-3">
                          {lead.assignedTo ? (
                            <div className="flex items-center gap-2">
                              <span
                                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[9px] font-bold ${avatarStyle(
                                  lead.assignedTo
                                )}`}
                              >
                                {initialsOf(lead.assignedTo)}
                              </span>
                              <span className="truncate text-[12px] font-medium text-slate-700">
                                {lead.assignedTo}
                              </span>
                            </div>
                          ) : (
                            <span className="text-[12px] text-slate-400">
                              Unassigned
                            </span>
                          )}
                        </td>

                        <td
                          className="whitespace-nowrap px-4 py-3 text-[12px] text-slate-500"
                          title={lead.lastContactTitle}
                        >
                          {lead.lastContactLabel}
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <Link
                              href={`/inbox?c=${lead._id}`}
                              title="Open conversation"
                              aria-label={`Open conversation with ${displayName}`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-700"
                            >
                              <Icon name="inbox" className="h-4 w-4" />
                            </Link>

                            {lead.customerPhone ? (
                              <>
                                <a
                                  href={`https://wa.me/${waNumber(
                                    lead.customerPhone
                                  )}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Open WhatsApp"
                                  aria-label={`Open WhatsApp chat with ${displayName}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-white transition hover:bg-emerald-600"
                                >
                                  <WhatsAppIcon className="h-4 w-4" />
                                </a>
                                <a
                                  href={`tel:+${waNumber(lead.customerPhone)}`}
                                  title="Call lead"
                                  aria-label={`Call ${displayName}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-700"
                                >
                                  <Icon name="phone" className="h-4 w-4" />
                                </a>
                              </>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <AddLeadModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onAdded={handleAdded}
        team={team}
        lockedAssignee={isAdmin ? "" : ownerName}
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
