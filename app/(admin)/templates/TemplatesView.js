"use client";

import { useEffect, useState } from "react";

export default function TemplatesView() {
    const [templates, setTemplates] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [name, setName] = useState("");
    const [category, setCategory] = useState("MARKETING");
    const [language, setLanguage] = useState("en_US");
    const [bodyText, setBodyText] = useState("");
    const [sampleValues, setSampleValues] = useState("");
    const [submitting, setSubmitting] = useState(false);

    async function loadTemplates() {
        setLoading(true);
        setError("");
        try {
            const res = await fetch("/api/whatsapp/templates?all=1");
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Failed to load templates");
            setTemplates(data.templates || []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadTemplates();
    }, []);

    async function handleCreate(e) {
        e.preventDefault();
        setSubmitting(true);
        setError("");
        setSuccess("");
        try {
            const samples = sampleValues
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean);

            const res = await fetch("/api/whatsapp/templates", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name,
                    category,
                    language,
                    bodyText,
                    sampleValues: samples,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Could not submit template");

            setSuccess("Template submitted to Meta for approval!");
            setName("");
            setBodyText("");
            setSampleValues("");
            await loadTemplates();
        } catch (err) {
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    }

    async function handleDelete(tplName) {
        if (!window.confirm(`Delete template "${tplName}" from Meta?`)) return;
        setError("");
        const res = await fetch(
            `/api/whatsapp/templates?name=${encodeURIComponent(tplName)}`,
            { method: "DELETE" }
        );
        if (res.ok) await loadTemplates();
    }

    return (
        <div className="space-y-6 p-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-900">
                    WhatsApp Templates
                </h1>
                <p className="text-sm text-slate-500">
                    Create custom templates and submit them to Meta for approval.
                </p>
            </div>

            {error ? (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                </div>
            ) : null}
            {success ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                    {success}
                </div>
            ) : null}

            {/* Create Custom Template Form */}
            <form
                onSubmit={handleCreate}
                className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
                <h2 className="text-base font-bold text-slate-900">
                    + Create Custom Template
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">
                            Template Name (a-z, 0-9, _)
                        </label>
                        <input
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g. dental_offer_2026"
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">
                            Category
                        </label>
                        <select
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                        >
                            <option value="MARKETING">MARKETING (Offers / Promos)</option>
                            <option value="UTILITY">UTILITY (Reminders / Updates)</option>
                        </select>
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-600">
                            Language
                        </label>
                        <select
                            value={language}
                            onChange={(e) => setLanguage(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                        >
                            <option value="en_US">English (en_US)</option>
                            <option value="en">English (en)</option>
                            <option value="ur">Urdu (ur)</option>
                        </select>
                    </div>
                </div>

                <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Message Body (use {"{{1}}"}, {"{{2}}"} for variables)
                    </label>
                    <textarea
                        required
                        rows={3}
                        value={bodyText}
                        onChange={(e) => setBodyText(e.target.value)}
                        placeholder="Hello {{1}}, we have a special offer on {{2}} at ConnectFlow Dental Clinic. Book your appointment today!"
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                </div>

                <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Sample Values (comma-separated, if using {"{{1}}"}, {"{{2}}"})
                    </label>
                    <input
                        value={sampleValues}
                        onChange={(e) => setSampleValues(e.target.value)}
                        placeholder="e.g. Ali, Teeth Whitening 20% Off"
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                </div>

                <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                    {submitting ? "Submitting..." : "Submit to Meta"}
                </button>
            </form>

            {/* Templates List */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <table className="w-full text-left text-sm">
                    <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>
                            <th className="px-4 py-3">Name</th>
                            <th className="px-4 py-3">Category</th>
                            <th className="px-4 py-3">Message</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3 text-right">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {loading ? (
                            <tr>
                                <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                                    Loading templates...
                                </td>
                            </tr>
                        ) : templates.length === 0 ? (
                            <tr>
                                <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                                    No templates found. Create one above!
                                </td>
                            </tr>
                        ) : (
                            templates.map((t) => (
                                <tr key={`${t.name}-${t.language}`}>
                                    <td className="px-4 py-3 font-medium">{t.name}</td>
                                    <td className="px-4 py-3 text-xs text-slate-500">
                                        {t.category} ({t.language})
                                    </td>
                                    <td className="max-w-md px-4 py-3 text-xs text-slate-600">
                                        {t.bodyText}
                                    </td>
                                    <td className="px-4 py-3">
                                        <span
                                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${t.status === "APPROVED"
                                                ? "bg-emerald-100 text-emerald-700"
                                                : t.status === "REJECTED"
                                                    ? "bg-red-100 text-red-700"
                                                    : "bg-amber-100 text-amber-700"
                                                }`}
                                        >
                                            {t.status}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <button
                                            onClick={() => handleDelete(t.name)}
                                            className="rounded-lg border border-red-200 px-2.5 py-1 text-xs text-red-600 hover:bg-red-50"
                                        >
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}