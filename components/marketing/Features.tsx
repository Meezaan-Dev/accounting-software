"use client";

import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import {
    Blocks,
    Code2,
    Database,
    Lock,
    Palette,
    Route,
    Server,
    Shield,
} from "lucide-react";

type Feature = {
    icon: LucideIcon;
    title: string;
    desc: string;
    illustration: React.ReactNode;
};

function GridIllustration() {
    return (
        <svg
            className="h-full w-full"
            fill="none"
            viewBox="0 0 200 120"
            xmlns="http://www.w3.org/2000/svg"
        >
            <rect
                fill="url(#grid-grad)"
                height="120"
                rx="8"
                width="200"
            />
            <rect
                fill="white"
                fillOpacity="0.6"
                height="40"
                rx="4"
                width="50"
                x="20"
                y="20"
            />
            <rect
                fill="white"
                fillOpacity="0.6"
                height="40"
                rx="4"
                width="50"
                x="80"
                y="20"
            />
            <rect
                fill="white"
                fillOpacity="0.6"
                height="40"
                rx="4"
                width="50"
                x="140"
                y="20"
            />
            <rect
                fill="white"
                fillOpacity="0.4"
                height="40"
                rx="4"
                width="160"
                x="20"
                y="70"
            />
            <defs>
                <linearGradient
                    id="grid-grad"
                    x1="0"
                    x2="200"
                    y1="0"
                    y2="120"
                >
                    <stop stopColor="#dbeafe" />
                    <stop offset="1" stopColor="#eff6ff" />
                </linearGradient>
            </defs>
        </svg>
    );
}

function WaveIllustration() {
    return (
        <svg
            className="h-full w-full"
            fill="none"
            viewBox="0 0 200 120"
            xmlns="http://www.w3.org/2000/svg"
        >
            <rect
                fill="url(#wave-grad)"
                height="120"
                rx="8"
                width="200"
            />
            <path
                d="M0 80 Q50 40 100 80 T200 80 V120 H0 Z"
                fill="white"
                fillOpacity="0.5"
            />
            <circle cx="100" cy="50" fill="white" fillOpacity="0.7" r="20" />
            <defs>
                <linearGradient
                    id="wave-grad"
                    x1="0"
                    x2="200"
                    y1="0"
                    y2="120"
                >
                    <stop stopColor="#dbeafe" />
                    <stop offset="1" stopColor="#e0e7ff" />
                </linearGradient>
            </defs>
        </svg>
    );
}

const features: Feature[] = [
    {
        icon: Route,
        title: "Next.js App Router",
        desc: "File-based routing with server components, API routes, and a landing route group ready to extend.",
        illustration: <GridIllustration />,
    },
    {
        icon: Code2,
        title: "TypeScript",
        desc: "Strict typing across pages, services, and feature modules for safer iteration.",
        illustration: <WaveIllustration />,
    },
    {
        icon: Palette,
        title: "Tailwind CSS",
        desc: "Utility-first styling with Tailwind v4 and animate plugin for polished UI out of the box.",
        illustration: <GridIllustration />,
    },
    {
        icon: Blocks,
        title: "shadcn/ui ready",
        desc: "Composable UI primitives with consistent design tokens and accessible defaults.",
        illustration: <WaveIllustration />,
    },
    {
        icon: Shield,
        title: "Firebase Authentication",
        desc: "Google sign-in with popup flow, session cookies, and CSRF protection built in.",
        illustration: <GridIllustration />,
    },
    {
        icon: Database,
        title: "Cloud Firestore CRUD",
        desc: "User-owned collections with security rules and emulator support for local development.",
        illustration: <WaveIllustration />,
    },
    {
        icon: Server,
        title: "Feature modules",
        desc: "Self-contained feature folders with pages, components, and lib — easy to add or remove.",
        illustration: <GridIllustration />,
    },
    {
        icon: Lock,
        title: "Secure sessions",
        desc: "Server-side session verification on protected routes with automatic redirects.",
        illustration: <WaveIllustration />,
    },
];

export default function Features() {
    return (
        <section
            className="bg-gray-50 px-4 py-24 sm:px-6 lg:px-8"
            id="features"
        >
            <div className="mx-auto max-w-6xl">
                <div className="mx-auto mb-16 max-w-4xl text-center">
                    <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-medium text-blue-600">
                        Everything included
                    </div>
                    <h2 className="mb-4 text-3xl font-semibold tracking-tight text-gray-900 sm:text-4xl">
                        A complete starter stack
                    </h2>
                    <p className="text-lg leading-relaxed text-gray-500">
                        Skip the boilerplate and focus on your product idea.
                        Every layer is wired and ready to extend.
                    </p>
                </div>

                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {features.map((feature, i) => (
                        <motion.div
                            className="flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md"
                            initial={{ opacity: 0, y: 24 }}
                            key={feature.title}
                            transition={{ duration: 0.5, delay: i * 0.06 }}
                            viewport={{ once: true }}
                            whileInView={{ opacity: 1, y: 0 }}
                        >
                            <div className="h-44 overflow-hidden bg-gradient-to-br from-blue-50 to-indigo-50">
                                {feature.illustration}
                            </div>
                            <div className="flex flex-1 flex-col p-5">
                                <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                                    <feature.icon className="h-4 w-4" />
                                </div>
                                <h3 className="mb-2 font-semibold text-gray-900">
                                    {feature.title}
                                </h3>
                                <p className="text-sm leading-relaxed text-gray-500">
                                    {feature.desc}
                                </p>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}
