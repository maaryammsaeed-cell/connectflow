"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import NotificationsBell from "@/app/components/NotificationsBell";
import { Icon } from "@/app/components/icons";
import {
  MAX_CUSTOM_RANGE_DAYS,
  RANGE_PRESETS,
  daysBetweenKeys,
} from "@/app/lib/dashboardRange";

function initials(name = "") {
  return (
    String(name)
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase() || "A"
  );
}

export default function DashboardHeader({
  user,
  range,
  notifications = [],
  unreadCount = 0,
  canPush = false,
  onExport,
  exporting = false,
  isDemo = false,
}) {
  const router = useRouter();
  const pathname = usePathname();
  const actionsRef = useRef(null);
  const [rangeOpen, setRangeOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [customOpen, setCustomOpen] = useState(range.key === "custom");
  const [fromKey, setFromKey] = useState(range.fromKey);
  const [toKey, setToKey] = useState(range.toKey);
  const [rangeError, setRangeError] = useState("");
  const [pending, startTransition] = useTransition();
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    setFromKey(range.fromKey);
    setToKey(range.toKey);
    setCustomOpen(range.key === "custom");
  }, [range.fromKey, range.toKey, range.key]);

  useEffect(() => {
    function onPointerDown(event) {
      if (actionsRef.current && !actionsRef.current.contains(event.target)) {
        setRangeOpen(false);
        setProfileOpen(false);
      }
    }
    function onKeyDown(event) {
      if (event.key === "Escape") {
        setRangeOpen(false);
        setProfileOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  function navigateWithParams(params) {
    const nextParams =
      isDemo && pathname !== "/demo" ? { ...params, demo: "true" } : params;
    const query = new URLSearchParams(nextParams).toString();
    setRangeError("");
    setRangeOpen(false);
    startTransition(() => {
      router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
    });
  }

  function selectPreset(key) {
    if (pending) return;
    navigateWithParams({ range: key });
  }

  function applyCustomRange() {
    if (pending) return;
    if (!fromKey || !toKey) {
      setRangeError("Choose both a start date and an end date.");
      return;
    }
    if (fromKey > toKey) {
      setRangeError("Start date must be on or before the end date.");
      return;
    }
    if (fromKey > range.todayKey || toKey > range.todayKey) {
      setRangeError("Dates cannot be in the future.");
      return;
    }
    const span = daysBetweenKeys(fromKey, toKey) + 1;
    if (span > MAX_CUSTOM_RANGE_DAYS) {
      setRangeError(`Custom ranges can be up to ${MAX_CUSTOM_RANGE_DAYS} days.`);
      return;
    }
    navigateWithParams({ range: "custom", from: fromKey, to: toKey });
  }

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Redirect anyway; the session cookie may already be cleared.
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  const displayName = user?.name || "Admin";
  const firstName = user?.firstName || displayName;

  return (
    <header className="border-b border-slate-200/70 bg-white">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-4 px-4 py-5 pl-14 sm:px-6 sm:pl-16 lg:px-8 lg:pl-8 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-700">
            {user?.businessName || "Admin Dashboard"}
          </p>
          <h1 className="mt-1 truncate text-[22px] font-bold leading-tight tracking-tight text-slate-900 sm:text-[24px]">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 text-[13px] leading-relaxed text-slate-500">
            Here&apos;s what&apos;s happening with your business today.
          </p>
        </div>

        <div
          ref={actionsRef}
          className={`relative flex flex-wrap items-center gap-2 sm:gap-2.5 ${
            pending ? "opacity-70" : ""
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setRangeOpen((value) => !value);
              setProfileOpen(false);
              setRangeError("");
            }}
            aria-haspopup="menu"
            aria-expanded={rangeOpen}
            className="inline-flex h-11 min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-[12.5px] font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
          >
            <Icon name="calendar" className="h-4 w-4 shrink-0 text-slate-500" />
            <span className="max-w-[150px] truncate sm:max-w-none">
              {range.label}
            </span>
            <Icon
              name="chevronDown"
              className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition ${
                rangeOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          <button
            type="button"
            onClick={onExport}
            disabled={exporting}
            title="Export dashboard data as CSV"
            aria-label="Export dashboard data as CSV"
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-[12.5px] font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
          >
            <Icon name="download" className="h-4 w-4 text-slate-500" />
            <span>{exporting ? "Exporting..." : "Export"}</span>
          </button>

          <NotificationsBell
            initialNotifications={notifications}
            initialUnread={unreadCount}
            canPush={canPush}
            variant="light"
            demo={isDemo}
          />

          <button
            type="button"
            onClick={() => {
              setProfileOpen((value) => !value);
              setRangeOpen(false);
            }}
            aria-haspopup="menu"
            aria-expanded={profileOpen}
            aria-label="Open account menu"
            className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white p-1 pr-2 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 sm:pr-3"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-[12px] font-bold text-white">
              {initials(displayName)}
            </span>
            <span className="hidden min-w-0 text-left leading-tight sm:block">
              <span className="block max-w-[130px] truncate text-[12.5px] font-semibold text-slate-800">
                {displayName}
              </span>
              <span className="block text-[10.5px] font-medium text-slate-400">
                Admin
              </span>
            </span>
            <Icon
              name="chevronDown"
              className={`hidden h-3.5 w-3.5 text-slate-400 transition sm:block ${
                profileOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {rangeOpen ? (
            <div
              role="dialog"
              aria-label="Select date range"
              className="absolute left-0 right-0 top-full z-50 mt-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl sm:right-auto sm:w-[20rem]"
            >
              <p className="px-2.5 pb-1 pt-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Date range
              </p>
              {RANGE_PRESETS.map((preset) => {
                const active = range.key === preset.key;
                return (
                  <button
                    key={preset.key}
                    type="button"
                    role="menuitemradio"
                    aria-checked={active}
                    onClick={() => selectPreset(preset.key)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium transition ${
                      active
                        ? "bg-emerald-50 text-emerald-800"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <span>{preset.label}</span>
                    {active ? (
                      <Icon
                        name="check"
                        className="h-4 w-4 shrink-0 text-emerald-600"
                        strokeWidth={2.2}
                      />
                    ) : null}
                  </button>
                );
              })}

              <div className="my-1.5 border-t border-slate-100" />

              <button
                type="button"
                onClick={() => {
                  setCustomOpen((value) => !value);
                  setRangeError("");
                }}
                aria-expanded={customOpen}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium transition ${
                  range.key === "custom"
                    ? "bg-emerald-50 text-emerald-800"
                    : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                <span>Custom range</span>
                <span className="flex items-center gap-1.5">
                  {range.key === "custom" && !customOpen ? (
                    <Icon
                      name="check"
                      className="h-4 w-4 shrink-0 text-emerald-600"
                      strokeWidth={2.2}
                    />
                  ) : null}
                  <Icon
                    name="chevronDown"
                    className={`h-3.5 w-3.5 text-slate-400 transition ${
                      customOpen ? "rotate-180" : ""
                    }`}
                  />
                </span>
              </button>

              {customOpen ? (
                <div className="mt-1 rounded-xl bg-slate-50 p-3">
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="mb-1 block text-[11px] font-semibold text-slate-500">
                        From
                      </span>
                      <input
                        type="date"
                        value={fromKey}
                        max={range.todayKey}
                        onChange={(event) => {
                          setFromKey(event.target.value);
                          setRangeError("");
                        }}
                        className="block h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-[12px] font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[11px] font-semibold text-slate-500">
                        To
                      </span>
                      <input
                        type="date"
                        value={toKey}
                        max={range.todayKey}
                        onChange={(event) => {
                          setToKey(event.target.value);
                          setRangeError("");
                        }}
                        className="block h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-[12px] font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15"
                      />
                    </label>
                  </div>
                  {rangeError ? (
                    <p className="mt-2 text-[11.5px] font-medium text-rose-600" role="alert">
                      {rangeError}
                    </p>
                  ) : null}
                  <button
                    type="button"
                    onClick={applyCustomRange}
                    disabled={pending}
                    className="mt-2.5 inline-flex h-9 w-full items-center justify-center rounded-lg bg-emerald-700 px-3 text-[12.5px] font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
                  >
                    Apply range
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}

          {profileOpen ? (
            <div
              role="menu"
              aria-label="Account menu"
              className="absolute right-0 top-full z-50 mt-2 w-[15rem] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
            >
              <div className="border-b border-slate-100 px-4 py-3">
                <p className="truncate text-[13px] font-semibold text-slate-900">
                  {displayName}
                </p>
                {user?.email ? (
                  <p className="mt-0.5 truncate text-[11.5px] text-slate-500">
                    {user.email}
                  </p>
                ) : null}
              </div>
              <div className="p-1.5">
                <Link
                  href={isDemo ? "/demo/settings" : "/settings"}
                  onClick={() => setProfileOpen(false)}
                  role="menuitem"
                  className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  <Icon name="settings" className="h-4 w-4 text-slate-400" />
                  Settings
                </Link>
                {isDemo ? (
                  <Link
                    href="/"
                    onClick={() => setProfileOpen(false)}
                    role="menuitem"
                    className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium text-rose-600 transition hover:bg-rose-50"
                  >
                    <Icon name="logout" className="h-4 w-4" />
                    Exit demo
                  </Link>
                ) : (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium text-rose-600 transition hover:bg-rose-50 disabled:opacity-60"
                  >
                    <Icon name="logout" className="h-4 w-4" />
                    {loggingOut ? "Logging out..." : "Log out"}
                  </button>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
