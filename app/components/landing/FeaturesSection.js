"use client";

import { motion } from "framer-motion";

const FEATURES = [
    {
        title: "Shared Team Inbox",
        desc: "All your WhatsApp chats in one place — no more switching between devices.",
        icon: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",
    },
    {
        title: "Customer Records",
        desc: "View customer details, notes, past conversations, and manage everything in one profile.",
        icon: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8",
    },
    {
        title: "Lead & Sales Pipeline",
        desc: "Track leads, follow-ups, and deals in a visual pipeline. Never miss an opportunity.",
        icon: "M3 4h18l-7 8v6l-4 2v-8z",
    },
    {
        title: "Team Assignment",
        desc: "Assign chats to your team members and balance workloads easily.",
        icon: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 0 8 4 4 0 0 0 0-8M23 21v-2a4 4 0 0 0-3-3.87",
    },
    {
        title: "Smart Follow-up Reminders",
        desc: "Set follow-up reminders and never forget to reply to your customers.",
        icon: "M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0",
    },
    {
        title: "Reports & Analytics",
        desc: "Get insights into your team's performance and grow your business with data.",
        icon: "M18 20V10M12 20V4M6 20v-6",
    },
];

export default function FeaturesSection() {
    return (
        <section id="features" className="mx-auto max-w-7xl px-5 py-24 lg:px-8">
            <motion.div
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="mx-auto max-w-2xl text-center"
            >
                <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                    Everything you need to manage{" "}
                    <span className="text-emerald-400">WhatsApp conversations</span>
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-emerald-100/65 sm:text-base">
                    From shared inbox to reports — ConnectFlow brings your team and
                    customers together in one smart platform.
                </p>
            </motion.div>

            <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {FEATURES.map((f, i) => (
                    <motion.div
                        key={f.title}
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.45, delay: i * 0.06 }}
                        whileHover={{ y: -6, scale: 1.01 }}
                        className="group relative overflow-hidden rounded-2xl border border-emerald-500/15 bg-gradient-to-b from-[#081d15] to-[#05120d] p-6 transition hover:border-emerald-400/45 hover:shadow-[0_20px_50px_rgba(16,185,129,0.12)]"
                    >
                        <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-emerald-500/10 blur-2xl transition group-hover:bg-emerald-400/20" />
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-400/25 bg-emerald-500/15 text-emerald-300 shadow-inner">
                            <svg
                                className="h-5 w-5"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.9"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d={f.icon} />
                            </svg>
                        </div>
                        <h3 className="mt-5 text-lg font-bold text-white">{f.title}</h3>
                        <p className="mt-2 text-sm leading-relaxed text-emerald-100/65">
                            {f.desc}
                        </p>
                        <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 transition group-hover:translate-x-1">
                            Learn more →
                        </span>
                    </motion.div>
                ))}
            </div>
        </section>
    );
}