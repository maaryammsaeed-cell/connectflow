"use client";

import Link from "next/link";
import { motion } from "framer-motion";

const STEPS = [
    {
        n: "1",
        title: "Register Your Business",
        desc: "Create your business workspace in under 2 minutes.",
    },
    {
        n: "2",
        title: "Connect WhatsApp",
        desc: "Link your number with the official WhatsApp Business API.",
    },
    {
        n: "3",
        title: "Manage Conversations & Grow",
        desc: "Reply, assign, and follow up all in one shared inbox.",
    },
];

const PLANS = [
    {
        name: "Starter",
        price: "Free",
        desc: "For solo businesses testing ConnectFlow.",
        features: ["Shared WhatsApp Inbox", "Customer Profiles", "Lead Pipeline"],
        cta: "Start free trial",
        highlight: false,
    },
    {
        name: "Growth",
        price: "$29",
        period: "/mo",
        desc: "For growing clinics & teams managing daily leads.",
        features: [
            "Everything in Starter",
            "Team Member Assignment",
            "Smart Follow-up Reminders",
            "Reports & Analytics",
        ],
        cta: "Start free trial",
        highlight: true,
    },
];

export default function IntegrationsAndHow() {
    return (
        <>
            {/* Integrations */}
            <section id="integrations" className="mx-auto max-w-6xl px-5 py-6 lg:px-8">
                <motion.div
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="rounded-3xl border border-emerald-500/20 bg-[#061811]/85 px-6 py-8 text-center backdrop-blur-xl"
                >
                    <p className="text-xs font-semibold uppercase tracking-widest text-emerald-300/70">
                        Works seamlessly with your favorite tools
                    </p>
                    <div className="mt-6 flex flex-wrap items-center justify-center gap-8 sm:gap-14">
                        <div className="flex items-center gap-2.5 text-sm font-semibold text-white">
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400">
                                ∞
                            </span>
                            Meta WhatsApp API
                        </div>
                        <div className="flex items-center gap-2.5 text-sm font-semibold text-white">
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                                田
                            </span>
                            Google Sheets
                        </div>
                        <div className="flex items-center gap-2.5 text-sm font-semibold text-white">
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/15 text-orange-400">
                                ✳
                            </span>
                            Zapier
                        </div>
                        <span className="text-xs text-emerald-100/45">and more...</span>
                    </div>
                </motion.div>
            </section>

            {/* How It Works */}
            <section id="how" className="mx-auto max-w-6xl px-5 py-24 lg:px-8">
                <div className="text-center">
                    <h2 className="text-3xl font-extrabold text-white sm:text-4xl">
                        How ConnectFlow works
                    </h2>
                    <p className="mt-2 text-sm text-emerald-100/65">
                        Simple steps to organize your WhatsApp business
                    </p>
                </div>

                <div className="relative mt-14 grid gap-8 md:grid-cols-3">
                    <div className="pointer-events-none absolute left-1/6 right-1/6 top-9 hidden h-px border-t border-dashed border-emerald-500/35 md:block" />
                    {STEPS.map((s, idx) => (
                        <motion.div
                            key={s.n}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: idx * 0.1 }}
                            className="relative flex flex-col items-center text-center"
                        >
                            <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-400/30 bg-[#082017] text-lg font-extrabold text-emerald-300 shadow-[0_0_30px_rgba(16,185,129,0.2)]">
                                {s.n}
                            </div>
                            <h3 className="mt-5 text-base font-bold text-white">{s.title}</h3>
                            <p className="mt-1.5 max-w-xs text-sm text-emerald-100/65">
                                {s.desc}
                            </p>
                        </motion.div>
                    ))}
                </div>
            </section>

            {/* Pricing */}
            <section id="pricing" className="mx-auto max-w-5xl px-5 pb-24 lg:px-8">
                <div className="text-center">
                    <h2 className="text-3xl font-extrabold text-white sm:text-4xl">
                        Simple, transparent pricing
                    </h2>
                    <p className="mt-2 text-sm text-emerald-100/65">
                        Start free and upgrade as your team grows.
                    </p>
                </div>
                <div className="mt-12 grid gap-6 md:grid-cols-2">
                    {PLANS.map((plan) => (
                        <div
                            key={plan.name}
                            className={`rounded-3xl border p-8 ${plan.highlight
                                    ? "border-emerald-400/45 bg-gradient-to-b from-[#0b2a1e] to-[#061610] shadow-[0_0_50px_rgba(16,185,129,0.14)]"
                                    : "border-emerald-500/20 bg-[#061811]/80"
                                }`}
                        >
                            <h3 className="text-lg font-bold text-white">{plan.name}</h3>
                            <p className="mt-1 text-xs text-emerald-100/60">{plan.desc}</p>
                            <div className="mt-5 flex items-baseline gap-1">
                                <span className="text-4xl font-extrabold text-white">
                                    {plan.price}
                                </span>
                                {plan.period ? (
                                    <span className="text-sm text-emerald-100/60">
                                        {plan.period}
                                    </span>
                                ) : null}
                            </div>
                            <ul className="mt-6 space-y-2.5 text-sm text-emerald-100/80">
                                {plan.features.map((f) => (
                                    <li key={f} className="flex items-center gap-2">
                                        <span className="text-emerald-400">✓</span> {f}
                                    </li>
                                ))}
                            </ul>
                            <Link
                                href="/signup"
                                className={`mt-8 block rounded-xl py-3 text-center text-sm font-bold transition ${plan.highlight
                                        ? "bg-emerald-500 text-[#03140d] hover:bg-emerald-400"
                                        : "border border-emerald-400/30 text-white hover:bg-emerald-500/10"
                                    }`}
                            >
                                {plan.cta}
                            </Link>
                        </div>
                    ))}
                </div>
            </section>
        </>
    );
}