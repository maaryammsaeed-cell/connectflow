"use client";

import { usePathname } from "next/navigation";
import NotificationsBell from "./NotificationsBell";

// Admin top bar for every workspace page. The dashboard renders its own
// welcome header, so this bar stays out of the way there.
export default function AdminTopbar({
  notifications = [],
  unread = 0,
  canPush = false,
}) {
  const pathname = usePathname();
  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) {
    return null;
  }

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center bg-emerald-700 pl-14 pr-4 lg:pl-4">
      <div className="flex w-full items-center justify-between gap-3">
        <p className="hidden text-[11px] font-semibold uppercase tracking-[0.18em] text-white/90 sm:block">
          Business Admin Panel (Admin View)
        </p>
        <div className="ml-auto flex items-center gap-2">
          <NotificationsBell
            initialNotifications={notifications}
            initialUnread={unread}
            canPush={canPush}
          />
        </div>
      </div>
    </header>
  );
}
