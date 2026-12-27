"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ErrorAlert,
  FieldError,
  inputClass,
  inputErrorClass,
  labelClass,
} from "@/app/components/ui";
import { AUTOMATION_DAYS } from "@/app/lib/automationDefaults";

const TIMEZONE_OPTIONS = [
  "Asia/Karachi",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Europe/London",
];

const LOG_TYPE_LABELS = {
  welcome: "Welcome message",
  away: "Away message",
  keyword: "Keyword auto-reply",
  assignment: "Lead assignment",
  opt_out: "Customer opt-out",
  automation: "Automation check",
};

const LOG_STATUS_STYLES = {
  sent: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  done: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  failed: "bg-rose-50 text-rose-700 ring-rose-200",
  skipped: "bg-slate-100 text-slate-600 ring-slate-200",
};

function formatLogTime(value, timeZone) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  try {
    return new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: timeZone || "Asia/Karachi",
    }).format(date);
  } catch {
    return date.toLocaleString("en-GB", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  }
}

function fieldIdFor(key) {
  if (key === "timezone") return "automation-timezone";
  if (key === "businessDays") return "automation-days";
  if (key === "open") return "automation-open";
  if (key === "close") return "automation-close";
  if (key === "welcome") return "automation-welcome";
  if (key === "away") return "automation-away";
  if (key === "keywords") return "automation-keywords";
  const keywordMatch = /^keyword_(\d+)_(words|reply)$/.exec(key);
  if (keywordMatch) {
    return `automation-keyword-${keywordMatch[1]}-${keywordMatch[2]}`;
  }
  return "";
}

function focusFirstError(errors) {
  const firstKey = Object.keys(errors || {}).find((key) => errors[key]);
  if (!firstKey) return;
  const id = fieldIdFor(firstKey);
  if (!id) return;

  requestAnimationFrame(() => {
    const element = document.getElementById(id);
    if (!element) return;
    element.scrollIntoView({ behavior: "smooth", block: "center" });
    if (typeof element.focus === "function") {
      element.focus({ preventScroll: true });
    }
  });
}

function Toggle({ checked, onChange, label, hint }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.5 h-4 w-4 cursor-pointer rounded border-slate-300 accent-emerald-600"
      />
      <span>
        <span className="block text-sm font-semibold text-slate-800">
          {label}
        </span>
        {hint ? (
          <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">
            {hint}
          </span>
        ) : null}
      </span>
    </label>
  );
}

function Section({ title, description, children, id }) {
  return (
    <section
      id={id}
      tabIndex={id ? -1 : undefined}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm outline-none"
    >
      <h2 className="text-base font-bold text-slate-900">{title}</h2>
      {description ? (
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          {description}
        </p>
      ) : null}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

export default function AutomationsView({
  initialSettings,
  team = [],
  logs = [],
  whatsappConnected = false,
}) {
  const router = useRouter();
  const [settings, setSettings] = useState(initialSettings);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const latestLog = logs[0] || null;

  useEffect(() => {
    setBannerDismissed(false);
  }, [latestLog?.id]);

  function refreshLogs() {
    startRefresh(() => {
      router.refresh();
    });
  }

  function patch(updater) {
    setSettings((current) =>
      typeof updater === "function" ? updater(current) : { ...current, ...updater }
    );
  }

  function clearFieldErrors(...keys) {
    if (keys.length === 0) return;
    setFieldErrors((current) => {
      let changed = false;
      const next = { ...current };
      for (const key of keys) {
        if (key in next) {
          delete next[key];
          changed = true;
        }
      }
      return changed ? next : current;
    });
  }

  function clearKeywordErrors(index) {
    clearFieldErrors(`keyword_${index}_words`, `keyword_${index}_reply`);
  }

  function clearAllKeywordErrors() {
    setFieldErrors((current) => {
      const next = {};
      let changed = false;
      for (const [key, value] of Object.entries(current)) {
        if (key.startsWith("keyword_")) changed = true;
        else next[key] = value;
      }
      return changed ? next : current;
    });
  }

  function toggleDay(day, checked) {
    patch((current) => {
      const days = new Set(current.businessHours.days || []);
      if (checked) days.add(day);
      else days.delete(day);
      return {
        ...current,
        businessHours: {
          ...current.businessHours,
          days: [...days].sort((a, b) => a - b),
        },
      };
    });
  }

  function updateKeyword(index, partial) {
    patch((current) => ({
      ...current,
      keywords: current.keywords.map((rule, i) =>
        i === index ? { ...rule, ...partial } : rule
      ),
    }));
  }

  function addKeyword() {
    clearAllKeywordErrors();
    patch((current) => ({
      ...current,
      keywords: [
        ...current.keywords,
        {
          _id: "",
          enabled: true,
          name: "",
          keywords: [],
          matchType: "contains",
          replyText: "",
        },
      ],
    }));
  }

  function removeKeyword(index) {
    clearAllKeywordErrors();
    patch((current) => ({
      ...current,
      keywords: current.keywords.filter((_, i) => i !== index),
    }));
  }

  function toggleEmployee(id, checked) {
    patch((current) => {
      const ids = new Set(current.assignment.employeeIds || []);
      if (checked) ids.add(id);
      else ids.delete(id);
      return {
        ...current,
        assignment: { ...current.assignment, employeeIds: [...ids] },
      };
    });
  }

  async function handleSave() {
    setSaving(true);
    setError("");
    setNotice("");
    setFieldErrors({});

    try {
      const res = await fetch("/api/automations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        const nextFieldErrors =
          data.errors && typeof data.errors === "object" ? data.errors : {};
        setFieldErrors(nextFieldErrors);
        setError(
          data.error ||
            (Object.keys(nextFieldErrors).length > 0
              ? "Please fix the highlighted fields."
              : "Unable to save automation settings.")
        );
        focusFirstError(nextFieldErrors);
        return;
      }

      setFieldErrors({});
      setSettings(data.settings);
      setNotice("Automation settings saved.");
      setTimeout(() => setNotice(""), 3500);
    } catch (err) {
      setError(err.message || "Unable to save automation settings.");
    } finally {
      setSaving(false);
    }
  }

  const timezoneOptions = [
    ...new Set([...TIMEZONE_OPTIONS, settings.timezone].filter(Boolean)),
  ];
  const latestLogTone =
    latestLog?.status === "failed"
      ? "border-rose-200 bg-rose-50 text-rose-700"
      : latestLog?.status === "sent" || latestLog?.status === "done"
        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
        : "border-amber-200 bg-amber-50 text-amber-800";

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-slate-100/70">
      <div className="mx-auto max-w-[1000px] space-y-4 px-4 py-5 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-[26px] font-bold leading-tight tracking-tight text-slate-900">
              Automations
            </h1>
            <p className="mt-1 text-[13px] text-slate-500">
              Automatic replies and lead assignment for incoming WhatsApp messages
            </p>
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex h-10 items-center rounded-lg bg-emerald-600 px-5 text-[13px] font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save changes"}
          </button>
        </div>

        {!whatsappConnected ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800">
            WhatsApp is not connected. Settings will be saved, but automatic
            replies will not be sent until you connect WhatsApp under Settings
            &rarr; WhatsApp Integration.
          </div>
        ) : null}

        {latestLog && !bannerDismissed ? (
          <div
            className={`rounded-xl border px-4 py-3 text-xs font-medium ${latestLogTone}`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <span>
                <span className="font-bold">Last automation check:</span>{" "}
                {LOG_TYPE_LABELS[latestLog.type] ||
                  latestLog.type ||
                  "Automation"}{" "}
                — {latestLog.status}
                {latestLog.createdAt
                  ? ` · ${formatLogTime(
                      latestLog.createdAt,
                      settings.timezone
                    )}`
                  : ""}
                {latestLog.detail ? ` · ${latestLog.detail}` : ""}
                {latestLog.error ? ` · Error code: ${latestLog.error}` : ""}
              </span>
              <span className="flex shrink-0 items-center gap-3">
                <button
                  type="button"
                  onClick={refreshLogs}
                  disabled={refreshing}
                  className="underline underline-offset-2 disabled:opacity-60"
                >
                  {refreshing ? "Refreshing..." : "Refresh"}
                </button>
                <button
                  type="button"
                  onClick={() => setBannerDismissed(true)}
                  className="underline underline-offset-2"
                >
                  Dismiss
                </button>
              </span>
            </div>
          </div>
        ) : null}

        {error ? <ErrorAlert>{error}</ErrorAlert> : null}
        {notice ? (
          <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">
            {notice}
          </p>
        ) : null}

        <Section
          title="Automation master switch"
          description="When turned on, all enabled rules below will run automatically."
        >
          <Toggle
            checked={settings.enabled}
            onChange={(checked) => patch({ enabled: checked })}
            label="Enable automations"
            hint="Automatic replies and assignment for incoming customer messages."
          />
        </Section>

        <Section
          title="Welcome message"
          description="Send a one-time welcome reply to a new customer's first message."
        >
          <Toggle
            checked={settings.welcome.enabled}
            onChange={(checked) =>
              patch({
                welcome: { ...settings.welcome, enabled: checked },
              })
            }
            label="Send welcome message"
          />
          <textarea
            id="automation-welcome"
            rows={3}
            value={settings.welcome.text}
            onChange={(event) => {
              clearFieldErrors("welcome");
              patch({
                welcome: { ...settings.welcome, text: event.target.value },
              });
            }}
            maxLength={1000}
            placeholder="Welcome to our clinic! How can we help you today?"
            className={`${
              fieldErrors.welcome ? inputErrorClass : inputClass
            } resize-none`}
            aria-invalid={Boolean(fieldErrors.welcome) || undefined}
          />
          <FieldError>{fieldErrors.welcome}</FieldError>
        </Section>

        <Section
          title="Away message & business hours"
          description="Send an away reply outside business hours (subject to cooldown)."
        >
          <Toggle
            checked={settings.away.enabled}
            onChange={(checked) =>
              patch({ away: { ...settings.away, enabled: checked } })
            }
            label="Send away message outside business hours"
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="automation-timezone" className={labelClass}>
                Timezone
              </label>
              <select
                id="automation-timezone"
                value={settings.timezone}
                onChange={(event) => {
                  clearFieldErrors("timezone");
                  patch({ timezone: event.target.value });
                }}
                className={
                  fieldErrors.timezone ? inputErrorClass : inputClass
                }
                aria-invalid={Boolean(fieldErrors.timezone) || undefined}
              >
                {timezoneOptions.map((zone) => (
                  <option key={zone} value={zone}>
                    {zone === "Asia/Karachi"
                      ? "Asia/Karachi (Lahore)"
                      : zone}
                  </option>
                ))}
              </select>
              <FieldError>{fieldErrors.timezone}</FieldError>
            </div>
            <div>
              <label className={labelClass}>Away cooldown (hours)</label>
              <input
                type="number"
                min="1"
                max="72"
                value={settings.away.cooldownHours}
                onChange={(event) =>
                  patch({
                    away: {
                      ...settings.away,
                      cooldownHours: Number(event.target.value),
                    },
                  })
                }
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="automation-open" className={labelClass}>
                Open time
              </label>
              <input
                id="automation-open"
                type="time"
                value={settings.businessHours.open}
                onChange={(event) => {
                  clearFieldErrors("open", "close");
                  patch({
                    businessHours: {
                      ...settings.businessHours,
                      open: event.target.value,
                    },
                  });
                }}
                className={fieldErrors.open ? inputErrorClass : inputClass}
                aria-invalid={Boolean(fieldErrors.open) || undefined}
              />
              <FieldError>{fieldErrors.open}</FieldError>
            </div>
            <div>
              <label htmlFor="automation-close" className={labelClass}>
                Close time
              </label>
              <input
                id="automation-close"
                type="time"
                value={settings.businessHours.close}
                onChange={(event) => {
                  clearFieldErrors("open", "close");
                  patch({
                    businessHours: {
                      ...settings.businessHours,
                      close: event.target.value,
                    },
                  });
                }}
                className={fieldErrors.close ? inputErrorClass : inputClass}
                aria-invalid={Boolean(fieldErrors.close) || undefined}
              />
              <FieldError>{fieldErrors.close}</FieldError>
            </div>
          </div>

          <div
            id="automation-days"
            tabIndex={-1}
            className={`rounded-xl outline-none ${
              fieldErrors.businessDays ? "ring-1 ring-red-300" : ""
            }`}
          >
            <label className={labelClass}>Working days</label>
            <div className="flex flex-wrap gap-2">
              {AUTOMATION_DAYS.map((day) => {
                const active = settings.businessHours.days.includes(day.value);
                return (
                  <label
                    key={day.value}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={(event) => {
                        clearFieldErrors("businessDays");
                        toggleDay(day.value, event.target.checked);
                      }}
                      className="h-3.5 w-3.5 accent-emerald-600"
                    />
                    {day.label}
                  </label>
                );
              })}
            </div>
            <FieldError>{fieldErrors.businessDays}</FieldError>
          </div>

          <div>
            <label htmlFor="automation-away" className={labelClass}>
              Away message text
            </label>
            <textarea
              id="automation-away"
              rows={3}
              value={settings.away.text}
              onChange={(event) => {
                clearFieldErrors("away");
                patch({
                  away: { ...settings.away, text: event.target.value },
                });
              }}
              maxLength={1000}
              placeholder="Thank you for reaching out! We are currently closed. Working hours: Mon-Sat, 10:00 AM - 6:00 PM. We will reply next business day."
              className={`${
                fieldErrors.away ? inputErrorClass : inputClass
              } resize-none`}
              aria-invalid={Boolean(fieldErrors.away) || undefined}
            />
            <FieldError>{fieldErrors.away}</FieldError>
          </div>
        </Section>

        <Section
          id="automation-keywords"
          title="Keyword auto-reply"
          description="Automatically reply when a customer's message matches specific keywords. Only runs during business hours."
        >
          {settings.keywords.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center text-xs text-slate-500">
              No keyword rules configured yet.
            </p>
          ) : (
            <div className="space-y-3">
              {settings.keywords.map((rule, index) => {
                const wordsError = fieldErrors[`keyword_${index}_words`];
                const replyError = fieldErrors[`keyword_${index}_reply`];
                const hasRuleError = Boolean(wordsError || replyError);

                return (
                <div
                  key={rule._id || index}
                  className={`rounded-xl border p-4 ${
                    hasRuleError
                      ? "border-red-300 bg-red-50/40"
                      : "border-slate-200 bg-slate-50/60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={rule.enabled !== false}
                        onChange={(event) => {
                          clearKeywordErrors(index);
                          updateKeyword(index, {
                            enabled: event.target.checked,
                          });
                        }}
                        className="h-4 w-4 accent-emerald-600"
                      />
                      Rule {index + 1}
                    </label>
                    <button
                      type="button"
                      onClick={() => removeKeyword(index)}
                      className="text-xs font-semibold text-rose-600 transition hover:text-rose-700"
                    >
                      Remove
                    </button>
                  </div>

                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className={labelClass}>Rule name</label>
                      <input
                        type="text"
                        value={rule.name}
                        onChange={(event) =>
                          updateKeyword(index, { name: event.target.value })
                        }
                        placeholder="Appointment"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Match type</label>
                      <select
                        value={rule.matchType}
                        onChange={(event) =>
                          updateKeyword(index, {
                            matchType: event.target.value,
                          })
                        }
                        className={inputClass}
                      >
                        <option value="contains">Contains (anywhere in message)</option>
                        <option value="exact">Exact match (entire message)</option>
                      </select>
                    </div>
                  </div>

                  <div className="mt-3">
                    <label
                      htmlFor={`automation-keyword-${index}-words`}
                      className={labelClass}
                    >
                      Keywords (comma-separated)
                    </label>
                    <input
                      id={`automation-keyword-${index}-words`}
                      type="text"
                      value={(rule.keywords || []).join(",")}
                      onChange={(event) => {
                        clearFieldErrors(`keyword_${index}_words`);
                        updateKeyword(index, {
                          keywords: event.target.value.split(","),
                        });
                      }}
                      placeholder="appointment,booking,schedule visit"
                      className={wordsError ? inputErrorClass : inputClass}
                      aria-invalid={Boolean(wordsError) || undefined}
                    />
                    <FieldError>{wordsError}</FieldError>
                  </div>

                  <div className="mt-3">
                    <label
                      htmlFor={`automation-keyword-${index}-reply`}
                      className={labelClass}
                    >
                      Auto-reply text
                    </label>
                    <textarea
                      id={`automation-keyword-${index}-reply`}
                      rows={2}
                      value={rule.replyText}
                      onChange={(event) => {
                        clearFieldErrors(`keyword_${index}_reply`);
                        updateKeyword(index, { replyText: event.target.value });
                      }}
                      maxLength={1000}
                      placeholder="To book an appointment, please reply with your full name and preferred day."
                      className={`${
                        replyError ? inputErrorClass : inputClass
                      } resize-none`}
                      aria-invalid={Boolean(replyError) || undefined}
                    />
                    <FieldError>{replyError}</FieldError>
                  </div>
                </div>
                );
              })}
            </div>
          )}

          <FieldError>{fieldErrors.keywords}</FieldError>

          <button
            type="button"
            onClick={addKeyword}
            className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            + Add keyword rule
          </button>
        </Section>

        <Section
          title="Lead assignment"
          description="Automatically assign new incoming customer conversations to selected team members."
        >
          <Toggle
            checked={settings.assignment.enabled}
            onChange={(checked) =>
              patch({
                assignment: { ...settings.assignment, enabled: checked },
              })
            }
            label="Auto-assign new conversations (round robin)"
          />

          {team.length === 0 ? (
            <p className="text-xs text-slate-500">
              No team members found.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {team.map((member) => {
                const active = settings.assignment.employeeIds.includes(
                  String(member.id)
                );
                return (
                  <label
                    key={member.id}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                      active
                        ? "border-emerald-400 bg-emerald-50 text-emerald-800"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={(event) =>
                        toggleEmployee(String(member.id), event.target.checked)
                      }
                      className="h-4 w-4 accent-emerald-600"
                    />
                    {member.name}
                  </label>
                );
              })}
            </div>
          )}
        </Section>

        <Section
          id="automation-logs"
          title="Recent automation activity"
          description="Last 20 automation events. Failed entries par reason bhi dikhta hai."
        >
          <div className="flex justify-end">
            <button
              type="button"
              onClick={refreshLogs}
              disabled={refreshing}
              className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            >
              {refreshing ? "Refreshing..." : "Refresh logs"}
            </button>
          </div>

          {logs.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center text-xs text-slate-500">
              No automation activity yet. Test message bhejne ke baad yahan
              log dikhega.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
              {logs.map((log) => {
                const statusStyle =
                  LOG_STATUS_STYLES[log.status] ||
                  "bg-slate-100 text-slate-600 ring-slate-200";
                return (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-start justify-between gap-2 px-4 py-3 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-800">
                          {LOG_TYPE_LABELS[log.type] || log.type || "Automation"}
                        </span>
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ring-1 ${statusStyle}`}
                        >
                          {log.status || "unknown"}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {formatLogTime(log.createdAt, settings.timezone)}
                        </span>
                      </div>
                      {log.detail ? (
                        <p className="mt-1 break-words leading-relaxed text-slate-600">
                          {log.detail}
                        </p>
                      ) : null}
                      {log.error ? (
                        <p className="mt-0.5 text-[11px] text-rose-500">
                          Error code: {log.error}
                        </p>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Section>
      </div>
    </div>
  );
}