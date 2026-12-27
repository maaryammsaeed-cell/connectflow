"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import LogoutButton from "./LogoutButton";

const ADMIN_ITEMS = [
  { label: "Dashboard", href: "/dashboard", icon: "dashboard" },
  {
    label: "Ask AI",
    href: "/ai-assistant",
    icon: "sparkles",
    demoHidden: true,
  },
  { label: "Inbox", href: "/inbox", icon: "inbox", badgeKey: "inbox" },
  { label: "Leads", href: "/leads", icon: "users" },
  { label: "Pipeline", href: "/pipeline", icon: "pipeline" },
  { label: "Reminders", href: "/reminders", icon: "bell" },
  { label: "Team", href: "/team", icon: "team" },
    { label: "Automations", href: "/automations", icon: "automation" },
  { label: "Settings", href: "/settings", icon: "settings" },
];

const EMPLOYEE_ITEMS = [
  { label: "My Inbox", href: "/inbox", icon: "inbox", badgeKey: "inbox" },
  { label: "Assigned Leads", href: "/leads", icon: "users" },
  { label: "Contacts", href: "/contacts", icon: "contacts" },
  { label: "Reminders", href: "/reminders", icon: "bell" },
  { label: "Templates", href: "/templates", icon: "templates" },
  { label: "My Profile", href: "/profile", icon: "profile" },
  { label: "Settings", href: "/settings", icon: "settings" },
];

const ICONS = {
  dashboard: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  inbox: "M3 13l3-8h12l3 8v6H3zM3 13h5l1 2h6l1-2h5",
  users:
    "M16 19v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 9a4 4 0 1 0 0-8 4 4 0 0 0 0 8",
  pipeline: "M3 4h18l-7 8v6l-4 2v-8z",
  bell:
    "M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0",
  team:
    "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 0 8 4 4 0 0 0 0-8",
  contacts:
    "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
  templates:
    "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M16 13H8M16 17H8M10 9H8",
  profile:
    "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8",
      automation: "M13 2L3 14h7l-1 8 10-12h-7l1-8z",
  sparkles:
    "M9.94 15.5A2 2 0 0 0 8.5 14.06l-6.14-1.58a.5.5 0 0 1 0-.96L8.5 9.94A2 2 0 0 0 9.94 8.5l1.58-6.14a.5.5 0 0 1 .96 0l1.58 6.14a2 2 0 0 0 1.44 1.44l6.14 1.58a.5.5 0 0 1 0 .96l-6.14 1.58a2 2 0 0 0-1.44 1.44l-1.58 6.14a.5.5 0 0 1-.96 0zM20 3v4M22 5h-4M4 17v2M5 18H3",
  settings:
    "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15H2.9a2 2 0 1 1 0-4H3a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 5.2V5a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 21 12h.1a2 2 0 1 1 0 4H21z",
};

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

export default function AdminSidebar({
  user,
  counts = {},
  basePath = "",
  demoMode = false,
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  function hrefFor(item) {
    if (!basePath) return item.href;
    if (item.href === "/dashboard") return basePath;
    return `${basePath}${item.href}`;
  }

  function isActive(item, href) {
    if (item.href === "/dashboard") {
      return basePath
        ? pathname === basePath
        : pathname === href || pathname.startsWith(`${href}/`);
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  useEffect(() => {
    if (!open) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const isEmployee = user?.role === "employee";
  const items = isEmployee
    ? EMPLOYEE_ITEMS
    : demoMode
      ? ADMIN_ITEMS.filter((item) => !item.demoHidden)
      : ADMIN_ITEMS;

  const nav = (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
      {items.map((item) => {
        const href = hrefFor(item);
        const active = isActive(item, href);
        const badge = item.badgeKey ? counts[item.badgeKey] : 0;

        return (
          <Link
            key={item.href}
            href={href}
            onClick={() => setOpen(false)}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${active
              ? "bg-admin-sidebar-active text-white shadow-sm"
              : "text-admin-sidebar-muted hover:bg-admin-sidebar-hover hover:text-white"
              }`}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-[18px] w-[18px] shrink-0"
              aria-hidden="true"
            >
              <path d={ICONS[item.icon]} />
            </svg>
            <span>{item.label}</span>
            {badge > 0 ? (
              <span className="ml-auto rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                {badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );

  const brand = (
    <div className="flex h-16 shrink-0 items-center gap-3 border-b border-white/10 px-5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-sm font-bold text-white">
        C
      </span>
      <span className="min-w-0 leading-tight">
        <span className="block truncate text-sm font-bold text-white">
          ConnectFlow
        </span>
        <span className="block truncate text-[11px] text-admin-sidebar-muted">
          {user?.businessName || "Your business"}
        </span>
      </span>
    </div>
  );

  const footer = (
    <div className="mt-auto flex items-center gap-3 border-t border-white/10 px-4 py-4">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800">
        {initials(user?.name)}
      </span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block truncate text-sm font-semibold text-white">
          {user?.name || "Admin"}
        </span>
        <span className="block text-[11px] text-admin-sidebar-muted">
          {demoMode ? "Demo visitor" : isEmployee ? "Employee" : "Admin"}
        </span>
      </span>
      {demoMode ? (
        <Link
          href="/"
          title="Exit demo"
          className="rounded-lg border border-white/15 px-2.5 py-1.5 text-[11px] font-semibold text-white/80 transition hover:bg-white/10 hover:text-white"
        >
          Exit
        </Link>
      ) : (
        <LogoutButton />
      )}
    </div>
  );

  return (
    <>
      {/* Mobile: hamburger */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed left-3 top-2.5 z-40 rounded-lg bg-admin-sidebar px-2.5 py-1.5 text-white lg:hidden"
        aria-label="Open menu"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      {/* Desktop sidebar */}
      <aside className="hidden bg-admin-sidebar lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:w-[264px] lg:flex-col">
        {brand}
        {nav}
        {footer}
      </aside>

      {/* Mobile drawer */}
      {open ? (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40 lg:hidden"
            onClick={() => setOpen(false)}
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            className="fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col bg-admin-sidebar lg:hidden"
          >
            {brand}
            {nav}
            {footer}
          </aside>
        </>
      ) : null}
    </>
  );
}
