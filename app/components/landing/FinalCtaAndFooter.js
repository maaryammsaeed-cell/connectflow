"use client";

import Link from "next/link";
import { motion } from "framer-motion";

export default function FinalCtaAndFooter() {
    return (
        <>
            {/* 3D Glowing WhatsApp Hub CTA */}
            <section className="mx-auto max-w-6xl px-5 pb-24 lg:px-8">
                <motion.div
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="relative overflow-hidden rounded-3xl border border-emerald-400/25 bg-gradient-to-br from-[#071f16] via-[#05140e] to-[#030b08] p-8 shadow-2xl sm:p-12"
                >
                    <div className="grid items-center gap-10 lg:grid-cols-12">
                        <div className="lg:col-span-6">
                            <h2 className="text-3xl font-extrabold leading-tight text-white sm:text-4xl">
                                Ready to grow your business with{" "}
                                <span className="text-emerald-400">WhatsApp?</span>
                            </h2>
                            <p className="mt-3 text-sm leading-relaxed text-emerald-100/70 sm:text-base">
                                Join businesses already using ConnectFlow to manage
                                conversations and close more deals.
                            </p>
                            <div className="mt-7 flex flex-wrap gap-3">
                                <Link
                                    href="/signup"
                                    className="rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-400 px-6 py-3 text-sm font-bold text-[#03140d] shadow-lg shadow-emerald-500/25 transition hover:brightness-110"
                                >
                                    Start free trial →
                                </Link>
                                <Link
                                    href="/signup"
                                    className="rounded-xl border border-emerald-400/30 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500/10"
                                >
                                    Book a demo
                                </Link>
                            </div>
                        </div>

                        {/* 3D Glowing Orbit Visual */}
                        <div className="relative flex h-64 items-center justify-center lg:col-span-6">
                            <div className="animate-pulse-ring absolute h-52 w-52 rounded-full border border-emerald-400/35" />
                            <div className="absolute h-36 w-36 rounded-full border border-emerald-400/25 bg-emerald-500/10 blur-sm" />
                            <div className="animate-float-slow relative flex h-24 w-24 items-center justify-center rounded-full border border-emerald-300/50 bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-[0_0_65px_rgba(16,185,129,0.75)]">
                                <svg
                                    className="h-12 w-12 text-[#03140d]"
                                    viewBox="0 0 24 24"
                                    fill="currentColor"
                                >
                                    <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.2 14.2c-.2.6-1.2 1.1-1.7 1.2-.5.1-1.1.1-1.8-.1-.4-.1-1-.3-1.8-.7-3.1-1.3-5.1-4.5-5.3-4.7-.1-.2-1.3-1.7-1.3-3.2s.8-2.3 1.1-2.6c.3-.3.6-.4.8-.4h.6c.2 0 .5-.1.7.5.3.6.9 2.2 1 2.3.1.2.1.4 0 .6-.1.2-.2.3-.4.5l-.5.6c-.2.2-.3.4-.1.7.2.3.8 1.4 1.8 2.2 1.2 1.1 2.2 1.4 2.5 1.6.3.1.5.1.7-.1.2-.2.8-1 1-1.3.2-.3.4-.3.7-.2.3.1 1.9.9 2.2 1.1.3.2.5.2.6.4.1.2.1.9-.1 1.5Z" />
                                </svg>
                            </div>
                            <span className="absolute left-6 top-6 rounded-xl border border-emerald-400/25 bg-[#082218]/90 px-3 py-1.5 text-[11px] text-emerald-200 shadow-lg">
                                ✓ Appointment Confirmed
                            </span>
                            <span className="absolute bottom-6 right-6 rounded-xl border border-emerald-400/25 bg-[#082218]/90 px-3 py-1.5 text-[11px] text-emerald-200 shadow-lg">
                                💬 New Lead Assigned
                            </span>
                        </div>
                    </div>
                </motion.div>
            </section>

            {/* Footer */}
            <footer className="border-t border-emerald-500/15 bg-[#030a07] py-12 text-sm text-emerald-100/60">
                <div className="mx-auto grid max-w-7xl gap-8 px-5 sm:grid-cols-2 lg:grid-cols-5 lg:px-8">
                    <div className="lg:col-span-2">
                        <Link href="/" className="flex items-center gap-2">
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-xs font-extrabold text-[#03140d]">
                                CF
                            </span>
                            <span className="text-base font-bold text-white">
                                ConnectFlow
                            </span>
                        </Link>
                        <p className="mt-3 max-w-xs text-xs leading-relaxed text-emerald-100/50">
                            WhatsApp CRM for modern businesses — manage team chats, leads,
                            and follow-ups in one place.
                        </p>
                        <p className="mt-4 text-xs text-emerald-100/40">
                            © 2026 ConnectFlow. All rights reserved.
                        </p>
                    </div>

                    <div>
                        <h4 className="font-semibold text-white">Product</h4>
                        <ul className="mt-3 space-y-2 text-xs">
                            <li>
                                <a href="#features" className="hover:text-emerald-300">
                                    Features
                                </a>
                            </li>
                            <li>
                                <a href="#pricing" className="hover:text-emerald-300">
                                    Pricing
                                </a>
                            </li>
                            <li>
                                <a href="#integrations" className="hover:text-emerald-300">
                                    Integrations
                                </a>
                            </li>
                        </ul>
                    </div>

                    <div>
                        <h4 className="font-semibold text-white">Company</h4>
                        <ul className="mt-3 space-y-2 text-xs">
                            <li>
                                <a href="#how" className="hover:text-emerald-300">
                                    How it works
                                </a>
                            </li>
                            <li>
                                <Link href="/login" className="hover:text-emerald-300">
                                    Login
                                </Link>
                            </li>
                            <li>
                                <Link href="/signup" className="hover:text-emerald-300">
                                    Create Account
                                </Link>
                            </li>
                        </ul>
                    </div>

                    <div>
                        <h4 className="font-semibold text-white">Connect</h4>
                        <div className="mt-3 flex gap-2">
                            {["FB", "X", "IN", "YT"].map((s) => (
                                <a
                                    key={s}
                                    href="#"
                                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/20 bg-white/5 text-[10px] font-bold text-emerald-200 hover:border-emerald-400/50"
                                >
                                    {s}
                                </a>
                            ))}
                        </div>
                    </div>
                </div>
            </footer>
        </>
    );
}