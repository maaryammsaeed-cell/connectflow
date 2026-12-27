"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/app/components/icons";
import { formatTimeAgo } from "@/app/lib/reminders";

const POLL_MS = 30000;
const COLLAPSED_COUNT = 4;

const TYPE_META = {
  lead_created: { icon: "userPlus", wrap: "bg-sky-50 text-sky-600" },
  appointment_scheduled: {
    icon: "calendarCheck",
    wrap: "bg-violet-50 text-violet-600",
  },
  urgent_inquiry: { icon: "alert", wrap: "bg-rose-50 text-rose-600" },
  lead_assigned: { icon: "userCheck", wrap: "bg-emerald-50 text-emerald-600" },
  reminder_assigned: { icon: "clock", wrap: "bg-amber-50 text-amber-600" },
};

export default function RecentNotifications({
  initialNotifications = [],
  demo = false,
}) {
  const router = useRouter();
  const [items, setItems] = useState(initialNotifications);
  const [expanded, setExpanded] = useState(false);

  const load = useCallback(async () => {
    if (demo) return;
    try {
      const response = await fetch("/api/notifications?limit=20", {
        cache: "no-store",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) return;
      if (Array.isArray(data.notifications)) {
        setItems(data.notifications);
      }
    } catch {
      // Keep the last known list on network errors.
    }
  }, [demo]);

  useEffect(() => {
    if (demo) return undefined;

    const timer = setInterval(() => {
      if (typeof document === "undefined" || document.visibilityState !== "hidden") {
        load();
      }
    }, POLL_MS);

    const onVisible = () => {
      if (document.visibilityState === "visible") load();
    };
    const onFocus = () => load();

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onFocus);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onFocus);
    };
  }, [demo, load]);

  async function handleOpen(item) {
    if (demo) {
      setItems((previous) =>
        previous.map((entry) =>
          entry.id === item.id && !entry.readAt
            ? { ...entry, readAt: new Date().toISOString() }
            : entry
        )
      );
      return;
    }

    if (!item.readAt) {
      setItems((previous) =>
        previous.map((entry) =>
          entry.id === item.id
            ? { ...entry, readAt: new Date().toISOString() }
            : entry
        )
      );

      try {
        const response = await fetch(`/api/notifications/${item.id}`, {
          method: "PATCH",
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.ok) load();
      } catch {
        load();
      }
    }

    if (item.link) {
      router.push(item.link);
    }
  }

  const unreadCount = items.filter((item) => !item.readAt).length;
  const visibleItems = expanded
    ? items
    : items.slice(0, COLLAPSED_COUNT);
  const canExpand = items.length > COLLAPSED_COUNT;

  return (
    <section
      aria-label="Recent notifications"
      className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
            Recent Notifications
          </h2>
          {unreadCount > 0 ? (
            <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10.5px] font-bold text-emerald-700">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          ) : null}
        </div>
        {canExpand ? (
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            className="shrink-0 text-[12px] font-semibold text-emerald-700 transition hover:text-emerald-800"
          >
            {expanded ? "Show less" : `View all (${items.length})`}
          </button>
        ) : null}
      </div>

      {items.length === 0 ? (
        <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/40 px-4 py-8 text-center">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-400 shadow-sm">
            <Icon name="bell" className="h-5 w-5" />
          </span>
          <p className="mt-3 text-[13px] font-semibold text-slate-700">
            No notifications yet
          </p>
          <p className="mt-1 max-w-[220px] text-[12px] leading-relaxed text-slate-500">
            Lead alerts, appointments and reminders will appear here.
          </p>
        </div>
      ) : (
        <div
          className={`mt-3 -mx-2 space-y-0.5 ${
            expanded ? "max-h-[360px] overflow-y-auto pr-1" : ""
          }`}
        >
          {visibleItems.map((item) => {
            const meta = TYPE_META[item.type] || {
              icon: "bell",
              wrap: "bg-slate-100 text-slate-500",
            };
            const unread = !item.readAt;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleOpen(item)}
                className={`flex w-full items-start gap-3 rounded-xl px-2 py-3 text-left transition hover:bg-slate-50 ${
                  unread ? "bg-emerald-50/35" : ""
                }`}
              >
                <span
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.wrap}`}
                >
                  <Icon name={meta.icon} className="h-[17px] w-[17px]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-start justify-between gap-2">
                    <span className="text-[12.5px] font-semibold leading-snug text-slate-800">
                      {item.title || "Notification"}
                    </span>
                    {unread ? (
                      <span
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500"
                        aria-label="Unread"
                      />
                    ) : null}
                  </span>
                  {item.body ? (
                    <span className="mt-0.5 block break-words text-[11.5px] leading-relaxed text-slate-500 [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:2] overflow-hidden">
                      {item.body}
                    </span>
                  ) : null}
                  <span className="mt-1 block text-[10.5px] font-medium text-slate-400">
                    {formatTimeAgo(item.createdAt)}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
