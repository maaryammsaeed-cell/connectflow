"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import {
    motion,
    useMotionValue,
    useSpring,
    useTransform,
} from "framer-motion";

const INBOX_THREADS = [
    {
        id: 1,
        name: "Ali Raza",
        preview: "Is appointment available tomorrow?",
        time: "11:00 AM",
        unread: 2,
        tag: "New Lead",
        messages: [
            { from: "in", text: "Hello, is an appointment available tomorrow?", time: "10:59 AM" },
            { from: "out", text: "Hello! Yes, of course — 11:00 AM or 3:00 PM?", time: "10:59 AM" },
            { from: "in", text: "11:00 AM works. Thank you!", time: "11:00 AM" },
        ],
    },
    {
        id: 2,
        name: "Sara Khan",
        preview: "Thanks! I'll check the details.",
        time: "10:48 AM",
        unread: 0,
        tag: "Contacted",
        messages: [
            { from: "in", text: "Can you share the consultation fee?", time: "10:45 AM" },
            { from: "out", text: "Sure! Consultation is PKR 2,000 including checkup.", time: "10:47 AM" },
            { from: "in", text: "Thanks! I'll check the details.", time: "10:48 AM" },
        ],
    },
    {
        id: 3,
        name: "Bilal Ahmed",
        preview: "Please share the clinic location.",
        time: "10:30 AM",
        unread: 1,
        tag: "Follow-up",
        messages: [
            { from: "in", text: "Please share the clinic location.", time: "10:30 AM" },
            { from: "out", text: "Sent! We are open today until 8:00 PM.", time: "10:31 AM" },
        ],
    },
    {
        id: 4,
        name: "Noor Fatima",
        preview: "Can you help me with...",
        time: "10:15 AM",
        unread: 0,
        tag: "Won",
        messages: [
            { from: "in", text: "Booked for Friday at 4 PM!", time: "10:15 AM" },
        ],
    },
];

const PARTICLES = [
    { top: "14%", left: "8%", size: 4, delay: 0 },
    { top: "28%", left: "44%", size: 3, delay: 1.1 },
    { top: "68%", left: "18%", size: 5, delay: 0.6 },
    { top: "22%", left: "86%", size: 4, delay: 1.8 },
    { top: "74%", left: "82%", size: 3, delay: 0.9 },
    { top: "52%", left: "52%", size: 4, delay: 1.4 },
];

export default function Hero3D() {
    const [activeId, setActiveId] = useState(1);
    const [demoOpen, setDemoOpen] = useState(false);
    const containerRef = useRef(null);

    const mouseX = useMotionValue(0);
    const mouseY = useMotionValue(0);
    const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [7, -7]), {
        stiffness: 140,
        damping: 20,
    });
    const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-9, 9]), {
        stiffness: 140,
        damping: 20,
    });

    function handleMouseMove(e) {
        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
        mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
    }

    function handleMouseLeave() {
        mouseX.set(0);
        mouseY.set(0);
    }

    const activeThread =
        INBOX_THREADS.find((t) => t.id === activeId) || INBOX_THREADS[0];

    return (
        <section
            ref={containerRef}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            className="relative overflow-hidden pt-28 pb-20 lg:pt-36 lg:pb-28"
        >
            {/* Ambient Emerald Glows & Grid */}
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_72%_24%,rgba(16,185,129,0.22),transparent_48%),radial-gradient(circle_at_18%_68%,rgba(5,150,105,0.14),transparent_45%)]" />
            <div
                className="pointer-events-none absolute inset-0 opacity-[0.14]"
                style={{
                    backgroundImage:
                        "linear-gradient(to right, rgba(52,211,153,0.15) 1px, transparent 1px), linear-gradient(to bottom, rgba(52,211,153,0.15) 1px, transparent 1px)",
                    backgroundSize: "56px 56px",
                    maskImage:
                        "radial-gradient(ellipse 80% 70% at 50% 35%, black 40%, transparent 100%)",
                }}
            />

            {/* Floating Particles */}
            {PARTICLES.map((p, idx) => (
                <motion.span
                    key={idx}
                    animate={{ y: [0, -18, 0], opacity: [0.25, 0.75, 0.25] }}
                    transition={{
                        duration: 5 + idx,
                        repeat: Infinity,
                        delay: p.delay,
                        ease: "easeInOut",
                    }}
                    style={{ top: p.top, left: p.left, width: p.size, height: p.size }}
                    className="pointer-events-none absolute rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.9)]"
                />
            ))}

            <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 lg:grid-cols-12 lg:px-8">
                {/* Left Copy */}
                <motion.div
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.65 }}
                    className="lg:col-span-5"
                >
                    <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-medium text-emerald-300 backdrop-blur">
                        <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                        WhatsApp CRM for modern businesses
                    </span>

                    <h1 className="mt-6 text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[54px]">
                        Turn WhatsApp conversations into{" "}
                        <span className="bg-gradient-to-r from-emerald-300 via-emerald-400 to-teal-300 bg-clip-text text-transparent">
                            customer loyalty
                        </span>
                    </h1>

                    <p className="mt-5 max-w-xl text-base leading-relaxed text-emerald-100/70 sm:text-lg">
                        ConnectFlow helps you manage WhatsApp chats, leads, and customers in
                        one place — so you can reply faster, close more deals, and grow your
                        business.
                    </p>

                    <div className="mt-8 flex flex-wrap items-center gap-3.5">
                        <Link
                            href="/signup"
                            className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-400 px-6 py-3.5 text-sm font-bold text-[#03140d] shadow-xl shadow-emerald-500/25 transition hover:scale-[1.02] hover:brightness-110"
                        >
                            Start free trial
                            <span className="transition group-hover:translate-x-0.5">→</span>
                        </Link>
                        <button
                            type="button"
                            onClick={() => setDemoOpen(true)}
                            className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/25 bg-white/5 px-5 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:border-emerald-400/50 hover:bg-emerald-500/10"
                        >
                            <span className="flex h-5 w-5 items-center justify-center rounded-full border border-emerald-400/60 text-[10px] text-emerald-300">
                                ▶
                            </span>
                            Watch demo
                        </button>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-emerald-100/60">
                        <span className="flex items-center gap-1.5">
                            <span className="text-emerald-400">✓</span> No credit card required
                        </span>
                        <span className="flex items-center gap-1.5">
                            <span className="text-emerald-400">✓</span> Easy setup
                        </span>
                        <span className="flex items-center gap-1.5">
                            <span className="text-emerald-400">✓</span> Cancel anytime
                        </span>
                    </div>
                </motion.div>

                {/* Right 3D Interactive CRM Preview */}
                <div
                    className="relative lg:col-span-7"
                    style={{ perspective: "1400px" }}
                >
                    {/* Glowing 3D WhatsApp Emblem behind Dashboard */}
                    <div className="pointer-events-none absolute -top-10 right-6 h-28 w-28 rounded-3xl bg-gradient-to-br from-emerald-400/35 to-emerald-700/20 blur-xl" />
                    <motion.div
                        animate={{ y: [0, -8, 0] }}
                        transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
                        className="pointer-events-none absolute -top-7 right-10 z-0 flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-400/40 bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-[0_0_45px_rgba(16,185,129,0.55)]"
                    >
                        <svg
                            className="h-9 w-9 text-[#03140d]"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                        >
                            <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.2 14.2c-.2.6-1.2 1.1-1.7 1.2-.5.1-1.1.1-1.8-.1-.4-.1-1-.3-1.8-.7-3.1-1.3-5.1-4.5-5.3-4.7-.1-.2-1.3-1.7-1.3-3.2s.8-2.3 1.1-2.6c.3-.3.6-.4.8-.4h.6c.2 0 .5-.1.7.5.3.6.9 2.2 1 2.3.1.2.1.4 0 .6-.1.2-.2.3-.4.5l-.5.6c-.2.2-.3.4-.1.7.2.3.8 1.4 1.8 2.2 1.2 1.1 2.2 1.4 2.5 1.6.3.1.5.1.7-.1.2-.2.8-1 1-1.3.2-.3.4-.3.7-.2.3.1 1.9.9 2.2 1.1.3.2.5.2.6.4.1.2.1.9-.1 1.5Z" />
                        </svg>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, scale: 0.94, y: 24 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        transition={{ duration: 0.75, delay: 0.1 }}
                        style={{
                            rotateX,
                            rotateY,
                            transformStyle: "preserve-3d",
                        }}
                        className="relative z-10 rounded-3xl border border-emerald-400/25 bg-[#071a13]/90 p-3 shadow-[0_30px_90px_rgba(0,0,0,0.65),0_0_50px_rgba(16,185,129,0.12)] backdrop-blur-2xl sm:p-4"
                    >
                        {/* Mock CRM Window */}
                        <div className="grid overflow-hidden rounded-2xl border border-white/10 bg-[#05120d] sm:grid-cols-12">
                            {/* Inbox List */}
                            <div className="border-b border-white/10 p-3 sm:col-span-5 sm:border-r sm:border-b-0">
                                <div className="mb-3 flex items-center justify-between px-1">
                                    <span className="text-xs font-bold text-white">
                                        Team Inbox
                                    </span>
                                    <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                                        Live
                                    </span>
                                </div>
                                <div className="space-y-1.5">
                                    {INBOX_THREADS.map((item) => {
                                        const active = item.id === activeId;
                                        return (
                                            <button
                                                key={item.id}
                                                type="button"
                                                onClick={() => setActiveId(item.id)}
                                                className={`flex w-full items-start gap-2.5 rounded-xl p-2 text-left transition ${active
                                                        ? "border border-emerald-400/35 bg-emerald-500/15"
                                                        : "border border-transparent hover:bg-white/5"
                                                    }`}
                                            >
                                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400/30 to-emerald-700/40 text-xs font-bold text-emerald-200">
                                                    {item.name[0]}
                                                </span>
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-center justify-between">
                                                        <span className="truncate text-xs font-semibold text-white">
                                                            {item.name}
                                                        </span>
                                                        <span className="text-[10px] text-emerald-100/45">
                                                            {item.time}
                                                        </span>
                                                    </div>
                                                    <p className="truncate text-[11px] text-emerald-100/60">
                                                        {item.preview}
                                                    </p>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Chat Thread */}
                            <div className="flex flex-col justify-between p-4 sm:col-span-7">
                                <div>
                                    <div className="flex items-center justify-between border-b border-white/10 pb-3">
                                        <div className="flex items-center gap-2.5">
                                            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/25 text-xs font-bold text-emerald-300">
                                                {activeThread.name[0]}
                                            </span>
                                            <div>
                                                <p className="text-xs font-bold text-white">
                                                    {activeThread.name}
                                                </p>
                                                <p className="text-[10px] text-emerald-400">
                                                    ● online · {activeThread.tag}
                                                </p>
                                            </div>
                                        </div>
                                        <span className="rounded-lg border border-emerald-400/25 bg-emerald-500/10 px-2 py-1 text-[10px] text-emerald-300">
                                            Assigned
                                        </span>
                                    </div>

                                    <div className="my-4 space-y-2.5">
                                        {activeThread.messages.map((m, i) => (
                                            <div
                                                key={i}
                                                className={`flex ${m.from === "out" ? "justify-end" : "justify-start"
                                                    }`}
                                            >
                                                <div
                                                    className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${m.from === "out"
                                                            ? "bg-gradient-to-r from-emerald-500 to-emerald-600 font-medium text-[#02140c]"
                                                            : "border border-white/10 bg-white/5 text-emerald-50"
                                                        }`}
                                                >
                                                    <p>{m.text}</p>
                                                    <span
                                                        className={`mt-1 block text-right text-[9px] ${m.from === "out"
                                                                ? "text-[#031f14]/75"
                                                                : "text-emerald-100/40"
                                                            }`}
                                                    >
                                                        {m.time}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                                    <span className="flex-1 text-xs text-emerald-100/40">
                                        Type a WhatsApp reply...
                                    </span>
                                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500 text-xs font-bold text-[#03140d]">
                                        ➤
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Floating 3D Notification Pill */}
                        <motion.div
                            animate={{ y: [0, -6, 0] }}
                            transition={{ duration: 3.8, repeat: Infinity, ease: "easeInOut" }}
                            style={{ transform: "translateZ(40px)" }}
                            className="mt-3 flex items-center justify-between rounded-2xl border border-emerald-400/25 bg-[#082218]/95 px-4 py-2.5 text-xs shadow-xl backdrop-blur sm:absolute sm:-bottom-6 sm:-left-6 sm:mt-0 sm:w-64"
                        >
                            <div className="flex items-center gap-2.5">
                                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                                    🔔
                                </span>
                                <div>
                                    <p className="font-semibold text-white">Follow-up Reminder</p>
                                    <p className="text-[11px] text-emerald-200/70">
                                        Call Ali Raza in 15 mins
                                    </p>
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                </div>
            </div>

            {/* Watch Demo Modal */}
            {demoOpen ? (
                <div
                    onClick={() => setDemoOpen(false)}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-xl rounded-3xl border border-emerald-500/30 bg-[#061811] p-6 text-white shadow-2xl"
                    >
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-bold">ConnectFlow Quick Tour</h3>
                            <button
                                type="button"
                                onClick={() => setDemoOpen(false)}
                                className="text-emerald-200/70 hover:text-white"
                            >
                                ✕
                            </button>
                        </div>
                        <p className="mt-2 text-sm text-emerald-100/70">
                            Try the interactive Team Inbox on the right, or create a free
                            workspace in 2 minutes to test with your own WhatsApp number.
                        </p>
                        <div className="mt-5 flex justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => setDemoOpen(false)}
                                className="rounded-xl border border-white/15 px-4 py-2 text-sm"
                            >
                                Close
                            </button>
                            <Link
                                href="/signup"
                                className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-[#03140d]"
                            >
                                Start free trial →
                            </Link>
                        </div>
                    </div>
                </div>
            ) : null}
        </section>
    );
}