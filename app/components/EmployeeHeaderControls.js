"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AVAILABILITY_OPTIONS } from "@/app/lib/constants";
import { initialsOf } from "@/app/lib/inbox";

const DOT_STYLES = {
  Available: "bg-emerald-400",
  Away: "bg-amber-400",
  Busy: "bg-rose-400",
};

export default function EmployeeHeaderControls({
  availability = "Available",
  unreadCount = 0,
  userName = "",
}) {
  const router = useRouter();
  const [status, setStatus] = useState(availability);
  const [saving, setSaving] = useState(false);

  async function handleChange(event) {
    const value = event.target.value;
    const previous = status;
    setStatus(value);
    setSaving(true);

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ availability: value }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error();
      router.refresh();
    } catch {
      setStatus(previous);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <label
        className="flex items-center gap-1.5 rounded-lg bg-white/10 px-2 py-1.5 text-[11px] font-semibold text-white"
        title="Availability status"
      >
        <span
          className={`h-2 w-2 shrink-0 rounded-full ${
            DOT_STYLES[status] || DOT_STYLES.Available
          }`}
        />
        <select
          value={status}
          onChange={handleChange}
          disabled={saving}
          aria-label="Availability status"
          className="cursor-pointer bg-transparent pr-0.5 text-[11px] font-semibold text-white outline-none disabled:opacity-60 [&>option]:text-slate-900"
        >
          {AVAILABILITY_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>

      <Link
        href="/inbox"
        aria-label={`Unread conversations${unreadCount ? ` (${unreadCount} unread)` : ""}`}
        title="Unread conversations"
        className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white transition hover:bg-white/20"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-4 w-4"
          aria-hidden="true"
        >
          <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ) : null}
      </Link>

      <span
        title={userName}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-bold text-emerald-800"
      >
        {initialsOf(userName)}
      </span>
    </div>
  );
}
