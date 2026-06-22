"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";

type AuthMode = "login" | "register";

type AuthModalsProps = {
    open: boolean;
    mode: AuthMode;
    onClose: () => void;
    onModeChange: (mode: AuthMode) => void;
};

export default function AuthModals({
    open,
    mode,
    onClose,
    onModeChange,
}: AuthModalsProps) {
    const [notice, setNotice] = useState<string | null>(null);

    useEffect(() => {
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === "Escape" && open) onClose();
        };
        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, [open, onClose]);

    useEffect(() => {
        if (!open) setNotice(null);
    }, [open]);

    useEffect(() => {
        setNotice(null);
    }, [mode]);

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setNotice("Auth is not wired in this prototype.");
    }

    return (
        <AnimatePresence>
            {open ? (
                <motion.div
                    animate={{ opacity: 1 }}
                    className="fixed inset-0 z-[100] flex items-center justify-center p-4"
                    exit={{ opacity: 0 }}
                    initial={{ opacity: 0 }}
                >
                    <motion.button
                        aria-label="Close modal"
                        className="absolute inset-0 bg-gray-900/50 backdrop-blur-sm"
                        onClick={onClose}
                        type="button"
                    />

                    <motion.div
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        className="relative w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 shadow-2xl"
                        exit={{ opacity: 0, scale: 0.95, y: 8 }}
                        initial={{ opacity: 0, scale: 0.95, y: 8 }}
                        transition={{ duration: 0.2 }}
                    >
                        <button
                            aria-label="Close"
                            className="absolute top-4 right-4 rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                            onClick={onClose}
                            type="button"
                        >
                            <X className="h-5 w-5" />
                        </button>

                        <h2 className="text-2xl font-semibold tracking-tight text-gray-900">
                            {mode === "login"
                                ? "Welcome back"
                                : "Create your account"}
                        </h2>
                        <p className="mt-2 text-sm text-gray-500">
                            {mode === "login"
                                ? "Sign in to access your prototype workspace."
                                : "Get started with your next product prototype."}
                        </p>

                        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
                            <div>
                                <label
                                    className="mb-1.5 block text-sm font-medium text-gray-700"
                                    htmlFor="auth-email"
                                >
                                    Email
                                </label>
                                <input
                                    className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                    id="auth-email"
                                    placeholder="you@example.com"
                                    type="email"
                                />
                            </div>
                            <div>
                                <label
                                    className="mb-1.5 block text-sm font-medium text-gray-700"
                                    htmlFor="auth-password"
                                >
                                    Password
                                </label>
                                <input
                                    className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                    id="auth-password"
                                    placeholder="••••••••"
                                    type="password"
                                />
                            </div>
                            {mode === "register" ? (
                                <div>
                                    <label
                                        className="mb-1.5 block text-sm font-medium text-gray-700"
                                        htmlFor="auth-confirm"
                                    >
                                        Confirm password
                                    </label>
                                    <input
                                        className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                        id="auth-confirm"
                                        placeholder="••••••••"
                                        type="password"
                                    />
                                </div>
                            ) : null}

                            {notice ? (
                                <p
                                    className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700"
                                    role="status"
                                >
                                    {notice}
                                </p>
                            ) : null}

                            <button
                                className="w-full rounded-full bg-blue-600 px-8 py-3 text-base font-semibold text-white shadow-lg transition-colors hover:bg-blue-500"
                                type="submit"
                            >
                                {mode === "login"
                                    ? "Continue"
                                    : "Create account"}
                            </button>
                        </form>

                        <p className="mt-6 text-center text-sm text-gray-500">
                            {mode === "login" ? (
                                <>
                                    Don&apos;t have an account?{" "}
                                    <button
                                        className="font-medium text-blue-600 hover:text-blue-500"
                                        onClick={() => onModeChange("register")}
                                        type="button"
                                    >
                                        Sign up
                                    </button>
                                </>
                            ) : (
                                <>
                                    Already have an account?{" "}
                                    <button
                                        className="font-medium text-blue-600 hover:text-blue-500"
                                        onClick={() => onModeChange("login")}
                                        type="button"
                                    >
                                        Log in
                                    </button>
                                </>
                            )}
                        </p>
                    </motion.div>
                </motion.div>
            ) : null}
        </AnimatePresence>
    );
}
