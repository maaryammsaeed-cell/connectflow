"use client";

import { useState } from "react";
import { ErrorAlert, inputClass, labelClass } from "@/app/components/ui";
import { AUTOMATION_DAYS } from "@/app/lib/automationDefaults";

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

function Section({ title, description, children }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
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
  whatsappConnected = false,
}) {
  const [settings, setSettings] = useState(initialSettings);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  function patch(updater) {
    setSettings((current) =>
      typeof updater === "function" ? updater(current) : { ...current, ...updater }
    );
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

    try {
      const res = await fetch("/api/automations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        const details = data.errors
          ? Object.values(data.errors).filter(Boolean).join(" ")
          : "";
        throw new Error(
          [data.error || "Unable to save automation settings.", details]
            .filter(Boolean)
            .join(" ")
        );
      }

      setSettings(data.settings);
      setNotice("Automation settings saved.");
      setTimeout(() => setNotice(""), 3500);
    } catch (err) {
      setError(err.message || "Unable to save automation settings.");
    } finally {
      setSaving(false);
    }
  }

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
            rows={3}
            value={settings.welcome.text}
            onChange={(event) =>
              patch({
                welcome: { ...settings.welcome, text: event.target.value },
              })
            }
            maxLength={1000}
            placeholder="Welcome to our clinic! How can we help you today?"
            className={`${inputClass} resize-none`}
          />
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
              <label className={labelClass}>Timezone</label>
              <input
                type="text"
                value={settings.timezone}
                onChange={(event) => patch({ timezone: event.target.value })}
                placeholder="Asia/Karachi"
                className={inputClass}
              />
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
              <label className={labelClass}>Open time</label>
              <input
                type="time"
                value={settings.businessHours.open}
                onChange={(event) =>
                  patch({
                    businessHours: {
                      ...settings.businessHours,
                      open: event.target.value,
                    },
                  })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Close time</label>
              <input
                type="time"
                value={settings.businessHours.close}
                onChange={(event) =>
                  patch({
                    businessHours: {
                      ...settings.businessHours,
                      close: event.target.value,
                    },
                  })
                }
                className={inputClass}
              />
            </div>
          </div>

          <div>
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
                      onChange={(event) =>
                        toggleDay(day.value, event.target.checked)
                      }
                      className="h-3.5 w-3.5 accent-emerald-600"
                    />
                    {day.label}
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label className={labelClass}>Away message text</label>
            <textarea
              rows={3}
              value={settings.away.text}
              onChange={(event) =>
                patch({
                  away: { ...settings.away, text: event.target.value },
                })
              }
              maxLength={1000}
              placeholder="Thank you for reaching out! We are currently closed. Working hours: Mon-Sat, 10:00 AM - 6:00 PM. We will reply next business day."
              className={`${inputClass} resize-none`}
            />
          </div>
        </Section>

        <Section
          title="Keyword auto-reply"
          description="Automatically reply when a customer's message matches specific keywords. Only runs during business hours."
        >
          {settings.keywords.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center text-xs text-slate-500">
              No keyword rules configured yet.
            </p>
          ) : (
            <div className="space-y-3">
              {settings.keywords.map((rule, index) => (
                <div
                  key={rule._id || index}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={rule.enabled !== false}
                        onChange={(event) =>
                          updateKeyword(index, {
                            enabled: event.target.checked,
                          })
                        }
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
                    <label className={labelClass}>
                      Keywords (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={(rule.keywords || []).join(",")}
                      onChange={(event) =>
                        updateKeyword(index, {
                          keywords: event.target.value.split(","),
                        })
                      }
                      placeholder="appointment,booking,schedule visit"
                      className={inputClass}
                    />
                  </div>

                  <div className="mt-3">
                    <label className={labelClass}>Auto-reply text</label>
                    <textarea
                      rows={2}
                      value={rule.replyText}
                      onChange={(event) =>
                        updateKeyword(index, { replyText: event.target.value })
                      }
                      maxLength={1000}
                      placeholder="To book an appointment, please reply with your full name and preferred day."
                      className={`${inputClass} resize-none`}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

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
      </div>
    </div>
  );
}