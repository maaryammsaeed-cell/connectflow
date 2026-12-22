"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { formatClock, initialsOf, stageStyle } from "@/app/lib/inbox";

export default function InboxChat({
  conversation,
  messages,
  whatsappConnected,
  ownerName,
  team = [],
  canAssign = true,
}) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [assigned, setAssigned] = useState(conversation.assignedTo || "");
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, conversation._id]);

  useEffect(() => {
    setAssigned(conversation.assignedTo || "");
    setError("");
    setText("");
  }, [conversation._id, conversation.assignedTo]);

  async function patchConversation(payload) {
    const res = await fetch(`/api/inbox/${conversation._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Unable to save changes.");
  }

  async function handleAssign(event) {
    const value = event.target.value;
    setAssigned(value);
    setError("");
    try {
      await patchConversation({ assignedTo: value });
      router.refresh();
    } catch (err) {
      setError(err.message);
    }
  }

  async function sendMessage(event) {
    event.preventDefault();
    const body = text.trim();
    if (!body || sending) return;

    setSending(true);
    setError("");

    try {
      const res = await fetch(`/api/inbox/${conversation._id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Unable to send message.");

      setText("");
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage(event);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Chat header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800">
            {initialsOf(conversation.customerName)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">
              {conversation.customerName || conversation.customerPhone}
            </p>
            <p className="flex items-center gap-1.5 truncate text-xs text-slate-500">
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                  whatsappConnected ? "bg-emerald-500" : "bg-slate-300"
                }`}
              />
              {conversation.customerPhone}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {conversation.stage ? (
            <span
              className={`hidden rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 sm:inline-flex ${stageStyle(
                conversation.stage
              )}`}
            >
              {conversation.stage}
            </span>
          ) : null}

          {canAssign ? (
            <label className="flex items-center gap-1.5 text-xs text-slate-500">
              Assign to
              <select
                value={assigned}
                onChange={handleAssign}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-emerald-400"
              >
                <option value="">Unassigned</option>
                {[
                  ...new Set([
                    ...team.filter(Boolean),
                    ...(assigned ? [assigned] : []),
                    ...(ownerName ? [ownerName] : []),
                  ]),
                ].map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600">
              Assigned to {conversation.assignedTo || ownerName || "you"}
            </span>
          )}
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-5 py-6">
        {messages.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-400">
            There are no messages right now.
          </p>
        ) : (
          <ul className="space-y-3">
            {messages.map((msg) => {
              const out = msg.direction === "out";

              return (
                <li
                  key={msg._id}
                  className={`flex ${out ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed sm:max-w-[70%] ${
                      out
                        ? "bg-emerald-100 text-emerald-950"
                        : "bg-white text-slate-700 ring-1 ring-slate-200"
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">{msg.body}</p>
                    <p
                      className={`mt-1 text-[10px] ${
                        out
                          ? "text-right text-emerald-700/70"
                          : "text-slate-400"
                      }`}
                    >
                      {formatClock(msg.createdAt)}
                      {out && msg.status === "queued" ? " · queued" : ""}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={sendMessage}
        className="border-t border-slate-200 bg-white p-4"
      >
        {error ? (
          <p className="mb-2 text-xs font-medium text-rose-600">{error}</p>
        ) : null}

        <div className="flex items-end gap-3">
          <textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            disabled={!whatsappConnected || sending}
            placeholder={
              whatsappConnected
                ? "Type a message..."
                : "Connect WhatsApp to reply to this conversation."
            }
            className="min-h-[44px] flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white disabled:cursor-not-allowed disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!whatsappConnected || sending || !text.trim()}
            className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {sending ? "Sending..." : "Send"}
          </button>
        </div>
      </form>
    </div>
  );
}