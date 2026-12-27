import Link from "next/link";
import { Icon } from "@/app/components/icons";
import { buildDemoConversations } from "@/app/lib/demoDashboard";

export const metadata = {
  title: "Demo Inbox — ConnectFlow",
};

const STAGE_STYLES = {
  "New Lead": "bg-sky-50 text-sky-700",
  Contacted: "bg-indigo-50 text-indigo-700",
  Interested: "bg-amber-50 text-amber-700",
  "Appointment Set": "bg-violet-50 text-violet-700",
  "Follow-up": "bg-teal-50 text-teal-700",
  Won: "bg-emerald-50 text-emerald-700",
  Lost: "bg-slate-100 text-slate-600",
};

function initials(name = "") {
  return (
    String(name)
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase() || "C"
  );
}

function timeLabel(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Karachi",
  }).format(date);
}

export default async function DemoInboxPage({ searchParams }) {
  const params = (await searchParams) || {};
  const now = new Date();
  const conversations = buildDemoConversations(now);
  const selectedId = typeof params.c === "string" ? params.c : "";
  const selected =
    conversations.find((item) => item.id === selectedId) || conversations[0];

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-700">
            Shared Inbox
          </p>
          <h1 className="mt-1 text-[22px] font-bold tracking-tight text-slate-900">
            Inbox
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Sample WhatsApp conversations across your team.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-[11.5px] font-semibold text-emerald-700">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          WhatsApp connected · Demo data
        </span>
      </div>

      <div className="grid min-h-[620px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] lg:grid-cols-[330px_minmax(0,1fr)]">
        <aside className="flex flex-col border-b border-slate-200 lg:border-b-0 lg:border-r">
          <div className="border-b border-slate-100 p-3">
            <div className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 text-[12.5px] text-slate-400">
              <Icon name="info" className="h-4 w-4" />
              Search is disabled in demo mode
            </div>
          </div>
          <div className="max-h-[560px] flex-1 divide-y divide-slate-100 overflow-y-auto">
            {conversations.map((conversation) => {
              const active = conversation.id === selected?.id;
              return (
                <Link
                  key={conversation.id}
                  href={`/demo/inbox?c=${conversation.id}`}
                  className={`block px-4 py-3 transition ${
                    active ? "bg-emerald-50/70" : "hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[12px] font-bold text-emerald-700">
                      {initials(conversation.customerName)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-[13px] font-semibold text-slate-800">
                          {conversation.customerName}
                        </p>
                        <span className="shrink-0 text-[10.5px] text-slate-400">
                          {timeLabel(conversation.lastMessageAt)}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11.5px] text-slate-500">
                        {conversation.lastMessage}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            STAGE_STYLES[conversation.stage] ||
                            STAGE_STYLES["New Lead"]
                          }`}
                        >
                          {conversation.stage}
                        </span>
                        {conversation.unreadCount > 0 ? (
                          <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-600 px-1 text-[10px] font-bold text-white">
                            {conversation.unreadCount}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </aside>

        <section className="flex min-w-0 flex-col">
          {selected ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[12px] font-bold text-emerald-700">
                    {initials(selected.customerName)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-semibold text-slate-900">
                      {selected.customerName}
                    </p>
                    <p className="truncate text-[11.5px] text-slate-500">
                      {selected.customerPhone}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-[10.5px] font-semibold ${
                      STAGE_STYLES[selected.stage] || STAGE_STYLES["New Lead"]
                    }`}
                  >
                    {selected.stage}
                  </span>
                  <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-[10.5px] font-semibold text-slate-600">
                    {selected.assignedTo || "Unassigned"}
                  </span>
                </div>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/60 p-5">
                {selected.messages.map((message) => {
                  const outbound = message.direction === "out";
                  return (
                    <div
                      key={message.id}
                      className={`flex ${outbound ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-[12.5px] leading-relaxed shadow-sm ${
                          outbound
                            ? "rounded-br-md bg-emerald-600 text-white"
                            : "rounded-bl-md border border-slate-200 bg-white text-slate-700"
                        }`}
                      >
                        <p>{message.body}</p>
                        <p
                          className={`mt-1 text-[10px] ${
                            outbound ? "text-emerald-100" : "text-slate-400"
                          }`}
                        >
                          {timeLabel(message.at)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-slate-200 p-4">
                <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <input
                    type="text"
                    disabled
                    value=""
                    placeholder="Messaging is disabled in demo mode"
                    className="min-w-0 flex-1 cursor-not-allowed bg-transparent text-[12.5px] text-slate-400 outline-none"
                  />
                  <button
                    type="button"
                    disabled
                    className="cursor-not-allowed rounded-lg bg-emerald-600 px-3 py-1.5 text-[11.5px] font-semibold text-white opacity-60"
                  >
                    Send
                  </button>
                </div>
              </div>
            </>
          ) : null}
        </section>
      </div>
    </div>
  );
}
