"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";

const navLinks = [
    { label: "Features", href: "#features" },
    { label: "How it helps", href: "#how-it-helps" },
    { label: "FAQ", href: "#faq" },
];

type NavbarProps = {
    onAuthClick: (mode: "login" | "register") => void;
};

export default function Navbar({ onAuthClick }: NavbarProps) {
    const [scrolled, setScrolled] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const navRef = useRef<HTMLElement>(null);

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 24);
        handleScroll();
        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    useEffect(() => {
        document.body.style.overflow = mobileOpen ? "hidden" : "";
        return () => {
            document.body.style.overflow = "";
        };
    }, [mobileOpen]);

    const closeMobile = useCallback(() => setMobileOpen(false), []);

    useEffect(() => {
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") closeMobile();
        };
        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, [closeMobile]);

    useEffect(() => {
        const handleClick = (e: MouseEvent) => {
            if (
                mobileOpen &&
                navRef.current &&
                !navRef.current.contains(e.target as Node)
            ) {
                closeMobile();
            }
        };
        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, [mobileOpen, closeMobile]);

    return (
        <motion.nav
            ref={navRef}
            animate={{
                maxWidth: scrolled ? 860 : "100%",
                borderRadius: scrolled ? 9999 : 0,
                marginTop: scrolled ? 12 : 0,
                paddingLeft: scrolled ? 16 : 0,
                paddingRight: scrolled ? 16 : 0,
            }}
            className="fixed top-0 left-0 right-0 z-50 mx-auto"
            transition={{ duration: 0.3, ease: "easeOut" }}
        >
            <div
                className={`mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8 ${
                    scrolled
                        ? "rounded-full border border-gray-200/80 bg-white/80 shadow-lg backdrop-blur-md"
                        : "bg-transparent"
                }`}
            >
                <a
                    className="text-lg font-semibold tracking-tight text-gray-900"
                    href="#home"
                    onClick={closeMobile}
                >
                    Prototype Starter
                </a>

                <div className="hidden items-center gap-1 md:flex">
                    {navLinks.map((link) => (
                        <a
                            className="rounded-lg px-3 py-2 text-sm font-medium text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
                            href={link.href}
                            key={link.href}
                        >
                            {link.label}
                        </a>
                    ))}
                </div>

                <div className="hidden items-center gap-2 md:flex">
                    <button
                        className="rounded-lg px-3 py-2 text-sm font-medium text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
                        onClick={() => onAuthClick("login")}
                        type="button"
                    >
                        Log in
                    </button>
                    <button
                        className="rounded-full bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-500"
                        onClick={() => onAuthClick("register")}
                        type="button"
                    >
                        Get Started
                    </button>
                </div>

                <button
                    aria-label={mobileOpen ? "Close menu" : "Open menu"}
                    className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 md:hidden"
                    onClick={() => setMobileOpen((o) => !o)}
                    type="button"
                >
                    {mobileOpen ? (
                        <X className="h-5 w-5" />
                    ) : (
                        <Menu className="h-5 w-5" />
                    )}
                </button>
            </div>

            <AnimatePresence>
                {mobileOpen ? (
                    <motion.div
                        animate={{ opacity: 1, height: "auto" }}
                        className="mx-4 mt-2 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl md:hidden"
                        exit={{ opacity: 0, height: 0 }}
                        initial={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                    >
                        <div className="flex flex-col gap-1 p-4">
                            {navLinks.map((link) => (
                                <a
                                    className="rounded-lg px-3 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                                    href={link.href}
                                    key={link.href}
                                    onClick={closeMobile}
                                >
                                    {link.label}
                                </a>
                            ))}
                            <hr className="my-2 border-gray-100" />
                            <button
                                className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-gray-600 hover:bg-gray-50"
                                onClick={() => {
                                    closeMobile();
                                    onAuthClick("login");
                                }}
                                type="button"
                            >
                                Log in
                            </button>
                            <button
                                className="rounded-full bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
                                onClick={() => {
                                    closeMobile();
                                    onAuthClick("register");
                                }}
                                type="button"
                            >
                                Get Started
                            </button>
                        </div>
                    </motion.div>
                ) : null}
            </AnimatePresence>
        </motion.nav>
    );
}
