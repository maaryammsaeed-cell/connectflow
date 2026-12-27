"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/app/components/icons";
import { AI_MAX_QUESTION_CHARS } from "@/app/lib/aiConstants";
import { RANGE_PRESETS } from "@/app/lib/dashboardRange";
import { initialsOf } from "@/app/lib/inbox";

const SUGGESTIONS = [
  {
    category: "Dashboard",
    icon: "target",
    tone: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    question: "Summarize my dashboard",
  },
  {
    category: "Reminders",
    icon: "bell",
    tone: "bg-amber-50 text-amber-700 ring-amber-100",
    question: "Which reminders are overdue?",
  },
  {
    category: "Leads",
    icon: "users",
    tone: "bg-sky-50 text-sky-700 ring-sky-100",
    question: "Show leads in the New Lead stage",
  },
  {
    category: "Team",
    icon: "award",
    tone: "bg-violet-50 text-violet-700 ring-violet-100",
    question: "Who is my top performer?",
  },
];

const CAPABILITIES = [
  {
    icon: "target",
    tone: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    title: "Dashboard metrics",
    text: "Stats, conversion funnel, messages, and trends",
  },
  {
    icon: "users",
    tone: "bg-sky-50 text-sky-700 ring-sky-100",
    title: "Leads & pipeline",
    text: "Search by name, stage, service, or assignee",
  },
  {
    icon: "bell",
    tone: "bg-amber-50 text-amber-700 ring-amber-100",
    title: "Reminders",
    text: "Overdue, today, upcoming, and completed follow-ups",
  },
  {
    icon: "message",
    tone: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    title: "Conversations",
    text: "Recent WhatsApp messages for any lead",
  },
  {
    icon: "award",
    tone: "bg-violet-50 text-violet-700 ring-violet-100",
    title: "Team performance",
    text: "Top agents, deals won, and conversion rates",
  },
  {
    icon: "info",
    tone: "bg-slate-100 text-slate-600 ring-slate-200",
    title: "Business profile",
    text: "Services, working hours, and team roster",
  },
];

const cardShadow = "shadow-[0_1px_2px_rgba(15,23,42,0.04)]";

export default function AiAssistantView({
  adminName = "Admin",
  businessName = "Your business",
  timeZone = "Asia/Karachi",
  todayLabel = "",
  defaultRange = "7d",
  initialRemaining = null,
  dailyLimit = 10,
  resetLabel = "5:00 AM",
}) {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [remaining, setRemaining] = useState(initialRemaining);
  const [limit, setLimit] = useState(dailyLimit);
  const [range, setRange] = useState(defaultRange);
  const [copiedId, setCopiedId] = useState(null);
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
    setMessages((current) => [...current, message].slice(-10));
  }

  async function ask(text) {
    const value = String(text ?? question)
      .replace(/\s+/g, " ")
      .trim();

    if (!value || loading || value.length > AI_MAX_QUESTION_CHARS) return;

    setQuestion("");
    setCopiedId(null);
    appendMessage({ id: nextId(), role: "user", text: value });
    setLoading(true);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 35000);

    try {
      const response = await fetch("/api/ai/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: value, range }),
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
          text: String(
            data.answer || "I couldn't produce an answer for that question."
          ),
          sources: Array.isArray(data.sources) ? data.sources : [],
        });
      }

      if (typeof data.remaining === "number") setRemaining(data.remaining);
      if (typeof data.dailyLimit === "number") setLimit(data.dailyLimit);
    } catch (error) {
      setQuestion(value);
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

  function handleKeyDown(event) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent?.isComposing
    ) {
      event.preventDefault();
      ask();
    }
  }

  function handleRangeChange(event) {
    const next = event.target.value;
    setRange(next);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("range", next);
      window.history.replaceState(null, "", url);
    } catch {
      // URL sync is a convenience only.
    }
  }

  function clearChat() {
    if (loading) return;
    setMessages([]);
    setCopiedId(null);
  }

  async function copyAnswer(message) {
    if (!message.text) return;
    try {
      await navigator.clipboard.writeText(message.text);
      setCopiedId(message.id);
      setTimeout(() => {
        setCopiedId((current) => (current === message.id ? null : current));
      }, 1600);
    } catch {
      // Clipboard access can be blocked by the browser.
    }
  }

  const hasConversation = messages.length > 0;
  const remainingCount = typeof remaining === "number" ? remaining : null;
  const quotaPct =
    remainingCount === null
      ? 0
      : Math.min(100, Math.round((remainingCount / Math.max(1, limit)) * 100));
  const quotaEmpty = remainingCount === 0;
  const quotaLow = remainingCount !== null && remainingCount > 0 && remainingCount <= 2;

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-slate-50/80">
      <div className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6 lg:px-8">
        {/* Hero */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-admin-sidebar via-admin-sidebar to-admin-sidebar-active px-6 py-7 text-white shadow-[0_18px_45px_-24px_rgba(10,58,42,0.7)] sm:px-8 sm:py-8">
          <div
            className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-white/[0.07] blur-2xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-28 left-1/3 h-56 w-56 rounded-full bg-emerald-300/10 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.15em] text-white/90 ring-1 ring-white/20 backdrop-blur">
                <Icon name="sparkles" className="h-3.5 w-3.5" />
                Admin only · Read-only
              </span>
              <h1 className="mt-4 text-[30px] font-bold leading-tight tracking-tight sm:text-[34px]">
                Ask AI
              </h1>
              <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-white/80">
                Ask questions about {businessName} and get answers from your
                live workspace data — leads, reminders, messages, and team
                performance.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3.5 py-2 text-[12px] font-medium text-white ring-1 ring-white/20 backdrop-blur">
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-300" />
                </span>
                Live data{todayLabel ? ` · ${todayLabel}` : ""}
              </span>
            </div>
          </div>
        </section>

        <div className="mt-5 grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          {/* Chat panel */}
          <section
            aria-label="Ask AI chat"
            className={`flex min-h-[640px] flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white ${cardShadow}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
                  <Icon name="sparkles" className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-[14px] font-semibold leading-tight text-slate-900">
                    Chat
                  </h2>
                  <p className="truncate text-[11px] text-slate-400">
                    Grounded in {businessName}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative">
                  <label htmlFor="ai-range" className="sr-only">
                    Data range for performance questions
                  </label>
                  <select
                    id="ai-range"
                    value={range}
                    onChange={handleRangeChange}
                    disabled={loading}
                    title="Date range used for performance questions"
                    className="h-9 appearance-none rounded-lg border border-slate-200 bg-white pl-3 pr-8 text-[12px] font-medium text-slate-600 outline-none transition hover:bg-slate-50 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {RANGE_PRESETS.map((preset) => (
                      <option key={preset.key} value={preset.key}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                  <Icon
                    name="chevronDown"
                    className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                  />
                </div>

                {hasConversation ? (
                  <button
                    type="button"
                    onClick={clearChat}
                    disabled={loading}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[12px] font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Icon name="close" className="h-3.5 w-3.5" />
                    Clear
                  </button>
                ) : null}
              </div>
            </div>

            <div
              ref={scrollRef}
              className={`flex-1 overflow-y-auto px-4 py-5 sm:px-5 ${
                hasConversation
                  ? "max-h-[580px] min-h-[320px]"
                  : "flex min-h-[420px] items-center justify-center"
              }`}
            >
              {hasConversation ? (
                <div
                  role="log"
                  aria-live="polite"
                  aria-label="AI conversation"
                  className="space-y-4"
                >
                  {messages.map((message) =>
                    message.role === "user" ? (
                      <div key={message.id} className="flex justify-end">
                        <div className="max-w-[88%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-admin-sidebar-active px-4 py-2.5 text-[13px] leading-relaxed text-white shadow-sm sm:max-w-[78%]">
                          {message.text}
                        </div>
                      </div>
                    ) : (
                      <div
                        key={message.id}
                        className="flex items-start gap-2.5"
                      >
                        <span
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-1 ${
                            message.error
                              ? "bg-rose-50 text-rose-600 ring-rose-100"
                              : "bg-emerald-50 text-emerald-700 ring-emerald-100"
                          }`}
                        >
                          <Icon
                            name={message.error ? "alert" : "sparkles"}
                            className="h-4 w-4"
                          />
                        </span>
                        <div className="min-w-0 max-w-[calc(100%-2.5rem)] sm:max-w-[86%]">
                          <div
                            className={`whitespace-pre-wrap break-words rounded-2xl rounded-tl-md border px-4 py-3 text-[13px] leading-relaxed ${
                              message.error
                                ? "border-rose-200 bg-rose-50 text-rose-700"
                                : "border-slate-200 bg-slate-50/80 text-slate-700"
                            }`}
                          >
                            {message.text}
                          </div>

                          {!message.error ? (
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 px-1 text-[10.5px] text-slate-400">
                              {Array.isArray(message.sources) &&
                              message.sources.length > 0 ? (
                                <>
                                  <span className="font-medium text-slate-500">
                                    Based on live data:
                                  </span>
                                  {message.sources.map((source) => (
                                    <span
                                      key={source}
                                      className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200"
                                    >
                                      {source}
                                    </span>
                                  ))}
                                </>
                              ) : null}
                              {message.text ? (
                                <button
                                  type="button"
                                  onClick={() => copyAnswer(message)}
                                  className="ml-auto inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10.5px] font-medium text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                                >
                                  <Icon
                                    name={
                                      copiedId === message.id ? "check" : "copy"
                                    }
                                    className="h-3 w-3"
                                  />
                                  {copiedId === message.id ? "Copied" : "Copy"}
                                </button>
                              ) : null}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    )
                  )}

                  {loading ? (
                    <div className="flex items-start gap-2.5" role="status">
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
                        <Icon name="sparkles" className="h-4 w-4" />
                      </span>
                      <div className="inline-flex items-center gap-2 rounded-2xl rounded-tl-md border border-slate-200 bg-slate-50/80 px-4 py-3 text-[12.5px] font-medium text-slate-500">
                        <span className="flex gap-1" aria-hidden="true">
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500 [animation-delay:-0.2s]" />
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500 [animation-delay:-0.1s]" />
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500" />
                        </span>
                        Checking your workspace data...
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="w-full max-w-2xl text-center">
                  <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
                    <Icon name="sparkles" className="h-7 w-7" />
                  </span>
                  <h2 className="mt-4 text-[19px] font-semibold tracking-tight text-slate-900">
                    How can I help you with {businessName}?
                  </h2>
                  <p className="mx-auto mt-1.5 max-w-md text-[12.5px] leading-relaxed text-slate-500">
                    Ask about leads, reminders, conversations, team
                    performance, or your business profile. Pick a question to
                    get started.
                  </p>

                  <div className="mt-6 grid w-full gap-3 text-left sm:grid-cols-2">
                    {SUGGESTIONS.map((suggestion) => (
                      <button
                        key={suggestion.question}
                        type="button"
                        onClick={() => ask(suggestion.question)}
                        disabled={loading}
                        className="group flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-left transition hover:-translate-y-0.5 hover:border-emerald-300 hover:bg-emerald-50/40 hover:shadow-[0_10px_24px_-18px_rgba(10,58,42,0.45)] focus:outline-none focus:ring-2 focus:ring-emerald-200 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <span
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ring-1 ${suggestion.tone}`}
                        >
                          <Icon
                            name={suggestion.icon}
                            className="h-4 w-4"
                          />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[9.5px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                            {suggestion.category}
                          </span>
                          <span className="mt-0.5 block text-[13px] font-medium leading-snug text-slate-800">
                            {suggestion.question}
                          </span>
                        </span>
                        <Icon
                          name="chevronRight"
                          className="mt-1 h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-emerald-600"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-slate-100 bg-white px-4 pb-4 pt-3 sm:px-5">
              <form onSubmit={handleSubmit}>
                <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-2 transition focus-within:border-admin-sidebar-active focus-within:bg-white focus-within:ring-2 focus-within:ring-emerald-100">
                  <label
                    htmlFor="ai-assistant-question"
                    className="sr-only"
                  >
                    Ask a question about your workspace
                  </label>
                  <textarea
                    id="ai-assistant-question"
                    rows={2}
                    value={question}
                    onChange={(event) => setQuestion(event.target.value)}
                    onKeyDown={handleKeyDown}
                    maxLength={AI_MAX_QUESTION_CHARS}
                    placeholder="Ask about leads, reminders, messages, or team performance..."
                    autoComplete="off"
                    disabled={loading}
                    className="w-full resize-none bg-transparent px-2 pt-1.5 text-[13.5px] leading-relaxed text-slate-900 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed disabled:opacity-60"
                  />

                  <div className="flex items-center justify-between gap-3 px-1.5 pb-0.5 pt-1">
                    <p className="text-[10.5px] text-slate-400">
                      <span className="font-medium text-slate-500">
                        {question.length}
                      </span>
                      /{AI_MAX_QUESTION_CHARS} characters
                      <span className="hidden sm:inline">
                        {" "}
                        · Enter to send, Shift+Enter for a new line
                      </span>
                    </p>
                    <button
                      type="submit"
                      disabled={loading || !question.trim()}
                      className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-admin-sidebar-active px-4 text-[12.5px] font-semibold text-white shadow-sm transition hover:bg-admin-sidebar focus:outline-none focus:ring-2 focus:ring-emerald-200 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Icon name="send" className="h-3.5 w-3.5" />
                      {loading ? "Asking..." : "Ask"}
                    </button>
                  </div>
                </div>
              </form>

              <p className="mt-2.5 flex items-start gap-1.5 px-1 text-[10.5px] leading-relaxed text-slate-400">
                <Icon
                  name="info"
                  className="mt-0.5 h-3 w-3 shrink-0"
                />
                Answers use live data from {businessName}. AI can make
                mistakes, so verify important details.
              </p>
            </div>
          </section>

          {/* Right rail */}
          <aside className="space-y-4 xl:sticky xl:top-20">
            <div
              className={`rounded-2xl border border-slate-200/80 bg-white p-5 ${cardShadow}`}
            >
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Workspace
              </p>
              <div className="mt-3 flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-[12px] font-bold text-white">
                  {initialsOf(businessName)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13.5px] font-semibold text-slate-900">
                    {businessName}
                  </p>
                  <p className="truncate text-[11.5px] text-slate-500">
                    Signed in as {adminName}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-3 py-2 text-[11.5px] font-medium text-emerald-800">
                <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-admin-sidebar-active" />
                </span>
                <span className="min-w-0 truncate">
                  Live data{todayLabel ? ` · ${todayLabel}` : ""}
                </span>
              </div>
            </div>

            <div
              className={`rounded-2xl border border-slate-200/80 bg-white p-5 ${cardShadow}`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                  Daily questions
                </p>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                  <Icon name="clock" className="h-4 w-4" />
                </span>
              </div>

              {remainingCount === null ? (
                <p className="mt-3 text-[13px] text-slate-500">
                  Up to {limit} questions per day.
                </p>
              ) : (
                <>
                  <div className="mt-2 flex items-end justify-between gap-3">
                    <p className="text-[30px] font-bold leading-none tracking-tight text-slate-900">
                      {remainingCount}
                      <span className="ml-1 text-[12px] font-medium text-slate-400">
                        of {limit} left
                      </span>
                    </p>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[10.5px] font-semibold ring-1 ${
                        quotaEmpty
                          ? "bg-rose-50 text-rose-700 ring-rose-100"
                          : quotaLow
                            ? "bg-amber-50 text-amber-700 ring-amber-100"
                            : "bg-emerald-50 text-emerald-700 ring-emerald-100"
                      }`}
                    >
                      {quotaEmpty
                        ? "Limit reached"
                        : quotaLow
                          ? "Almost used"
                          : "Available"}
                    </span>
                  </div>
                  <div
                    className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"
                    role="progressbar"
                    aria-label="Remaining AI questions today"
                    aria-valuemin={0}
                    aria-valuemax={limit}
                    aria-valuenow={remainingCount}
                  >
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        quotaEmpty
                          ? "bg-rose-500"
                          : quotaLow
                            ? "bg-amber-500"
                            : "bg-admin-sidebar-active"
                      }`}
                      style={{ width: `${quotaPct}%` }}
                    />
                  </div>
                </>
              )}

              <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
                Each admin gets {limit} questions per day. Your limit resets at{" "}
                {resetLabel} ({timeZone}).
              </p>
            </div>

            <div
              className={`rounded-2xl border border-slate-200/80 bg-white p-5 ${cardShadow}`}
            >
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                What Ask AI can see
              </p>
              <ul className="mt-3 space-y-3">
                {CAPABILITIES.map((item) => (
                  <li key={item.title} className="flex items-start gap-2.5">
                    <span
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ring-1 ${item.tone}`}
                    >
                      <Icon name={item.icon} className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-semibold leading-snug text-slate-800">
                        {item.title}
                      </p>
                      <p className="text-[11px] leading-snug text-slate-400">
                        {item.text}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 text-[11px] leading-relaxed text-slate-500">
                <Icon
                  name="shield"
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600"
                />
                <span>
                  Private to {businessName}. Read-only — the assistant cannot
                  create, edit, or delete anything.
                </span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
