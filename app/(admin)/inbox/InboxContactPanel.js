"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { INBOX_STAGES, initialsOf, stageStyle } from "@/app/lib/inbox";

function toLocalInput(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function updatedLabel(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  const now = new Date();
  const sameDay =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  const time = date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });

  if (sameDay) return `Today, ${time}`;

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

export default function InboxContactPanel({
  conversation,
  ownerName,
  canDelete = false,
}) {
  const router = useRouter();

  const [stage, setStage] = useState(conversation.stage || "New Lead");
  const [notes, setNotes] = useState(conversation.notes || "");
  const [reminderText, setReminderText] = useState(
    conversation.reminderText || ""
  );
  const [reminderAt, setReminderAt] = useState(
    toLocalInput(conversation.reminderAt)
  );
  const [saving, setSaving] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setStage(conversation.stage || "New Lead");
    setNotes(conversation.notes || "");
    setReminderText(conversation.reminderText || "");
    setReminderAt(toLocalInput(conversation.reminderAt));
    setError("");
  }, [
    conversation._id,
    conversation.stage,
    conversation.notes,
    conversation.reminderText,
    conversation.reminderAt,
  ]);

  async function save(payload, key) {
    setSaving(key);
    setError("");

    try {
      const res = await fetch(`/api/inbox/${conversation._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Unable to save changes.");
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving("");
    }
  }

  function handleStage(event) {
    const value = event.target.value;
    setStage(value);
    save({ stage: value }, "stage");
  }

  function handleNotes() {
    save({ notes }, "notes");
  }

  function handleReminder() {
    save(
      {
        reminderAt: reminderAt ? new Date(reminderAt).toISOString() : null,
        reminderText,
      },
      "reminder"
    );
  }

  function toggleResolved() {
    save(
      { status: conversation.status === "resolved" ? "open" : "resolved" },
      "status"
    );
  }

  async function handleDelete() {
    const confirmed = window.confirm(
      "Delete this conversation and all its messages? This cannot be undone."
    );
    if (!confirmed) return;

    setSaving("delete");
    setError("");

    try {
      const res = await fetch(`/api/inbox/${conversation._id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Unable to delete.");
      router.push("/inbox");
      router.refresh();
    } catch (err) {
      setError(err.message);
      setSaving("");
    }
  }

  const resolved = conversation.status === "resolved";

  return (
    <aside className="hidden w-[300px] shrink-0 flex-col overflow-y-auto border-l border-slate-200 bg-white xl:flex">
      {error ? (
        <p className="mx-4 mt-4 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600">
          {error}
        </p>
      ) : null}

      {/* Contact */}
      <div className="border-b border-slate-100 p-5">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-600">
            {initialsOf(conversation.customerName)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">
              {conversation.customerName || "Unknown"}
            </p>
            <p className="truncate text-xs text-slate-500">
              {conversation.customerPhone}
            </p>
            {conversation.customerEmail ? (
              <p className="truncate text-xs text-slate-400">
                {conversation.customerEmail}
              </p>
            ) : null}
          </div>
        </div>

        <button
          type="button"
          onClick={toggleResolved}
          disabled={saving === "status"}
          className={`mt-4 w-full rounded-xl border px-3 py-2 text-xs font-semibold transition disabled:opacity-60 ${
            resolved
              ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
              : "border-slate-200 text-slate-600 hover:bg-slate-50"
          }`}
        >
          {saving === "status"
            ? "Saving..."
            : resolved
              ? "Reopen conversation"
              : "Mark as resolved"}
        </button>
      </div>

      {/* Lead information */}
      <div className="border-b border-slate-100 p-5">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          Lead Information
        </p>

        <dl className="mt-3 space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate-500">Source</dt>
            <dd className="font-medium text-slate-800">
              {conversation.source || "Manual"}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate-500">Lead Stage</dt>
            <dd>
              <span
                className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ${stageStyle(
                  stage
                )}`}
              >
                {stage}
              </span>
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate-500">Assigned To</dt>
            <dd className="truncate font-medium text-slate-800">
              {conversation.assignedTo || ownerName || "Unassigned"}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate-500">Last Updated</dt>
            <dd className="whitespace-nowrap font-medium text-slate-800">
              {updatedLabel(conversation.updatedAt)}
            </dd>
          </div>
        </dl>
      </div>

      {/* Pipeline stage */}
      <div className="border-b border-slate-100 p-5">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          Pipeline Stage
        </p>

        <select
          value={stage}
          onChange={handleStage}
          disabled={saving === "stage"}
          className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none transition focus:border-emerald-400 disabled:opacity-60"
        >
          {INBOX_STAGES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <span
          className={`mt-2 inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ${stageStyle(
            stage
          )}`}
        >
          {stage}
        </span>
      </div>

      {/* Quick notes */}
      <div className="border-b border-slate-100 p-5">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          Quick Notes
        </p>

        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          rows={4}
          placeholder="Add notes about this customer..."
          className="mt-2 w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white"
        />

        <button
          type="button"
          onClick={handleNotes}
          disabled={saving === "notes"}
          className="mt-2 w-full rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
        >
          {saving === "notes" ? "Saving..." : "Save notes"}
        </button>
      </div>

      {/* Next reminder */}
      <div className="p-5">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          Next Reminder
        </p>

        <input
          type="datetime-local"
          value={reminderAt}
          onChange={(event) => setReminderAt(event.target.value)}
          className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-emerald-400"
        />

        <input
          type="text"
          value={reminderText}
          onChange={(event) => setReminderText(event.target.value)}
          placeholder="Enter reminder details..."
          className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-emerald-400"
        />

        <button
          type="button"
          onClick={handleReminder}
          disabled={saving === "reminder"}
          className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
        >
          {saving === "reminder" ? "Saving..." : "Create reminder"}
        </button>
      </div>

      {canDelete ? (
        <div className="border-t border-slate-100 p-5">
          <button
            type="button"
            onClick={handleDelete}
            disabled={saving === "delete"}
            className="w-full rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
          >
            {saving === "delete" ? "Deleting..." : "Delete conversation"}
          </button>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
            Removes this chat and all its messages from the inbox.
          </p>
        </div>
      ) : null}
    </aside>
  );
}