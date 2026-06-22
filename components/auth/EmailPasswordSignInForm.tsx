"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
    browserLocalPersistence,
    setPersistence,
    signInWithEmailAndPassword,
} from "firebase/auth";
import { Loader2, LogIn } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getFirebaseAuth } from "@/services/firebase/client";

type CsrfResponse = {
    csrfToken: string;
};

export function EmailPasswordSignInForm() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError(null);
        setIsLoading(true);

        try {
            const auth = getFirebaseAuth();
            await setPersistence(auth, browserLocalPersistence);
            const result = await signInWithEmailAndPassword(
                auth,
                email.trim(),
                password
            );
            const idToken = await result.user.getIdToken();
            const csrfResponse = await fetch("/api/auth/csrf", {
                cache: "no-store",
            });

            if (!csrfResponse.ok) {
                throw new Error("Unable to start a secure session.");
            }

            const { csrfToken } = (await csrfResponse.json()) as CsrfResponse;
            const sessionResponse = await fetch("/api/auth/session", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ idToken, csrfToken }),
            });

            if (!sessionResponse.ok) {
                const body = (await sessionResponse.json()) as {
                    error?: string;
                };
                throw new Error(body.error ?? "Unable to sign in.");
            }

            router.push("/dashboard");
            router.refresh();
        } catch (caughtError) {
            setError(
                caughtError instanceof Error
                    ? caughtError.message
                    : "Unable to sign in."
            );
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <form className="space-y-5" onSubmit={handleSubmit}>
            <label className="block space-y-2 text-sm font-medium">
                Email
                <input
                    autoComplete="email"
                    className="h-11 w-full rounded-md border bg-background px-3 font-normal outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="admin@example.com"
                    required
                    type="email"
                    value={email}
                />
            </label>
            <label className="block space-y-2 text-sm font-medium">
                Password
                <input
                    autoComplete="current-password"
                    className="h-11 w-full rounded-md border bg-background px-3 font-normal outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                    onChange={(event) => setPassword(event.target.value)}
                    required
                    type="password"
                    value={password}
                />
            </label>

            {error ? (
                <p
                    className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive"
                    role="alert"
                >
                    {error}
                </p>
            ) : null}

            <Button className="h-11 w-full" disabled={isLoading} type="submit">
                {isLoading ? (
                    <Loader2 className="size-4 animate-spin" />
                ) : (
                    <LogIn className="size-4" />
                )}
                {isLoading ? "Signing in..." : "Sign in"}
            </Button>
        </form>
    );
}
