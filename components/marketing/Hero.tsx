"use client";

import { motion } from "framer-motion";
import {
    Database,
    Layers3,
    Shield,
    Sparkles,
    Zap,
} from "lucide-react";

type HeroProps = {
    onAuthClick: (mode: "login" | "register") => void;
};

const moduleCards = [
    {
        icon: Shield,
        label: "Auth",
        value: "Google + sessions",
        color: "from-blue-500/20 to-blue-600/5",
    },
    {
        icon: Database,
        label: "Firestore",
        value: "User-owned data",
        color: "from-violet-500/20 to-violet-600/5",
    },
    {
        icon: Layers3,
        label: "Features",
        value: "Modular routes",
        color: "from-emerald-500/20 to-emerald-600/5",
    },
];

const featureItems = [
    { name: "Prototype ideas", status: "Active" },
    { name: "Dashboard shell", status: "Active" },
    { name: "API routes", status: "Ready" },
    { name: "Firestore rules", status: "Ready" },
];

const moduleBars = [
    { label: "Auth", height: 72 },
    { label: "Data", height: 88 },
    { label: "UI", height: 64 },
    { label: "API", height: 56 },
    { label: "Tests", height: 40 },
];

export default function Hero({ onAuthClick }: HeroProps) {
    return (
        <section
            className="relative overflow-hidden bg-white px-4 pt-32 pb-32 sm:px-6 md:pt-44 md:pb-44 lg:px-8"
            id="home"
        >
            <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(37,99,235,0.12),transparent)]"
            />

            <div className="relative mx-auto max-w-6xl">
                <motion.div
                    animate={{ opacity: 1, y: 0 }}
                    className="mx-auto max-w-4xl text-center"
                    initial={{ opacity: 0, y: 24 }}
                    transition={{ duration: 0.6 }}
                >
                    <div className="mb-6 inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-medium text-blue-600">
                        <Sparkles className="h-3.5 w-3.5" />
                        Next.js + Firebase starter
                    </div>

                    <h1 className="text-5xl font-semibold tracking-tight text-gray-900 sm:text-6xl lg:text-7xl">
                        Build product prototypes{" "}
                        <span className="text-blue-600">faster</span>
                    </h1>

                    <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-gray-500">
                        A clean foundation with Google authentication, secure
                        server sessions, user-owned Firestore data, and a
                        modular feature structure that stays easy to grow.
                    </p>

                    <div className="mt-10 flex justify-center">
                        <button
                            className="rounded-full bg-blue-600 px-8 py-3.5 text-base font-semibold text-white shadow-lg transition-colors hover:bg-blue-500"
                            onClick={() => onAuthClick("register")}
                            type="button"
                        >
                            Get Started Free
                        </button>
                    </div>
                </motion.div>

                <motion.div
                    animate={{ opacity: 1, y: 0 }}
                    className="mx-auto mt-20 max-w-5xl"
                    initial={{ opacity: 0, y: 24 }}
                    transition={{ duration: 0.6, delay: 0.2 }}
                >
                    <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-2xl">
                        <div className="flex items-center gap-2 border-b border-gray-100 bg-gray-50/80 px-4 py-3">
                            <div className="flex gap-1.5">
                                <span className="h-3 w-3 rounded-full bg-red-400" />
                                <span className="h-3 w-3 rounded-full bg-amber-400" />
                                <span className="h-3 w-3 rounded-full bg-emerald-400" />
                            </div>
                            <div className="mx-auto flex h-7 max-w-xs flex-1 items-center justify-center rounded-md bg-white px-3 text-xs text-gray-400">
                                prototype-starter.app/dashboard
                            </div>
                        </div>

                        <div className="p-6">
                            <div className="grid gap-4 sm:grid-cols-3">
                                {moduleCards.map((card) => (
                                    <div
                                        className={`rounded-xl border border-gray-100 bg-gradient-to-br ${card.color} p-4`}
                                        key={card.label}
                                    >
                                        <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg bg-white shadow-sm">
                                            <card.icon className="h-4 w-4 text-blue-600" />
                                        </div>
                                        <p className="text-xs font-medium text-gray-500">
                                            {card.label}
                                        </p>
                                        <p className="mt-0.5 text-sm font-semibold text-gray-900">
                                            {card.value}
                                        </p>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-4 grid gap-4 lg:grid-cols-2">
                                <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
                                    <div className="mb-3 flex items-center gap-2">
                                        <Zap className="h-4 w-4 text-blue-600" />
                                        <span className="text-sm font-semibold text-gray-900">
                                            Feature modules
                                        </span>
                                    </div>
                                    <ul className="space-y-2">
                                        {featureItems.map((item) => (
                                            <li
                                                className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-sm"
                                                key={item.name}
                                            >
                                                <span className="text-gray-700">
                                                    {item.name}
                                                </span>
                                                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-600">
                                                    {item.status}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
                                    <p className="mb-4 text-sm font-semibold text-gray-900">
                                        Stack coverage
                                    </p>
                                    <div className="flex h-36 items-end justify-between gap-2 px-2">
                                        {moduleBars.map((bar) => (
                                            <div
                                                className="flex flex-1 flex-col items-center gap-2"
                                                key={bar.label}
                                            >
                                                <motion.div
                                                    animate={{
                                                        height: bar.height,
                                                    }}
                                                    className="w-full rounded-t-md bg-blue-500/80"
                                                    initial={{ height: 0 }}
                                                    transition={{
                                                        duration: 0.8,
                                                        delay: 0.4,
                                                    }}
                                                />
                                                <span className="text-xs text-gray-500">
                                                    {bar.label}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </motion.div>
            </div>
        </section>
    );
}
