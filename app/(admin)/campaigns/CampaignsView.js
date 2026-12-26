"use client";

import { useEffect, useState } from "react";

export default function CampaignsView() {
    const [campaigns, setCampaigns] = useState([]);
    const [contacts, setContacts] = useState([]);
    const [tags, setTags] = useState([]);
    const [templates, setTemplates] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Create Modal state
    const [showCreate, setShowCreate] = useState(false);
    const [name, setName] = useState("");
    const [targetMode, setTargetMode] = useState("contacts");
    const [selectedTags, setSelectedTags] = useState([]);
    const [selectedContactIds, setSelectedContactIds] = useState([]);
    const [selectedTemplate, setSelectedTemplate] = useState("");
    const [templateParams, setTemplateParams] = useState([]);
    const [scheduleType, setScheduleType] = useState("now");
    const [scheduledAt, setScheduledAt] = useState("");
    const [throttleMs, setThrottleMs] = useState(1500);
    const [submitting, setSubmitting] = useState(false);

    // Delivery Report Modal state
    const [report, setReport] = useState(null);

    async function loadAll() {
        setLoading(true);
        setError("");
        try {
            const [campRes, tplRes] = await Promise.all([
                fetch("/api/campaigns"),
                fetch("/api/whatsapp/templates"),
            ]);
            const campData = await campRes.json();
            if (!campRes.ok) throw new Error(campData.error || "Failed to load campaigns");

            setCampaigns(campData.campaigns || []);
            setContacts(campData.contacts || []);
            setTags(campData.tags || []);
            const tplData = await tplRes.json().catch(() => ({}));
            if (!tplRes.ok) {
                setError(tplData.error || "Could not load Meta templates.");
            } else {
                setTemplates(tplData.templates || []);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadAll();
    }, []);

    // Jab koi campaign "sending" ya "scheduled" ho to har 5s mein next batch trigger/refresh kare
    useEffect(() => {
        const hasActive = campaigns.some(
            (c) => c.status === "sending" || c.status === "scheduled"
        );
        if (!hasActive) return;

        const timer = setInterval(async () => {
            await fetch("/api/campaigns/process", { method: "POST" }).catch(() => { });
            const res = await fetch("/api/campaigns");
            if (res.ok) {
                const data = await res.json();
                setCampaigns(data.campaigns || []);
            }
        }, 5000);

        return () => clearInterval(timer);
    }, [campaigns]);

    const activeTemplateObj = templates.find((t) => t.name === selectedTemplate);

    function handleTemplateChange(tplName) {
        setSelectedTemplate(tplName);
        const found = templates.find((t) => t.name === tplName);
        setTemplateParams(
            found ? Array.from({ length: found.variableCount }, () => "") : []
        );
    }

    function toggleItem(list, setList, value) {
        setList(
            list.includes(value) ? list.filter((x) => x !== value) : [...list, value]
        );
    }

    async function handleCreate(e) {
        e.preventDefault();
        setSubmitting(true);
        setError("");
        try {
            const res = await fetch("/api/campaigns", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name,
                    templateName: selectedTemplate,
                    templateLanguage: activeTemplateObj?.language || "en_US",
                    templateBody: activeTemplateObj?.bodyText || "",
                    templateParams,
                    targetMode,
                    targetTags: selectedTags,
                    targetContactIds: selectedContactIds,
                    scheduledAt:
                        scheduleType === "later" && scheduledAt
                            ? new Date(scheduledAt).toISOString()
                            : new Date().toISOString(),
                    throttleMs: Number(throttleMs) || 1500,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Could not create campaign");

            setShowCreate(false);
            setName("");
            setSelectedTags([]);
            setSelectedContactIds([]);
            await loadAll();
        } catch (err) {
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    }

    async function openReport(id) {
        const res = await fetch(`/api/campaigns/${id}`);
        const data = await res.json();
        if (res.ok) setReport(data);
    }

    async function handleAction(id, action) {
        await fetch(`/api/campaigns/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action }),
        });
        await loadAll();
    }

    const eligibleContacts = contacts.filter((c) => !c.marketingOptOut);

    return (
        <div className="space-y-6 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">
                        Broadcast & Campaigns
                    </h1>
                    <p className="text-sm text-slate-500">
                        Send Meta-approved WhatsApp templates with throttling, scheduling &
                        STOP opt-out protection.
                    </p>
                </div>
                <button
                    onClick={() => setShowCreate(true)}
                    className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                    + New Campaign
                </button>
            </div>

            {error ? (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                </div>
            ) : null}

            {/* Campaigns List */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>
                            <th className="px-4 py-3">Campaign</th>
                            <th className="px-4 py-3">Template</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3">Delivery Report</th>
                            <th className="px-4 py-3">Scheduled</th>
                            <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {loading ? (
                            <tr>
                                <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                                    Loading campaigns...
                                </td>
                            </tr>
                        ) : campaigns.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                                    No campaigns yet. Click &quot;+ New Campaign&quot; to start.
                                </td>
                            </tr>
                        ) : (
                            campaigns.map((c) => (
                                <tr key={c._id} className="hover:bg-slate-50">
                                    <td className="px-4 py-3 font-medium text-slate-900">
                                        {c.name}
                                    </td>
                                    <td className="px-4 py-3 text-slate-600">{c.templateName}</td>
                                    <td className="px-4 py-3">
                                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium capitalize text-slate-700">
                                            {c.status}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-xs text-slate-600">
                                        Total: <b>{c.stats?.total || 0}</b> · Sent:{" "}
                                        <b>{c.stats?.sent || 0}</b> · Delivered:{" "}
                                        <b className="text-emerald-600">
                                            {c.stats?.delivered || 0}
                                        </b>{" "}
                                        · Read:{" "}
                                        <b className="text-blue-600">{c.stats?.read || 0}</b> ·
                                        Failed:{" "}
                                        <b className="text-red-600">{c.stats?.failed || 0}</b>
                                    </td>
                                    <td className="px-4 py-3 text-xs text-slate-500">
                                        {new Date(c.scheduledAt).toLocaleString()}
                                    </td>
                                    <td className="space-x-2 px-4 py-3 text-right">
                                        <button
                                            onClick={() => openReport(c._id)}
                                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium hover:bg-slate-100"
                                        >
                                            Report
                                        </button>
                                        {c.status === "sending" ? (
                                            <button
                                                onClick={() => handleAction(c._id, "pause")}
                                                className="rounded-lg border border-amber-200 px-2.5 py-1 text-xs font-medium text-amber-700 hover:bg-amber-50"
                                            >
                                                Pause
                                            </button>
                                        ) : null}
                                        {c.status === "paused" ? (
                                            <button
                                                onClick={() => handleAction(c._id, "resume")}
                                                className="rounded-lg border border-emerald-200 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50"
                                            >
                                                Resume
                                            </button>
                                        ) : null}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Create Campaign Modal */}
            {showCreate ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <form
                        onSubmit={handleCreate}
                        className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
                    >
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-bold">New Broadcast Campaign</h2>
                            <button
                                type="button"
                                onClick={() => setShowCreate(false)}
                                className="text-slate-400 hover:text-slate-700"
                            >
                                ✕
                            </button>
                        </div>

                        <div>
                            <label className="mb-1 block text-xs font-semibold text-slate-600">
                                Campaign Name
                            </label>
                            <input
                                required
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="e.g. Eid Sale Promo"
                                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                            />
                        </div>

                        {/* Target Mode */}
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-slate-600">
                                Select Audience ({eligibleContacts.length} eligible,{" "}
                                {contacts.length - eligibleContacts.length} opted-out)
                            </label>
                            <div className="flex gap-2">
                                {[
                                    { id: "contacts", label: "Select Contacts" },
                                    { id: "tags", label: "By Tag / Segment" },
                                    { id: "all", label: "All Eligible Contacts" },
                                ].map((m) => (
                                    <button
                                        key={m.id}
                                        type="button"
                                        onClick={() => setTargetMode(m.id)}
                                        className={`rounded-lg px-3 py-1.5 text-xs font-medium ${targetMode === m.id
                                            ? "bg-emerald-600 text-white"
                                            : "bg-slate-100 text-slate-700"
                                            }`}
                                    >
                                        {m.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {targetMode === "tags" ? (
                            <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 p-3">
                                {tags.length === 0 ? (
                                    <span className="text-xs text-slate-400">
                                        No tags found on contacts yet.
                                    </span>
                                ) : (
                                    tags.map((t) => (
                                        <label
                                            key={t}
                                            className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={selectedTags.includes(t)}
                                                onChange={() =>
                                                    toggleItem(selectedTags, setSelectedTags, t)
                                                }
                                            />
                                            {t}
                                        </label>
                                    ))
                                )}
                            </div>
                        ) : null}

                        {targetMode === "contacts" ? (
                            <div className="max-h-40 space-y-1 overflow-y-auto rounded-xl border border-slate-200 p-3">
                                {contacts.map((c) => (
                                    <label
                                        key={c._id}
                                        className={`flex items-center justify-between rounded-lg px-2 py-1 text-xs ${c.marketingOptOut
                                            ? "bg-red-50 text-slate-400"
                                            : "hover:bg-slate-50"
                                            }`}
                                    >
                                        <span className="flex items-center gap-2">
                                            <input
                                                type="checkbox"
                                                disabled={c.marketingOptOut}
                                                checked={selectedContactIds.includes(c._id)}
                                                onChange={() =>
                                                    toggleItem(
                                                        selectedContactIds,
                                                        setSelectedContactIds,
                                                        c._id
                                                    )
                                                }
                                            />
                                            <span>
                                                {c.customerName || "Unknown"} ({c.customerPhone})
                                            </span>
                                        </span>
                                        {c.marketingOptOut ? (
                                            <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] text-red-700">
                                                STOP Opt-out
                                            </span>
                                        ) : null}
                                    </label>
                                ))}
                            </div>
                        ) : null}

                        {/* Approved Template */}
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-slate-600">
                                Meta-Approved Template
                            </label>
                            <select
                                required
                                value={selectedTemplate}
                                onChange={(e) => handleTemplateChange(e.target.value)}
                                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                            >
                                <option value="">-- Select approved template --</option>
                                {templates.map((t) => (
                                    <option key={`${t.name}-${t.language}`} value={t.name}>
                                        {t.name} ({t.language})
                                    </option>
                                ))}
                            </select>
                            {activeTemplateObj ? (
                                <div className="mt-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                                    {activeTemplateObj.bodyText}
                                </div>
                            ) : null}
                        </div>

                        {templateParams.length > 0 ? (
                            <div className="space-y-2">
                                <label className="block text-xs font-semibold text-slate-600">
                                    Template Variables
                                </label>
                                {templateParams.map((val, idx) => (
                                    <input
                                        key={idx}
                                        required
                                        value={val}
                                        onChange={(e) => {
                                            const next = [...templateParams];
                                            next[idx] = e.target.value;
                                            setTemplateParams(next);
                                        }}
                                        placeholder={`Value for {{${idx + 1}}}`}
                                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                    />
                                ))}
                            </div>
                        ) : null}

                        {/* Schedule & Throttling */}
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label className="mb-1 block text-xs font-semibold text-slate-600">
                                    Schedule
                                </label>
                                <select
                                    value={scheduleType}
                                    onChange={(e) => setScheduleType(e.target.value)}
                                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                >
                                    <option value="now">Send Immediately</option>
                                    <option value="later">Schedule Date & Time</option>
                                </select>
                                {scheduleType === "later" ? (
                                    <input
                                        type="datetime-local"
                                        required
                                        value={scheduledAt}
                                        onChange={(e) => setScheduledAt(e.target.value)}
                                        className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                    />
                                ) : null}
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold text-slate-600">
                                    Throttled Sending Delay (ms)
                                </label>
                                <input
                                    type="number"
                                    min={300}
                                    max={30000}
                                    step={100}
                                    value={throttleMs}
                                    onChange={(e) => setThrottleMs(e.target.value)}
                                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                                />
                                <p className="mt-1 text-[11px] text-slate-400">
                                    1500 ms = 1.5 seconds gap per message
                                </p>
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() => setShowCreate(false)}
                                className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={submitting}
                                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                            >
                                {submitting ? "Creating..." : "Create Campaign"}
                            </button>
                        </div>
                    </form>
                </div>
            ) : null}

            {/* Delivery Report Modal */}
            {report ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
                        <div className="mb-4 flex items-center justify-between">
                            <h2 className="text-lg font-bold">
                                Delivery Report — {report.campaign?.name}
                            </h2>
                            <button
                                onClick={() => setReport(null)}
                                className="text-slate-400 hover:text-slate-700"
                            >
                                ✕
                            </button>
                        </div>
                        <table className="w-full text-left text-xs">
                            <thead className="border-b bg-slate-50 text-slate-500">
                                <tr>
                                    <th className="px-3 py-2">Customer</th>
                                    <th className="px-3 py-2">Phone</th>
                                    <th className="px-3 py-2">Status</th>
                                    <th className="px-3 py-2">Note</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {(report.recipients || []).map((r) => (
                                    <tr key={r._id}>
                                        <td className="px-3 py-2">{r.customerName || "Unknown"}</td>
                                        <td className="px-3 py-2">{r.customerPhone}</td>
                                        <td className="px-3 py-2 font-semibold capitalize">
                                            {r.status}
                                        </td>
                                        <td className="px-3 py-2 text-red-600">{r.error || "—"}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : null}
        </div>
    );
}