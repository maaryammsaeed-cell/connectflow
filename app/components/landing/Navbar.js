"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

export default function Navbar() {
    const [scrolled, setScrolled] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [resourcesOpen, setResourcesOpen] = useState(false);

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 20);
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    return (
        <header
            className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${scrolled
                    ? "border-b border-emerald-500/15 bg-[#040d0a]/80 shadow-lg shadow-black/30 backdrop-blur-xl"
                    : "bg-transparent"
                }`}
        >
            <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
                {/* Logo */}
                <Link href="/" className="group flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-sm font-extrabold text-[#03120c] shadow-md shadow-emerald-500/30 transition group-hover:scale-105">
                        CF
                    </span>
                    <span className="text-lg font-bold tracking-tight text-white">
                        ConnectFlow
                    </span>
                </Link>

                {/* Desktop Nav */}
                <nav className="hidden items-center gap-8 text-sm font-medium text-emerald-100/75 md:flex">
                    <a href="#features" className="transition hover:text-emerald-400">
                        Features
                    </a>
                    <a href="#how" className="transition hover:text-emerald-400">
                        How it works
                    </a>
                    <a href="#pricing" className="transition hover:text-emerald-400">
                        Pricing
                    </a>

                    <div
                        className="relative"
                        onMouseEnter={() => setResourcesOpen(true)}
                        onMouseLeave={() => setResourcesOpen(false)}
                    >
                        <button
                            type="button"
                            className="flex items-center gap-1 transition hover:text-emerald-400"
                        >
                            Resources
                            <svg
                                className="h-3.5 w-3.5 opacity-70"
                                viewBox="0 0 20 20"
                                fill="currentColor"
                            >
                                <path
                                    fillRule="evenodd"
                                    d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                                    clipRule="evenodd"
                                />
                            </svg>
                        </button>
                        <AnimatePresence>
                            {resourcesOpen ? (
                                <motion.div
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: 8 }}
                                    transition={{ duration: 0.16 }}
                                    className="absolute left-0 top-full mt-2 w-48 rounded-2xl border border-emerald-500/20 bg-[#071812]/95 p-2 shadow-2xl backdrop-blur-xl"
                                >
                                    <a
                                        href="#integrations"
                                        className="block rounded-xl px-3 py-2 text-xs text-emerald-100/80 hover:bg-emerald-500/15 hover:text-emerald-300"
                                    >
                                        Integrations
                                    </a>
                                    <a
                                        href="#how"
                                        className="block rounded-xl px-3 py-2 text-xs text-emerald-100/80 hover:bg-emerald-500/15 hover:text-emerald-300"
                                    >
                                        Setup Guide
                                    </a>
                                    <Link
                                        href="/signup"
                                        className="block rounded-xl px-3 py-2 text-xs text-emerald-100/80 hover:bg-emerald-500/15 hover:text-emerald-300"
                                    >
                                        Get Started Free
                                    </Link>
                                </motion.div>
                            ) : null}
                        </AnimatePresence>
                    </div>
                </nav>

                {/* Actions */}
                <div className="hidden items-center gap-3 md:flex">
                    <Link
                        href="/login"
                        className="rounded-xl px-4 py-2 text-sm font-medium text-emerald-100/85 transition hover:bg-white/5 hover:text-white"
                    >
                        Log in
                    </Link>
                    <Link
                        href="/signup"
                        className="rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-400 px-4 py-2 text-sm font-semibold text-[#03140d] shadow-lg shadow-emerald-500/25 transition hover:brightness-110"
                    >
                        Start free trial
                    </Link>
                </div>

                {/* Mobile Menu Toggle */}
                <button
                    type="button"
                    onClick={() => setMobileOpen((v) => !v)}
                    className="rounded-xl border border-emerald-500/20 bg-white/5 p-2 text-emerald-100 md:hidden"
                    aria-label="Toggle menu"
                >
                    <svg
                        className="h-5 w-5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                    >
                        {mobileOpen ? (
                            <path d="M6 18L18 6M6 6l12 12" />
                        ) : (
                            <path d="M4 6h16M4 12h16M4 18h16" />
                        )}
                    </svg>
                </button>
            </div>

            {/* Mobile Drawer */}
            <AnimatePresence>
                {mobileOpen ? (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="border-b border-emerald-500/15 bg-[#05120d]/95 px-5 pb-5 backdrop-blur-xl md:hidden"
                    >
                        <div className="flex flex-col gap-3 pt-2 text-sm text-emerald-100/85">
                            <a
                                href="#features"
                                onClick={() => setMobileOpen(false)}
                                className="py-1.5"
                            >
                                Features
                            </a>
                            <a
                                href="#how"
                                onClick={() => setMobileOpen(false)}
                                className="py-1.5"
                            >
                                How it works
                            </a>
                            <a
                                href="#pricing"
                                onClick={() => setMobileOpen(false)}
                                className="py-1.5"
                            >
                                Pricing
                            </a>
                            <div className="mt-2 flex gap-2">
                                <Link
                                    href="/login"
                                    className="flex-1 rounded-xl border border-emerald-500/25 py-2.5 text-center font-medium text-white"
                                >
                                    Log in
                                </Link>
                                <Link
                                    href="/signup"
                                    className="flex-1 rounded-xl bg-emerald-500 py-2.5 text-center font-semibold text-[#03140d]"
                                >
                                    Start free trial
                                </Link>
                            </div>
                        </div>
                    </motion.div>
                ) : null}
            </AnimatePresence>
        </header>
    );
}