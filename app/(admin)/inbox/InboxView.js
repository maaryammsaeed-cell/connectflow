
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import InboxChat from "./InboxChat";
import InboxContactPanel from "./InboxContactPanel";
import {
  INBOX_FILTERS,
  formatListTime,
  initialsOf,
  stageStyle,
} from "@/app/lib/inbox";

function WhatsAppIcon({ className = "h-6 w-6" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M12.04 2c-5.5 0-9.96 4.46-9.96 9.96 0 1.76.46 3.45 1.32 4.95L2 22l5.23-1.37a9.9 9.9 0 0 0 4.8 1.23h.01c5.5 0 9.96-4.46 9.96-9.96S17.54 2 12.04 2zm0 18.13h-.01a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-3.1.81.83-3.02-.2-.31a8.15 8.15 0 0 1-1.25-4.35c0-4.52 3.68-8.2 8.21-8.2 2.19 0 4.25.86 5.8 2.41a8.15 8.15 0 0 1 2.4 5.8c0 4.53-3.68 8.19-8.2 8.19zm4.5-6.13c-.25-.13-1.46-.72-1.69-.8-.23-.09-.4-.13-.56.12-.17.25-.65.8-.8.97-.14.16-.29.18-.54.06-.25-.13-1.05-.39-2-1.23-.74-.66-1.24-1.48-1.38-1.73-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.14.16-.25.25-.41.08-.17.04-.31-.02-.43-.06-.13-.56-1.35-.77-1.85-.2-.48-.41-.42-.56-.42h-.48c-.16 0-.43.06-.65.31-.23.25-.86.84-.86 2.05s.88 2.38 1 2.54c.13.17 1.73 2.64 4.2 3.7.59.25 1.05.4 1.4.51.59.19 1.13.16 1.56.1.47-.07 1.46-.6 1.66-1.18.21-.58.21-1.08.15-1.18-.06-.11-.23-.17-.48-.29z" />
    </svg>
  );
}

function ConnectCard({ businessName }) {
  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center">

        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
          <WhatsAppIcon className="h-7 w-7" />
        </span>

        <h2 className="mt-5 text-lg font-semibold text-slate-900">
          WhatsApp is not connected
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Once you connect {businessName}&apos;s WhatsApp Business account,
          customer messages will appear here, and you can reply
          directly from this inbox.
        </p>

        <button
          type="button"
          disabled
          title="WhatsApp integration is currently under development"
          className="mt-6 inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white opacity-60"
        >
          <WhatsAppIcon className="h-4 w-4" />
          Connect WhatsApp — Coming Soon
        </button>

        <p className="mt-3 text-xs text-slate-400">
          This inbox will become available automatically once connected.
        </p>
      </div>
    </div>
  );
}

export default function InboxView({
  conversations,
  selected,
  whatsappConnected,
  businessName,
  ownerName,
  team = [],
  isAdmin = true,
}) {
  const router = useRouter();
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");

  // Naye incoming WhatsApp messages bina manual reload ke dikhein
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };

    const timer = setInterval(refresh, 5000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);

    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);

  // Admin khud assign nahi ho sakta, is liye "Mine" tab sirf employees ke liye
  const filters = isAdmin
    ? INBOX_FILTERS.filter((tab) => tab.key !== "mine")
    : INBOX_FILTERS.filter(
        (tab) => tab.key !== "unassigned" && tab.key !== "mine"
      );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return conversations
      .filter((item) => {
        if (filter === "resolved") {
          return item.status === "resolved";
        }

        if (item.status === "resolved") {
          return false;
        }

        if (filter === "unread") {
          return item.unreadCount > 0;
        }

        if (filter === "mine") {
          return (
            Boolean(item.assignedTo) &&
            item.assignedTo === ownerName
          );
        }

        if (filter === "unassigned") {
          return !item.assignedTo;
        }

        return true;
      })
      .filter((item) => {
        if (!q) return true;

        return (
          String(item.customerName || "")
            .toLowerCase()
            .includes(q) ||
          String(item.customerPhone || "").includes(q)
        );
      });
  }, [conversations, filter, query, ownerName]);

  return (
    <div className="flex h-[calc(100vh-3.5rem)] overflow-hidden">

      {/* Conversation List */}
      <section className="flex w-[320px] shrink-0 flex-col border-r border-slate-200 bg-white sm:w-[340px]">

        {!isAdmin ? (
          <div className="border-b border-slate-100 px-4 pb-3 pt-4">
            <h1 className="text-lg font-bold leading-tight tracking-tight text-slate-900">
              My Inbox
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Assigned conversations
            </p>
          </div>
        ) : null}

        <div className="border-b border-slate-100 px-4 pb-3 pt-4">

          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search chat or phone number..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white"
          />

          <div className="mt-3 flex flex-wrap gap-1.5">
            {filters.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  filter === tab.key
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">

          {filtered.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm leading-relaxed text-slate-400">
              {conversations.length === 0
                ? isAdmin
                  ? "No conversations yet. New WhatsApp messages will appear here automatically."
                  : "No assigned conversations yet. Once an admin assigns you a conversation, it will appear here."
                : "No chats found for this filter."}
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">

              {filtered.map((item) => {
                const active =
                  selected?.conversation?._id === item._id;

                return (
                  <li key={item._id}>
                    <Link
                      href={`/inbox?c=${item._id}`}
                      className={`block px-4 py-3 transition ${
                        active
                          ? "bg-emerald-50"
                          : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex gap-3">

                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">
                          {initialsOf(item.customerName)}
                        </span>

                        <div className="min-w-0 flex-1">

                          <div className="flex items-baseline justify-between gap-2">

                            <p className="truncate text-sm font-semibold text-slate-900">
                              {item.customerName || item.customerPhone}
                            </p>

                            <span className="shrink-0 text-[11px] text-slate-400">
                              {formatListTime(
                                item.lastMessageAt || item.updatedAt
                              )}
                            </span>

                          </div>

                          <div className="mt-0.5 flex items-center justify-between gap-2">

                            <p className="truncate text-xs text-slate-500">
                              {item.lastMessage || "No messages yet"}
                            </p>

                            {item.unreadCount > 0 ? (
                              <span className="shrink-0 rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                {item.unreadCount}
                              </span>
                            ) : null}

                          </div>

                          {item.stage ? (
                            <span
                              className={`mt-1.5 inline-flex rounded-md px-1.5 py-0.5 text-[10px] font-semibold ring-1 ${stageStyle(
                                item.stage
                              )}`}
                            >
                              {item.stage}
                            </span>
                          ) : null}

                        </div>
                      </div>
                    </Link>
                  </li>
                );
              })}

            </ul>
          )}

        </div>
      </section>

      {/* Chat Area */}
      <section className="flex min-w-0 flex-1 flex-col bg-slate-50">

        {selected ? (
          <InboxChat
            conversation={selected.conversation}
            messages={selected.messages}
            whatsappConnected={whatsappConnected}
            ownerName={ownerName}
            team={team}
            canAssign={isAdmin}
          />
        ) : !whatsappConnected ? (
          <ConnectCard businessName={businessName} />
        ) : (
          <div className="flex flex-1 items-center justify-center p-6">
            <p className="text-sm text-slate-500">
              Select a conversation from the left to view messages.
            </p>
          </div>
        )}

      </section>

      {/* Contact Panel */}
      {selected ? (
        <InboxContactPanel
          conversation={selected.conversation}
          canDelete={isAdmin}
        />
      ) : null}

    </div>
  );
}
