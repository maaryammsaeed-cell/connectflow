"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";

function Counter({ target, suffix = "" }) {
    const ref = useRef(null);
    const inView = useInView(ref, { once: true, margin: "-60px" });
    const [val, setVal] = useState(0);

    useEffect(() => {
        if (!inView || target === 0) return;
        let start = 0;
        const duration = 900;
        const stepTime = 20;
        const increment = target / (duration / stepTime);

        const timer = setInterval(() => {
            start += increment;
            if (start >= target) {
                setVal(target);
                clearInterval(timer);
            } else {
                setVal(Math.floor(start));
            }
        }, stepTime);

        return () => clearInterval(timer);
    }, [inView, target]);

    return (
        <span ref={ref}>
            {target === 0 ? 0 : val}
            {suffix}
        </span>
    );
}

const STATS = [
    {
        target: 3,
        suffix: "x",
        title: "Faster replies",
        sub: "No message missed",
    },
    {
        target: 100,
        suffix: "%",
        title: "Messages & customers",
        sub: "In one place",
    },
    {
        target: 0,
        suffix: "",
        title: "Leads left without",
        sub: "a follow-up",
    },
];

export default function StatsSection() {
    return (
        <section className="relative mx-auto max-w-6xl px-5 py-6 lg:px-8">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.55 }}
                className="grid divide-y divide-emerald-500/15 rounded-3xl border border-emerald-500/20 bg-[#061811]/80 shadow-2xl backdrop-blur-xl sm:grid-cols-3 sm:divide-x sm:divide-y-0"
            >
                {STATS.map((s) => (
                    <div key={s.title} className="px-6 py-8 text-center">
                        <div className="bg-gradient-to-b from-white to-emerald-300 bg-clip-text text-4xl font-extrabold text-transparent sm:text-5xl">
                            <Counter target={s.target} suffix={s.suffix} />
                        </div>
                        <p className="mt-2 text-sm font-medium text-emerald-100/85">
                            {s.title}
                        </p>
                        <p className="text-xs text-emerald-100/50">{s.sub}</p>
                    </div>
                ))}
            </motion.div>
        </section>
    );
}