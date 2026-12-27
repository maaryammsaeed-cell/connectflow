"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/app/components/icons";

function getReminderKey(reminder, index) {
  return (
    reminder?.id ??
    reminder?._id ??
    `${reminder?.leadName || "lead"}-${reminder?.task || "task"}-${reminder?.timeLabel || ""}-${index}`
  );
}

export default function TodaysReminders({
  initialReminders = [],
  isDemo = false,
}) {
  const [items, setItems] = useState(initialReminders);
  const [pending, setPending] = useState({});
  const [error, setError] = useState("");

  async function completeReminder(reminder, reminderKey) {
    const id = reminder?.id ?? reminder?._id;
    if (!id || pending[reminderKey]) return;

    const previousItems = items;
    setError("");
    setPending((current) => ({ ...current, [reminderKey]: true }));
    setItems((current) =>
      current.filter((item, idx) => getReminderKey(item, idx) !== reminderKey)
    );

    try {
      const response = await fetch(`/api/inbox/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reminderCompletedAt: new Date().toISOString(),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) {
        throw new Error(data.error || "Couldn't complete this reminder.");
      }
    } catch (err) {
      setItems(previousItems);
      setError(
        err?.message || "Couldn't complete this reminder. Please try again."
      );
    } finally {
      setPending((current) => {
        const next = { ...current };
        delete next[reminderKey];
        return next;
      });
    }
  }

  return (
    <section
      aria-label="Today's reminders"
      className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
            Today&apos;s Reminders
          </h2>
          <p className="mt-0.5 text-[11.5px] text-slate-500">
            {items.length > 0
              ? `${items.length} pending ${items.length === 1 ? "task" : "tasks"} due today`
              : "Nothing due today"}
          </p>
        </div>
        <Link
          href={isDemo ? "/demo/reminders" : "/reminders"}
          className="inline-flex shrink-0 items-center gap-0.5 text-[12px] font-semibold text-emerald-700 transition hover:text-emerald-800"
        >
          View all
          <Icon name="chevronRight" className="h-3.5 w-3.5" strokeWidth={2.2} />
        </Link>
      </div>

      {error ? (
        <p
          role="alert"
          className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-[11.5px] font-medium leading-relaxed text-rose-700"
        >
          {error}
        </p>
      ) : null}

      {items.length === 0 ? (
        <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/40 px-4 py-8 text-center">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-400 shadow-sm">
            <Icon name="clock" className="h-5 w-5" />
          </span>
          <p className="mt-3 text-[13px] font-semibold text-slate-700">
            No reminders due today
          </p>
          <p className="mt-1 max-w-[220px] text-[12px] leading-relaxed text-slate-500">
            Follow-ups scheduled for today will show up here.
          </p>
        </div>
      ) : (
        <ul className="mt-3 -mx-2 space-y-0.5">
          {items.map((reminder, index) => {
            const reminderKey = getReminderKey(reminder, index);
            const hasBackendId = Boolean(reminder?.id ?? reminder?._id);
            const isPending = Boolean(pending[reminderKey]);
            return (
              <li key={reminderKey}>
                <div
                  className={`group flex items-start gap-3 rounded-xl px-2 py-3 transition hover:bg-slate-50 ${
                    isPending ? "opacity-60" : ""
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => completeReminder(reminder, reminderKey)}
                    disabled={isPending || !hasBackendId}
                    aria-label={`Mark "${reminder.task}" as done`}
                    title={hasBackendId ? "Mark as done" : "Demo reminder"}
                    className="mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-md border border-slate-300 bg-white text-transparent transition hover:border-emerald-500 hover:text-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/30 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Icon
                      name="check"
                      className="h-3.5 w-3.5"
                      strokeWidth={2.4}
                    />
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-semibold leading-snug text-slate-800">
                      {reminder.task}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-500">
                      <span className="truncate font-medium text-slate-600">
                        {reminder.leadName}
                      </span>
                      {reminder.timeLabel ? (
                        <>
                          <span className="text-slate-300" aria-hidden="true">
                            •
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Icon name="clock" className="h-3 w-3 text-slate-400" />
                            {reminder.timeLabel}
                          </span>
                        </>
                      ) : null}
                    </p>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}