"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";

const faqs = [
    {
        question: "What authentication is included?",
        answer: "Google sign-in via Firebase Authentication, with server-side session cookies and CSRF protection. Protected routes redirect unauthenticated users to the landing page.",
    },
    {
        question: "How do I add a new feature module?",
        answer: "Create a folder under features/ with your page, components, and lib. Add a route under app/features/ and wire up Firestore collections with user-scoped security rules.",
    },
    {
        question: "Is Firestore required?",
        answer: "The starter is designed around Firestore for user-owned data, but you can swap the data layer. Auth and routing work independently of your database choice.",
    },
    {
        question: "Can I run everything locally?",
        answer: "Yes. Use npm run dev for the Next.js app and npm run emulators to start Firebase emulators. Firestore security rules can be tested with npm run test:rules.",
    },
    {
        question: "What UI library is used?",
        answer: "shadcn/ui components built on Radix primitives and styled with Tailwind CSS v4. The marketing page uses inline Tailwind classes matching the design system.",
    },
    {
        question: "Is this production-ready?",
        answer: "It is a prototype starter — auth and data patterns are solid, but you will want to add monitoring, error handling, and deployment config before shipping to production.",
    },
];

export default function FAQ() {
    const [openIndex, setOpenIndex] = useState<number | null>(null);

    return (
        <section
            className="bg-gray-50 px-4 py-24 sm:px-6 lg:px-8"
            id="faq"
        >
            <div className="mx-auto max-w-2xl">
                <div className="mb-14 text-center">
                    <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-medium text-blue-600">
                        FAQ
                    </div>
                    <h2 className="mb-4 text-3xl font-semibold tracking-tight text-gray-900 sm:text-4xl">
                        Common questions
                    </h2>
                    <p className="text-base leading-relaxed text-gray-500">
                        Everything you need to know before starting your next
                        prototype.
                    </p>
                </div>

                <div className="space-y-3">
                    {faqs.map((faq, i) => {
                        const isOpen = openIndex === i;
                        return (
                            <div
                                className="overflow-hidden rounded-xl border border-gray-200 bg-white"
                                key={faq.question}
                            >
                                <button
                                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                                    onClick={() =>
                                        setOpenIndex(isOpen ? null : i)
                                    }
                                    type="button"
                                >
                                    <span className="font-medium text-gray-900">
                                        {faq.question}
                                    </span>
                                    <ChevronDown
                                        className={`h-5 w-5 shrink-0 text-gray-400 transition-transform ${
                                            isOpen ? "rotate-180" : ""
                                        }`}
                                    />
                                </button>
                                <AnimatePresence initial={false}>
                                    {isOpen ? (
                                        <motion.div
                                            animate={{ height: "auto", opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            initial={{ height: 0, opacity: 0 }}
                                            transition={{ duration: 0.2 }}
                                        >
                                            <p className="px-5 pb-4 text-sm leading-relaxed text-gray-500">
                                                {faq.answer}
                                            </p>
                                        </motion.div>
                                    ) : null}
                                </AnimatePresence>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
