"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { initialsOf, stageStyle } from "@/app/lib/inbox";
import {
  LEAD_STAGE_TABS,
  avatarStyle,
  csvEscape,
  waNumber,
} from "@/app/lib/leads";
import AddLeadModal from "./AddLeadModal";

const PAGE_SIZE = 6;

const ICON_PATHS = {
  users:
    "M16 19v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 9a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 19v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
  userPlus:
    "M15 19v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M8.5 9a4 4 0 1 0 0-8 4 4 0 0 0 0 8M19 8v6M22 11h-6",
  userCheck:
    "M15 19v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M8.5 9a4 4 0 1 0 0-8 4 4 0 0 0 0 8M16 11l2 2 4-4",
  calendar:
    "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35",
  funnel: "M22 3H2l8 9.46V19l4 2v-8.54L22 3z",
  chevronDown: "M6 9l6 6 6-6",
  chevronLeft: "M15 18l-6-6 6-6",
  chevronRight: "M9 18l6-6-6-6",
  plus: "M12 5v14M5 12h14",
  download:
    "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3",
  phone:
    "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.81.33 1.6.62 2.35a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.73-1.18a2 2 0 0 1 2.11-.45c.75.29 1.54.5 2.35.62A2 2 0 0 1 22 16.92z",
  ellipsis:
    "M12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM19 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM5 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z",
  close: "M18 6L6 18M6 6l12 12",
  check: "M20 6L9 17l-5-5",
  inbox: "M3 13l3-8h12l3 8v6H3zM3 13h5l1 2h6l1-2h5",
  copy: "M9 9h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V11a2 2 0 0 1 2-2zM5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1",
  user: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8",
};

const STAT_TONES = {
  violet: { bg: "bg-violet-50", text: "text-violet-500" },
  amber: { bg: "bg-amber-50", text: "text-amber-500" },
  sky: { bg: "bg-sky-50", text: "text-sky-500" },
  emerald: { bg: "bg-emerald-50", text: "text-emerald-600" },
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

function StatCard({ stat }) {
  const tone = STAT_TONES[stat.tone] || STAT_TONES.emerald;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-slate-500">{stat.label}</p>
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${tone.bg} ${tone.text}`}
        >
          <Icon name={stat.icon} className="h-5 w-5" />
        </span>
      </div>
      <p className="mt-1 text-[26px] font-bold leading-tight text-slate-900">
        {stat.value}
      </p>
      <p className="mt-1 text-[11px] font-semibold text-emerald-600">
        {stat.delta}
      </p>
    </div>
  );
}

function LeadMenu({ lead, ownerName, onUpdate, onNotice, canAssign = true }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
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

    function closeOnViewportChange() {
      setOpen(false);
    }

    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("scroll", closeOnViewportChange, true);
    window.addEventListener("resize", closeOnViewportChange);

    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("scroll", closeOnViewportChange, true);
      window.removeEventListener("resize", closeOnViewportChange);
    };
  }, [open]);

  function toggleMenu() {
    if (!open && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const width = 192;
      const height = 236;
      const top =
        rect.bottom + height > window.innerHeight
          ? Math.max(8, rect.top - height - 6)
          : rect.bottom + 6;
      const left = Math.max(
        8,
        Math.min(rect.right - width, window.innerWidth - width - 8)
      );

      setPos({ top, left });
    }
    setOpen((value) => !value);
  }

  async function run(payload, message) {
    setBusy(true);
    try {
      await onUpdate(lead._id, payload);
      onNotice({ tone: "ok", text: message });
      setOpen(false);
    } catch (err) {
      onNotice({
        tone: "error",
        text: err.message || "Unable to update lead.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function copyPhone() {
    try {
      await navigator.clipboard.writeText(lead.customerPhone);
      onNotice({ tone: "ok", text: "Phone number copied." });
      setOpen(false);
    } catch {
      onNotice({ tone: "error", text: "Unable to copy phone number." });
    }
  }

  const itemClass =
    "flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] font-medium transition disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={toggleMenu}
        aria-label="More actions"
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-700"
      >
        <Icon name="ellipsis" className="h-4 w-4" />
      </button>

      {open
        ? createPortal(
            <div
              ref={menuRef}
              role="menu"
              style={{ top: pos.top, left: pos.left }}
              className="fixed z-[60] w-48 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl"
            >
              <Link
                href={`/inbox?c=${lead._id}`}
                className={`${itemClass} text-slate-700 hover:bg-slate-50`}
              >
                <Icon name="inbox" className="h-4 w-4 text-slate-400" />
                View in inbox
              </Link>

              <button
                type="button"
                onClick={copyPhone}
                className={`${itemClass} text-slate-700 hover:bg-slate-50`}
              >
                <Icon name="copy" className="h-4 w-4 text-slate-400" />
                Copy phone
              </button>

              <div className="my-1 border-t border-slate-100" />

              <button
                type="button"
                disabled={busy}
                onClick={() => run({ stage: "Won" }, "Lead marked as Won.")}
                className={`${itemClass} text-emerald-700 hover:bg-emerald-50`}
              >
                <Icon name="check" className="h-4 w-4" />
                Mark as Won
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => run({ stage: "Lost" }, "Lead marked as Lost.")}
                className={`${itemClass} text-rose-600 hover:bg-rose-50`}
              >
                <Icon name="close" className="h-4 w-4" />
                Mark as Lost
              </button>

              {canAssign && ownerName && lead.assignedTo !== ownerName ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    run({ assignedTo: ownerName }, `Assigned to ${ownerName}.`)
                  }
                  className={`${itemClass} text-slate-700 hover:bg-slate-50`}
                >
                  <Icon name="user" className="h-4 w-4 text-slate-400" />
                  Assign to me
                </button>
              ) : null}

              {canAssign && lead.assignedTo ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => run({ assignedTo: "" }, "Lead unassigned.")}
                  className={`${itemClass} text-slate-700 hover:bg-slate-50`}
                >
                  <Icon name="user" className="h-4 w-4 text-slate-400" />
                  Unassign
                </button>
              ) : null}
            </div>,
            document.body
          )
        : null}
    </>
  );
}

export default function LeadsView({
  leads,
  stats,
  team,
  sources,
  ownerName,
  isAdmin = true,
}) {
  const router = useRouter();

  const [query, setQuery] = useState("");
  const [teamFilter, setTeamFilter] = useState("All Staff");
  const [sourceFilter, setSourceFilter] = useState("All");
  const [stage, setStage] = useState("All");
  const [page, setPage] = useState(1);
  const [addOpen, setAddOpen] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    setPage(1);
  }, [query, teamFilter, sourceFilter, stage]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  const scoped = useMemo(() => {
    const q = query.trim().toLowerCase();

    return leads.filter((lead) => {
      if (q) {
        const haystack = `${lead.customerName} ${lead.customerPhone} ${lead.service}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      if (teamFilter === "Unassigned") {
        if (lead.assignedTo) return false;
      } else if (teamFilter !== "All Staff" && lead.assignedTo !== teamFilter) {
        return false;
      }

      if (sourceFilter !== "All" && lead.source !== sourceFilter) {
        return false;
      }

      return true;
    });
  }, [leads, query, teamFilter, sourceFilter]);

  const stageCounts = useMemo(() => {
    const counts = { All: scoped.length };

    for (const tab of LEAD_STAGE_TABS) {
      if (tab.key === "All") continue;
      counts[tab.key] = scoped.filter((lead) => lead.stage === tab.key).length;
    }

    return counts;
  }, [scoped]);

  const filtered = useMemo(
    () =>
      stage === "All"
        ? scoped
        : scoped.filter((lead) => lead.stage === stage),
    [scoped, stage]
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(pageStart, pageStart + PAGE_SIZE);
  const rangeStart = filtered.length === 0 ? 0 : pageStart + 1;
  const rangeEnd = Math.min(pageStart + PAGE_SIZE, filtered.length);

  const hasFilters =
    query.trim() !== "" ||
    teamFilter !== "All Staff" ||
    sourceFilter !== "All" ||
    stage !== "All";

  function clearFilters() {
    setQuery("");
    setTeamFilter("All Staff");
    setSourceFilter("All");
    setStage("All");
    setPage(1);
  }

  function handleAdded() {
    setAddOpen(false);
    clearFilters();
    setNotice({ tone: "ok", text: "Lead added successfully." });
  }

  async function updateLead(leadId, payload) {
    const res = await fetch(`/api/inbox/${leadId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) throw new Error(data.error || "Unable to update lead.");

    router.refresh();
  }

  function handleExport() {
    if (filtered.length === 0) return;

    const header = [
      "Name",
      "Phone",
      "Inquiry / Service",
      "Stage",
      "Assigned To",
      "Source",
      "Last Contact",
    ];

    const rows = filtered.map((lead) => [
      lead.customerName,
      lead.customerPhone,
      lead.service,
      lead.stage,
      lead.assignedTo || "Unassigned",
      lead.source,
      lead.lastContactLabel,
    ]);

    const csv = [header, ...rows]
      .map((row) => row.map(csvEscape).join(","))
      .join("\r\n");

    const blob = new Blob([`\uFEFF${csv}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = `leads-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice({ tone: "ok", text: "CSV exported." });
  }

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-white">
      <div className="mx-auto max-w-[1200px] px-5 py-7 sm:px-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-[28px] font-bold leading-tight tracking-tight text-slate-900">
              {isAdmin ? "Leads" : "Assigned Leads"}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {isAdmin
                ? "Manage and track all customer inquiries"
                : "Your assigned leads and customer inquiries"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            >
              <Icon name="plus" className="h-4 w-4" />
              Add Lead
            </button>
            <button
              type="button"
              onClick={handleExport}
              disabled={filtered.length === 0}
              title="Export the current filtered list as CSV"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Icon name="download" className="h-4 w-4" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <StatCard key={stat.label} stat={stat} />
          ))}
        </div>

        {/* Search + filters */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <div className="relative w-full max-w-[420px] sm:flex-1">
            <Icon
              name="search"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search lead by name, number, service..."
              aria-label="Search leads"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
            {isAdmin ? (
              <div className="flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white pl-3 pr-1.5">
                <Icon name="funnel" className="h-4 w-4 text-slate-400" />
                <span className="text-[12px] text-slate-500">
                  Filter by Team
                </span>
                <div className="relative">
                  <select
                    aria-label="Filter by team"
                    value={teamFilter}
                    onChange={(event) => setTeamFilter(event.target.value)}
                    className="h-9 max-w-[120px] appearance-none bg-transparent pl-1 pr-6 text-[13px] font-medium text-slate-700 outline-none"
                  >
                    <option value="All Staff">All Staff</option>
                    <option value="Unassigned">Unassigned</option>
                    {team.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                  <Icon
                    name="chevronDown"
                    className="pointer-events-none absolute right-0 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                  />
                </div>
              </div>
            ) : (
              <div className="flex h-10 items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-[12px] font-semibold text-emerald-700">
                <Icon name="user" className="h-4 w-4" />
                My Leads
              </div>
            )}

            <div className="flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white pl-3 pr-1.5">
              <span className="text-[12px] text-slate-500">Source</span>
              <div className="relative">
                <select
                  aria-label="Filter by source"
                  value={sourceFilter}
                  onChange={(event) => setSourceFilter(event.target.value)}
                  className="h-9 max-w-[120px] appearance-none bg-transparent pl-1 pr-6 text-[13px] font-medium text-slate-700 outline-none"
                >
                  <option value="All">All</option>
                  {sources.map((source) => (
                    <option key={source} value={source}>
                      {source}
                    </option>
                  ))}
                </select>
                <Icon
                  name="chevronDown"
                  className="pointer-events-none absolute right-0 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Stage tabs */}
        <div className="mt-4 flex flex-wrap gap-2">
          {LEAD_STAGE_TABS.map((tab) => {
            const active = stage === tab.key;
            const count = stageCounts[tab.key] || 0;

            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStage(tab.key)}
                aria-pressed={active}
                className={`rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition ${
                  active
                    ? "border-emerald-600 bg-emerald-600 text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                {tab.label}{" "}
                <span className={active ? "text-white/75" : "text-slate-400"}>
                  ({count})
                </span>
              </button>
            );
          })}
        </div>

        {/* Leads table */}
        <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] border-collapse text-left">
              <thead>
                <tr className="bg-slate-50/80">
                  <th className="w-[26%] px-4 py-3 text-[12px] font-semibold text-slate-500">
                    Lead Name &amp; Phone
                  </th>
                  <th className="w-[23%] px-4 py-3 text-[12px] font-semibold text-slate-500">
                    Inquiry / Service
                  </th>
                  <th className="w-[14%] px-4 py-3 text-[12px] font-semibold text-slate-500">
                    Stage
                  </th>
                  <th className="w-[18%] px-4 py-3 text-[12px] font-semibold text-slate-500">
                    Assigned To
                  </th>
                  <th className="w-[10%] px-4 py-3 text-[12px] font-semibold text-slate-500">
                    Last Contact
                  </th>
                  <th className="w-[132px] px-4 py-3 text-[12px] font-semibold text-slate-500">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>
                {pageItems.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-14 text-center">
                      <div className="mx-auto flex max-w-sm flex-col items-center">
                        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                          <Icon name="users" className="h-6 w-6" />
                        </span>
                        <p className="mt-3 text-sm font-semibold text-slate-900">
                          {leads.length === 0
                            ? isAdmin
                              ? "No leads yet"
                              : "No assigned leads yet"
                            : "No leads match your filters"}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-500">
                          {leads.length === 0
                            ? isAdmin
                              ? "Add your first lead to start tracking customer inquiries."
                              : "Leads assigned by your administrator will appear here. You can also add a new lead manually."
                            : "Try a different search, or clear the filters to see all leads."}
                        </p>

                        {leads.length === 0 ? (
                          <button
                            type="button"
                            onClick={() => setAddOpen(true)}
                            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-[13px] font-semibold text-white transition hover:bg-emerald-700"
                          >
                            <Icon name="plus" className="h-4 w-4" />
                            Add your first lead
                          </button>
                        ) : hasFilters ? (
                          <button
                            type="button"
                            onClick={clearFilters}
                            className="mt-4 rounded-lg border border-slate-200 px-4 py-2 text-[13px] font-semibold text-slate-700 transition hover:bg-slate-50"
                          >
                            Clear filters
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ) : (
                  pageItems.map((lead) => (
                    <tr
                      key={lead._id}
                      className="border-t border-slate-100 transition hover:bg-slate-50/70"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${avatarStyle(
                              lead.customerName || lead.customerPhone
                            )}`}
                          >
                            {initialsOf(
                              lead.customerName || lead.customerPhone
                            )}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold text-slate-900">
                              {lead.customerName || "Unknown lead"}
                            </p>
                            <p className="truncate text-[11px] text-slate-500">
                              {lead.customerPhone}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <p className="truncate text-[13px] text-slate-700">
                          {lead.service || (
                            <span className="text-slate-400">
                              General inquiry
                            </span>
                          )}
                        </p>
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${stageStyle(
                            lead.stage
                          )}`}
                        >
                          {lead.stage}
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
                          <div className="flex items-center gap-2 text-slate-400">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-dashed border-slate-300">
                              <Icon name="user" className="h-3 w-3" />
                            </span>
                            <span className="text-[12px]">Unassigned</span>
                          </div>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className="text-[12px] text-slate-500"
                          title={lead.lastContactTitle}
                        >
                          {lead.lastContactLabel}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <a
                            href={`https://wa.me/${waNumber(
                              lead.customerPhone
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`WhatsApp ${lead.customerName || lead.customerPhone}`}
                            title="Open WhatsApp"
                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-white transition hover:bg-emerald-600"
                          >
                            <WhatsAppIcon className="h-4 w-4" />
                          </a>

                          <a
                            href={`tel:+${waNumber(lead.customerPhone)}`}
                            aria-label={`Call ${lead.customerName || lead.customerPhone}`}
                            title="Call lead"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-700"
                          >
                            <Icon name="phone" className="h-4 w-4" />
                          </a>

                          <LeadMenu
                            lead={lead}
                            ownerName={ownerName}
                            onUpdate={updateLead}
                            onNotice={setNotice}
                            canAssign={isAdmin}
                          />
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row">
            <p className="text-[12px] text-slate-500">
              Showing{" "}
              <span className="font-semibold text-slate-700">
                {rangeStart}
              </span>
              –
              <span className="font-semibold text-slate-700">{rangeEnd}</span>{" "}
              of{" "}
              <span className="font-semibold text-slate-700">
                {filtered.length}
              </span>{" "}
              leads
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage(Math.max(1, currentPage - 1))}
                disabled={currentPage <= 1}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-[12px] font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Icon name="chevronLeft" className="h-3.5 w-3.5" />
                Previous
              </button>
              <button
                type="button"
                onClick={() =>
                  setPage(Math.min(totalPages, currentPage + 1))
                }
                disabled={currentPage >= totalPages}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-[12px] font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <Icon name="chevronRight" className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <AddLeadModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onAdded={handleAdded}
        team={team}
        lockAssignee={!isAdmin}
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