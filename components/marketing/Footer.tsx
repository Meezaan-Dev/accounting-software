"use client";

import { Github, Linkedin, Twitter } from "lucide-react";

type FooterProps = {
    onAuthClick: (mode: "login" | "register") => void;
};

const productLinks = [
    { label: "Features", href: "#features" },
    { label: "How it helps", href: "#how-it-helps" },
    { label: "FAQ", href: "#faq" },
];

const legalLinks = [
    { label: "Privacy", href: "#" },
    { label: "Terms", href: "#" },
    { label: "Cookies", href: "#" },
];

const socialLinks = [
    { icon: Twitter, href: "#", label: "Twitter" },
    { icon: Github, href: "#", label: "GitHub" },
    { icon: Linkedin, href: "#", label: "LinkedIn" },
];

export default function Footer({ onAuthClick }: FooterProps) {
    return (
        <>
            <section className="bg-gray-50 px-4 py-24 sm:px-6 lg:px-8">
                <div className="relative mx-auto max-w-4xl overflow-hidden rounded-3xl bg-blue-600 px-10 py-16 text-center shadow-xl">
                    <div
                        aria-hidden
                        className="pointer-events-none absolute -top-20 -left-20 h-40 w-40 rounded-full bg-white/10 blur-3xl"
                    />
                    <div
                        aria-hidden
                        className="pointer-events-none absolute -right-20 -bottom-20 h-40 w-40 rounded-full bg-white/10 blur-3xl"
                    />

                    <h2 className="relative text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                        Ready to build your next prototype?
                    </h2>
                    <p className="relative mx-auto mt-4 max-w-lg text-lg text-white/75">
                        Start with a production-quality foundation and focus on
                        what makes your product unique.
                    </p>
                    <button
                        className="relative mt-8 rounded-full bg-white px-8 py-3.5 text-base font-semibold text-blue-600 shadow-lg transition-colors hover:bg-blue-50"
                        onClick={() => onAuthClick("register")}
                        type="button"
                    >
                        Get Started Free
                    </button>
                    <p className="relative mt-4 text-sm text-white/50">
                        No credit card required · Open source starter
                    </p>
                </div>
            </section>

            <footer className="border-t border-gray-200 bg-white px-4 py-16 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-6xl">
                    <div className="grid gap-10 md:grid-cols-4">
                        <div className="md:col-span-2">
                            <p className="text-lg font-semibold text-gray-900">
                                Prototype Starter
                            </p>
                            <p className="mt-2 max-w-sm text-sm leading-relaxed text-gray-500">
                                A clean Next.js foundation for fast product
                                prototypes with auth, data, and modular
                                features.
                            </p>
                        </div>

                        <div>
                            <p className="mb-4 text-sm font-semibold text-gray-900">
                                Product
                            </p>
                            <ul className="space-y-3">
                                {productLinks.map((link) => (
                                    <li key={link.href}>
                                        <a
                                            className="text-sm text-gray-500 transition-colors hover:text-gray-900"
                                            href={link.href}
                                        >
                                            {link.label}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div>
                            <p className="mb-4 text-sm font-semibold text-gray-900">
                                Legal
                            </p>
                            <ul className="space-y-3">
                                {legalLinks.map((link) => (
                                    <li key={link.label}>
                                        <a
                                            className="text-sm text-gray-500 transition-colors hover:text-gray-900"
                                            href={link.href}
                                        >
                                            {link.label}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>

                    <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-gray-100 pt-8 sm:flex-row">
                        <p className="text-sm text-gray-400">
                            © {new Date().getFullYear()} Prototype Starter. All
                            rights reserved.
                        </p>
                        <div className="flex gap-3">
                            {socialLinks.map((social) => (
                                <a
                                    aria-label={social.label}
                                    className="flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 text-gray-400 transition-colors hover:border-gray-300 hover:text-gray-600"
                                    href={social.href}
                                    key={social.label}
                                >
                                    <social.icon className="h-4 w-4" />
                                </a>
                            ))}
                        </div>
                    </div>
                </div>
            </footer>
        </>
    );
}
