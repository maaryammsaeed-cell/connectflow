"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { formatTimeAgo } from "@/app/lib/reminders";
import BrowserPushToggle from "./BrowserPushToggle";

const POLL_MS = 30000;

export default function NotificationsBell({
  initialNotifications = [],
  initialUnread = 0,
  canPush = false,
  variant = "dark",
  demo = false,
}) {
  const isLight = variant === "light";
  const router = useRouter();
  const containerRef = useRef(null);
  const [items, setItems] = useState(initialNotifications);
  const [unread, setUnread] = useState(Number(initialUnread) || 0);
  const [open, setOpen] = useState(false);
  const [loadingAll, setLoadingAll] = useState(false);

  const load = useCallback(async () => {
    if (demo) return;
    try {
      const response = await fetch("/api/notifications?limit=20", {
        cache: "no-store",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) return;
      setItems(Array.isArray(data.notifications) ? data.notifications : []);
      setUnread(Number(data.unreadCount) || 0);
    } catch {
      // Keep the last known list on network errors.
    }
  }, [demo]);

  useEffect(() => {
    if (demo) return undefined;

    load();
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

  useEffect(() => {
    if (!open) return undefined;

    const onPointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function handleOpenNotification(item) {
    setOpen(false);

    if (demo) {
      if (!item.readAt) {
        setItems((prev) =>
          prev.map((entry) =>
            entry.id === item.id
              ? { ...entry, readAt: new Date().toISOString() }
              : entry
          )
        );
        setUnread((prev) => Math.max(0, prev - 1));
      }
      return;
    }

    if (!item.readAt) {
      setItems((prev) =>
        prev.map((entry) =>
          entry.id === item.id
            ? { ...entry, readAt: new Date().toISOString() }
            : entry
        )
      );
      setUnread((prev) => Math.max(0, prev - 1));

      try {
        const response = await fetch(`/api/notifications/${item.id}`, {
          method: "PATCH",
        });
        const data = await response.json().catch(() => ({}));
        if (response.ok && data.ok) {
          if (typeof data.unreadCount === "number") {
            setUnread(data.unreadCount);
          }
        } else {
          load();
        }
      } catch {
        load();
      }
    }

    if (item.link) {
      router.push(item.link);
    }
  }

  async function markAllRead() {
    if (unread === 0 || loadingAll) return;

    const now = new Date().toISOString();
    if (demo) {
      setItems((prev) =>
        prev.map((item) => ({ ...item, readAt: item.readAt || now }))
      );
      setUnread(0);
      return;
    }

    setLoadingAll(true);

    const previousItems = items;
    const previousUnread = unread;
    setItems((prev) => prev.map((item) => ({ ...item, readAt: item.readAt || now })));
    setUnread(0);

    try {
      const response = await fetch("/api/notifications/read-all", {
        method: "POST",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) {
        setItems(previousItems);
        setUnread(previousUnread);
      }
    } catch {
      setItems(previousItems);
      setUnread(previousUnread);
    } finally {
      setLoadingAll(false);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((value) => !value);
          if (!open && !demo) load();
        }}
        aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}
        aria-expanded={open}
        title="Notifications"
        className={
          isLight
            ? "relative flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
            : "relative flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white transition hover:bg-white/20"
        }
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={isLight ? "h-[18px] w-[18px]" : "h-4 w-4"}
          aria-hidden="true"
        >
          <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
        {unread > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-bold text-white">
            {unread > 99 ? "99+" : unread}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Notifications"
          className="absolute right-0 z-50 mt-2 w-[min(23rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white text-left text-slate-900 shadow-xl max-sm:fixed max-sm:inset-x-4 max-sm:top-20 max-sm:mt-0 max-sm:w-auto"
        >
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
            <p className="text-sm font-semibold text-slate-900">Notifications</p>
            <button
              type="button"
              onClick={markAllRead}
              disabled={unread === 0 || loadingAll}
              className="text-xs font-semibold text-emerald-700 transition hover:text-emerald-800 disabled:cursor-not-allowed disabled:text-slate-300"
            >
              {loadingAll ? "Marking..." : "Mark all as read"}
            </button>
          </div>

          <div className="max-h-96 divide-y divide-slate-100 overflow-y-auto">
            {items.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-slate-500">
                No notifications yet.
              </p>
            ) : (
              items.map((item) => {
                const unreadItem = !item.readAt;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleOpenNotification(item)}
                    className={`flex w-full items-start gap-2.5 px-4 py-3 text-left transition hover:bg-slate-50 ${
                      unreadItem ? "bg-emerald-50/50" : "bg-white"
                    }`}
                  >
                    <span
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                        unreadItem ? "bg-emerald-500" : "bg-transparent"
                      }`}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold leading-snug text-slate-900">
                        {item.title}
                      </span>
                      {item.body ? (
                        <span className="mt-0.5 block break-words text-xs leading-relaxed text-slate-600">
                          {item.body}
                        </span>
                      ) : null}
                      <span className="mt-1 block text-[11px] text-slate-400">
                        {formatTimeAgo(item.createdAt)}
                      </span>
                    </span>
                  </button>
                );
              })
            )}
          </div>

          <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-3">
            {canPush ? (
              <BrowserPushToggle />
            ) : (
              <p className="text-[11px] leading-relaxed text-slate-500">
                Employees receive in-app notifications for assigned leads and
                reminders.
              </p>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
