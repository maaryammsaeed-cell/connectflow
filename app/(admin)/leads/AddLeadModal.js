"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { INBOX_STAGES } from "@/app/lib/inbox";
import { LEAD_SOURCES } from "@/app/lib/leads";
import { ErrorAlert, inputClass, labelClass } from "@/app/components/ui";

const EMPTY_FORM = {
  customerName: "",
  customerPhone: "",
  service: "",
  stage: "New Lead",
  assignedTo: "",
  source: "Manual",
};

export default function AddLeadModal({
  open,
  onClose,
  onAdded,
  team = [],
  lockedAssignee = "",
}) {
  const router = useRouter();
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setForm({ ...EMPTY_FORM, assignedTo: lockedAssignee || "" });
    setError("");
  }, [open, lockedAssignee]);

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) throw new Error(data.error || "Unable to add lead.");

      router.refresh();
      onAdded?.();
    } catch (err) {
      setError(err.message || "Unable to add lead.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-lead-title"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div>
            <h2
              id="add-lead-title"
              className="text-base font-semibold text-slate-900"
            >
              Add lead
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Manually record a new customer inquiry.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="max-h-[calc(100vh-8rem)] overflow-y-auto px-5 py-5"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="lead-name" className={labelClass}>
                Full name <span className="text-rose-500">*</span>
              </label>
              <input
                id="lead-name"
                required
                maxLength={80}
                value={form.customerName}
                onChange={(event) =>
                  update("customerName", event.target.value)
                }
                placeholder="Sara Khan"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="lead-phone" className={labelClass}>
                Phone number <span className="text-rose-500">*</span>
              </label>
              <input
                id="lead-phone"
                required
                type="tel"
                maxLength={30}
                value={form.customerPhone}
                onChange={(event) =>
                  update("customerPhone", event.target.value)
                }
                placeholder="+92 300 1234567"
                className={inputClass}
              />
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="lead-service" className={labelClass}>
              Inquiry / service
            </label>
            <input
              id="lead-service"
              maxLength={120}
              value={form.service}
              onChange={(event) => update("service", event.target.value)}
              placeholder="e.g. Dental cleaning"
              className={inputClass}
            />
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="lead-stage" className={labelClass}>
                Stage
              </label>
              <select
                id="lead-stage"
                value={form.stage}
                onChange={(event) => update("stage", event.target.value)}
                className={inputClass}
              >
                {INBOX_STAGES.map((stage) => (
                  <option key={stage} value={stage}>
                    {stage}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="lead-assignee" className={labelClass}>
                Assign to
              </label>
              {lockedAssignee ? (
                <div
                  id="lead-assignee"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-600"
                >
                  You ({lockedAssignee})
                </div>
              ) : (
                <select
                  id="lead-assignee"
                  value={form.assignedTo}
                  onChange={(event) =>
                    update("assignedTo", event.target.value)
                  }
                  className={inputClass}
                >
                  <option value="">Unassigned</option>
                  {team.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="lead-source" className={labelClass}>
              Source
            </label>
            <select
              id="lead-source"
              value={form.source}
              onChange={(event) => update("source", event.target.value)}
              className={inputClass}
            >
              {LEAD_SOURCES.map((source) => (
                <option key={source} value={source}>
                  {source}
                </option>
              ))}
            </select>
          </div>

          {error ? (
            <div className="mt-4">
              <ErrorAlert>{error}</ErrorAlert>
            </div>
          ) : null}

          <div className="mt-5 flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Adding..." : "Add Lead"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}