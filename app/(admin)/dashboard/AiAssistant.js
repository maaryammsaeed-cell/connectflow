"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/app/components/icons";
import {
  AI_DAILY_ADMIN_LIMIT,
  AI_MAX_QUESTION_CHARS,
} from "@/app/lib/aiConstants";

const SUGGESTIONS = [
  "Summarize the dashboard",
  "Which reminders are overdue?",
  "Show leads in the New Lead stage",
  "Who is our top performer?",
];

export default function AiAssistant({ defaultRange = "7d" }) {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [remaining, setRemaining] = useState(null);
  const [dailyLimit, setDailyLimit] = useState(AI_DAILY_ADMIN_LIMIT);
  const idRef = useRef(0);
  const scrollRef = useRef(null);

  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages, loading]);

  function nextId() {
    idRef.current += 1;
    return `ai-msg-${idRef.current}`;
  }

  function appendMessage(message) {
    setMessages((current) => [...current, message].slice(-8));
  }

  async function ask(text) {
    const value = String(text ?? question)
      .replace(/\s+/g, " ")
      .trim();

    if (!value || loading || value.length > AI_MAX_QUESTION_CHARS) return;

    setQuestion("");
    appendMessage({ id: nextId(), role: "user", text: value });
    setLoading(true);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 35000);

    try {
      const response = await fetch("/api/ai/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: value, range: defaultRange }),
        signal: controller.signal,
        cache: "no-store",
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.ok) {
        const errorText =
          typeof data.error === "string" && data.error
            ? data.error
            : response.status === 401
              ? "Your session has expired. Please log in again."
              : "Couldn't get an answer right now. Please try again.";
        appendMessage({
          id: nextId(),
          role: "assistant",
          text: errorText,
          error: true,
        });
      } else {
        appendMessage({
          id: nextId(),
          role: "assistant",
          text: String(data.answer || ""),
          sources: Array.isArray(data.sources) ? data.sources : [],
        });
      }

      if (typeof data.remaining === "number") setRemaining(data.remaining);
      if (typeof data.dailyLimit === "number") setDailyLimit(data.dailyLimit);
    } catch (error) {
      appendMessage({
        id: nextId(),
        role: "assistant",
        text:
          error?.name === "AbortError"
            ? "The AI assistant took too long to respond. Please try again."
            : "Couldn't reach the AI assistant. Check your connection and try again.",
        error: true,
      });
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    ask();
  }

  const hasConversation = messages.length > 0;
  const quotaLabel =
    remaining === null
      ? `Up to ${dailyLimit} questions per day`
      : `${remaining} of ${dailyLimit} questions left today`;

  return (
    <section
      aria-label="Ask AI"
      className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
            <Icon name="sparkles" className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
                Ask AI
              </h2>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700 ring-1 ring-emerald-100">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                  aria-hidden="true"
                />
                Live workspace data
              </span>
            </div>
            <p className="mt-0.5 text-[11.5px] leading-relaxed text-slate-500">
              Ask about leads, reminders, messages, or team performance.
              Read-only and admin only.
            </p>
          </div>
        </div>

        {hasConversation ? (
          <button
            type="button"
            onClick={() => setMessages([])}
            disabled={loading}
            className="shrink-0 rounded-lg px-2 py-1 text-[11.5px] font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Clear chat
          </button>
        ) : null}
      </div>

      <div className="px-5 py-4">
        {hasConversation ? (
          <div
            ref={scrollRef}
            role="log"
            aria-live="polite"
            aria-label="AI conversation"
            className="mb-4 max-h-[22rem] space-y-3 overflow-y-auto pr-1"
          >
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${
                  message.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={
                    message.role === "user"
                      ? "max-w-[92%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-emerald-600 px-3.5 py-2.5 text-[13px] leading-relaxed text-white sm:max-w-[80%]"
                      : `max-w-[92%] whitespace-pre-wrap break-words rounded-2xl rounded-bl-md border px-3.5 py-2.5 text-[13px] leading-relaxed sm:max-w-[85%] ${
                          message.error
                            ? "border-rose-200 bg-rose-50 text-rose-700"
                            : "border-slate-200 bg-slate-50/70 text-slate-700"
                        }`
                  }
                >
                  <p>{message.text}</p>
                  {!message.error &&
                  Array.isArray(message.sources) &&
                  message.sources.length > 0 ? (
                    <p className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-slate-200/70 pt-2 text-[10.5px] font-medium text-slate-500">
                      <span>Based on live data:</span>
                      {message.sources.map((source) => (
                        <span
                          key={source}
                          className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200"
                        >
                          {source}
                        </span>
                      ))}
                    </p>
                  ) : null}
                </div>
              </div>
            ))}

            {loading ? (
              <div className="flex justify-start" role="status">
                <span className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-[12.5px] font-medium text-slate-500">
                  <span className="flex gap-1" aria-hidden="true">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                    <span
                      className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500"
                      style={{ animationDelay: "150ms" }}
                    />
                    <span
                      className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500"
                      style={{ animationDelay: "300ms" }}
                    />
                  </span>
                  Checking your workspace data...
                </span>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="mb-3 flex flex-wrap gap-2">
            {SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                disabled={loading}
                onClick={() => ask(suggestion)}
                className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11.5px] font-medium text-slate-600 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <label htmlFor="ai-assistant-question" className="sr-only">
            Ask a question about your workspace
          </label>
          <div className="relative min-w-0 flex-1">
            <input
              id="ai-assistant-question"
              type="text"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              maxLength={AI_MAX_QUESTION_CHARS}
              placeholder="Ask about leads, reminders, or team performance..."
              autoComplete="off"
              disabled={loading}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 pr-16 text-[13px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 disabled:bg-slate-50 disabled:text-slate-400"
            />
            {question.length > 400 ? (
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10.5px] font-medium text-slate-400">
                {question.length}/{AI_MAX_QUESTION_CHARS}
              </span>
            ) : null}
          </div>
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-[12.5px] font-semibold text-white transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-200 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Icon name="send" className="h-4 w-4" />
            <span>{loading ? "Asking..." : "Ask"}</span>
          </button>
        </form>

        <div className="mt-3 flex flex-col gap-1 text-[10.5px] leading-relaxed text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>
            Answers use live data from this workspace. AI can make mistakes, so
            verify important details.
          </p>
          <p className="shrink-0 font-medium text-slate-500">{quotaLabel}</p>
        </div>
      </div>
    </section>
  );
}
