"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { CheckCircle2, Shield } from "lucide-react";

const steps = [
    {
        number: 1,
        title: "Clone and configure",
        desc: "Copy the repo, add your Firebase keys, and run the dev server in minutes.",
    },
    {
        number: 2,
        title: "Authenticate users",
        desc: "Google sign-in, session cookies, and protected routes are already wired up.",
    },
    {
        number: 3,
        title: "Ship your first feature",
        desc: "Add a feature module, connect Firestore, and iterate on real user data.",
    },
];

const benefits = [
    "No auth boilerplate to write from scratch",
    "Firestore security rules included and testable",
    "Modular structure scales as your prototype grows",
];

const bullets = [
    "User-owned Firestore collections per feature",
    "Server components for fast initial loads",
    "Client components only where interactivity is needed",
    "Emulator scripts for local development",
];

const prototypeIdeas = [
    { title: "Onboarding flow v2", tag: "UX" },
    { title: "Pricing page concept", tag: "Marketing" },
    { title: "Dashboard widgets", tag: "Product" },
    { title: "Mobile nav pattern", tag: "UI" },
];

const securityItems = [
    "HttpOnly session cookies",
    "CSRF token validation",
    "User-scoped Firestore paths",
    "Testable security rules",
];

export default function ProblemSolution() {
    const parallaxRef = useRef<HTMLDivElement>(null);
    const { scrollYProgress } = useScroll({
        target: parallaxRef,
        offset: ["start end", "end start"],
    });
    const cardY = useTransform(scrollYProgress, [0, 1], [40, -40]);

    return (
        <>
            <section
                className="bg-white px-4 py-24 sm:px-6 lg:px-8"
                id="how-it-helps"
            >
                <div className="mx-auto max-w-6xl">
                    <div className="mx-auto mb-16 max-w-4xl text-center">
                        <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-medium text-blue-600">
                            How it helps
                        </div>
                        <h2 className="mb-4 text-3xl font-semibold tracking-tight text-gray-900 sm:text-4xl">
                            From idea to working prototype
                        </h2>
                        <p className="text-lg leading-relaxed text-gray-500">
                            Three steps to go from empty repo to a demo you can
                            share with stakeholders.
                        </p>
                    </div>

                    <div className="mb-12 grid gap-5 sm:grid-cols-3">
                        {steps.map((step, i) => (
                            <motion.div
                                className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"
                                initial={{ opacity: 0, y: 24 }}
                                key={step.number}
                                transition={{ duration: 0.5, delay: i * 0.08 }}
                                viewport={{ once: true }}
                                whileInView={{ opacity: 1, y: 0 }}
                            >
                                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
                                    {step.number}
                                </div>
                                <h3 className="mb-2 font-semibold text-gray-900">
                                    {step.title}
                                </h3>
                                <p className="text-sm leading-relaxed text-gray-500">
                                    {step.desc}
                                </p>
                            </motion.div>
                        ))}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                        {benefits.map((benefit, i) => (
                            <motion.div
                                className="flex items-start gap-3 rounded-xl bg-gray-50/60 px-5 py-4"
                                initial={{ opacity: 0, y: 16 }}
                                key={benefit}
                                transition={{ duration: 0.4, delay: i * 0.06 }}
                                viewport={{ once: true }}
                                whileInView={{ opacity: 1, y: 0 }}
                            >
                                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
                                <p className="text-sm font-medium text-gray-700">
                                    {benefit}
                                </p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            <section
                className="overflow-hidden bg-gray-50 px-4 py-24 sm:px-6 lg:px-8"
                ref={parallaxRef}
            >
                <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2">
                    <div className="relative order-2 lg:order-1">
                        <div
                            aria-hidden
                            className="absolute -inset-4 rounded-3xl bg-blue-500/20 blur-3xl"
                        />
                        <motion.div
                            className="relative overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl"
                            style={{ y: cardY }}
                        >
                            <div className="border-b border-gray-100 bg-gray-50 px-4 py-3">
                                <p className="text-sm font-semibold text-gray-900">
                                    Prototype ideas
                                </p>
                                <p className="text-xs text-gray-500">
                                    Firestore · user-owned collection
                                </p>
                            </div>
                            <ul className="divide-y divide-gray-100 p-2">
                                {prototypeIdeas.map((idea) => (
                                    <li
                                        className="flex items-center justify-between rounded-lg px-3 py-3 hover:bg-gray-50"
                                        key={idea.title}
                                    >
                                        <span className="text-sm text-gray-800">
                                            {idea.title}
                                        </span>
                                        <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-600">
                                            {idea.tag}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </motion.div>
                    </div>

                    <div className="order-1 lg:order-2">
                        <h2 className="mb-4 text-3xl font-semibold tracking-tight text-gray-900 sm:text-4xl">
                            Capture ideas in a real workspace
                        </h2>
                        <p className="mb-8 text-lg leading-relaxed text-gray-500">
                            The included prototype feature module shows how to
                            build user-owned data flows — the same pattern you
                            will reuse for every new feature.
                        </p>
                        <ul className="space-y-4">
                            {bullets.map((bullet) => (
                                <li
                                    className="flex items-start gap-3"
                                    key={bullet}
                                >
                                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-50">
                                        <CheckCircle2 className="h-3.5 w-3.5 text-blue-600" />
                                    </span>
                                    <span className="text-gray-700">{bullet}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </section>

            <section className="bg-white px-4 py-24 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-4xl">
                    <div className="grid gap-10 rounded-3xl border border-gray-200 bg-gray-50 p-10 md:grid-cols-2 md:p-16">
                        <div>
                            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50">
                                <Shield className="h-6 w-6 text-blue-600" />
                            </div>
                            <h2 className="mb-4 text-2xl font-semibold tracking-tight text-gray-900 sm:text-3xl">
                                Security built in from day one
                            </h2>
                            <p className="leading-relaxed text-gray-500">
                                Session handling and Firestore rules are
                                configured so you can prototype with real auth
                                without cutting corners on security.
                            </p>
                        </div>
                        <ul className="space-y-4">
                            {securityItems.map((item) => (
                                <li
                                    className="flex items-center gap-3"
                                    key={item}
                                >
                                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-600">
                                        <CheckCircle2 className="h-3.5 w-3.5 text-white" />
                                    </span>
                                    <span className="font-medium text-gray-700">
                                        {item}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </section>
        </>
    );
}
