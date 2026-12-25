"use client";

import { useEffect, useMemo, useState } from "react";
import { ErrorAlert, inputClass, labelClass } from "@/app/components/ui";
import { initialsOf, stageStyle } from "@/app/lib/inbox";
import { avatarStyle } from "@/app/lib/leads";
import {
  defaultReminderInput,
  presetReminderInput,
  toLocalDateTimeInput,
} from "@/app/lib/reminders";

const ICON_PATHS = {
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35",
  close: "M18 6L6 18M6 6l12 12",
  check: "M20 6L9 17l-5-5",
  calendar:
    "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z",
  bell: "M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0",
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

export default function ReminderModal({
  open,
  mode = "create",
  reminder = null,
  options = [],
  onClose,
  onSaved,
}) {
  const [selectedId, setSelectedId] = useState("");
  const [pickerQuery, setPickerQuery] = useState("");
  const [reminderAt, setReminderAt] = useState("");
  const [reminderText, setReminderText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const editing = mode === "edit" && Boolean(reminder);

  useEffect(() => {
    if (!open) return;

    if (editing) {
      setSelectedId(reminder._id);
      setReminderAt(toLocalDateTimeInput(reminder.reminderAt));
      setReminderText(reminder.reminderText || "");
    } else {
      setSelectedId("");
      setReminderAt(defaultReminderInput());
      setReminderText("");
    }
    setPickerQuery("");
    setError("");
    setSaving(false);
  }, [open, editing, reminder]);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event) {
      if (event.key === "Escape" && !saving) onClose();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, saving, onClose]);

  const filteredOptions = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    if (!q) return options;

    return options.filter((option) =>
      `${option.customerName} ${option.customerPhone}`
        .toLowerCase()
        .includes(q)
    );
  }, [options, pickerQuery]);

  const now = Date.now();
  const datePresets = [
    { label: "Tomorrow, 10 AM", value: presetReminderInput({ days: 1 }, now) },
    { label: "In 3 days", value: presetReminderInput({ days: 3 }, now) },
    { label: "Next week", value: presetReminderInput({ days: 7 }, now) },
  ];

  if (!open) return null;

  async function handleSubmit(event) {
    event.preventDefault();

    const targetId = editing ? reminder?._id : selectedId;

    if (!targetId) {
      setError("Select a customer conversation first.");
      return;
    }
    if (!reminderAt) {
      setError("Pick a date and time for the reminder.");
      return;
    }

    const date = new Date(reminderAt);
    if (Number.isNaN(date.getTime())) {
      setError("Enter a valid reminder date and time.");
      return;
    }

    const text = reminderText.trim();
    if (text.length > 200) {
      setError("Reminder note must be under 200 characters.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const res = await fetch(`/api/inbox/${targetId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reminderAt: date.toISOString(),
          reminderText: text,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Unable to save reminder.");

      onSaved({
        mode: editing ? "edit" : "create",
        id: targetId,
        reminderAt: date.toISOString(),
        reminderText: text,
      });
    } catch (err) {
      setError(err.message || "Unable to save reminder.");
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reminder-modal-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:max-h-[calc(100vh-2rem)] sm:rounded-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Icon name="bell" className="h-4 w-4" />
            </span>
            <div>
              <h2
                id="reminder-modal-title"
                className="text-base font-semibold text-slate-900"
              >
                {editing ? "Edit reminder" : "New reminder"}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Follow up with a customer at the right time.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
          >
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
            {/* Customer */}
            {editing ? (
              <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${avatarStyle(
                    reminder.customerName || reminder.customerPhone
                  )}`}
                >
                  {initialsOf(
                    reminder.customerName || reminder.customerPhone
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {reminder.customerName ||
                      reminder.customerPhone ||
                      "Unknown customer"}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {reminder.customerName
                      ? reminder.customerPhone
                      : "WhatsApp customer"}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ${stageStyle(
                    reminder.stage
                  )}`}
                >
                  {reminder.stage}
                </span>
              </div>
            ) : (
              <div>
                <label htmlFor="reminder-customer-search" className={labelClass}>
                  Customer <span className="text-rose-500">*</span>
                </label>

                {options.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-xs leading-relaxed text-slate-500">
                    No conversations are available for a new reminder. Add a
                    lead or start a chat in the Inbox first.
                  </p>
                ) : (
                  <>
                    <div className="relative">
                      <Icon
                        name="search"
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      />
                      <input
                        id="reminder-customer-search"
                        type="search"
                        autoFocus
                        value={pickerQuery}
                        onChange={(event) =>
                          setPickerQuery(event.target.value)
                        }
                        placeholder="Search by customer name or phone..."
                        className={`${inputClass} pl-9`}
                      />
                    </div>

                    <div className="mt-2 max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-white">
                      {filteredOptions.length === 0 ? (
                        <p className="px-4 py-6 text-center text-xs text-slate-500">
                          No customers match your search.
                        </p>
                      ) : (
                        <ul className="divide-y divide-slate-100">
                          {filteredOptions.map((option) => {
                            const selected = selectedId === option._id;
                            return (
                              <li key={option._id}>
                                <button
                                  type="button"
                                  onClick={() => setSelectedId(option._id)}
                                  aria-pressed={selected}
                                  className={`flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition ${
                                    selected
                                      ? "bg-emerald-50"
                                      : "bg-white hover:bg-slate-50"
                                  }`}
                                >
                                  <span
                                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${avatarStyle(
                                      option.customerName ||
                                        option.customerPhone
                                    )}`}
                                  >
                                    {initialsOf(
                                      option.customerName ||
                                        option.customerPhone
                                    )}
                                  </span>
                                  <span className="min-w-0 flex-1">
                                    <span className="block truncate text-[13px] font-semibold text-slate-900">
                                      {option.customerName ||
                                        "Unknown customer"}
                                    </span>
                                    <span className="block truncate text-[11px] text-slate-500">
                                      {option.customerPhone}
                                    </span>
                                  </span>
                                  <span
                                    className={`hidden shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 sm:inline-flex ${stageStyle(
                                      option.stage
                                    )}`}
                                  >
                                    {option.stage}
                                  </span>
                                  {selected ? (
                                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                                      <Icon
                                        name="check"
                                        className="h-3 w-3"
                                      />
                                    </span>
                                  ) : null}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Date & time */}
            <div className="mt-4">
              <label htmlFor="reminder-datetime" className={labelClass}>
                Date &amp; time <span className="text-rose-500">*</span>
              </label>
              <input
                id="reminder-datetime"
                type="datetime-local"
                value={reminderAt}
                onChange={(event) => setReminderAt(event.target.value)}
                autoFocus={editing}
                className={inputClass}
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {datePresets.map((preset) => {
                  const active = reminderAt === preset.value;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setReminderAt(preset.value)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                        active
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Note */}
            <div className="mt-4">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="reminder-note" className={labelClass}>
                  Reminder note
                </label>
                <span className="mb-1.5 text-[11px] text-slate-400">
                  {reminderText.length}/200
                </span>
              </div>
              <textarea
                id="reminder-note"
                rows={3}
                maxLength={200}
                value={reminderText}
                onChange={(event) => setReminderText(event.target.value)}
                placeholder="e.g. Call back about pricing and availability"
                className={`${inputClass} resize-none`}
              />
            </div>

            {error ? (
              <div className="mt-4">
                <ErrorAlert>{error}</ErrorAlert>
              </div>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-100 px-5 py-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || (!editing && options.length === 0)}
              className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : editing
                  ? "Save changes"
                  : "Create reminder"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
