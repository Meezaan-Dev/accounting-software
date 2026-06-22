"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getFirebaseAuth } from "@/services/firebase/client";

export function SignOutButton() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);

    async function handleSignOut() {
        setIsLoading(true);

        try {
            const csrfResponse = await fetch("/api/auth/csrf", {
                cache: "no-store",
            });
            const { csrfToken } = (await csrfResponse.json()) as {
                csrfToken: string;
            };

            await fetch("/api/auth/session", {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ csrfToken }),
            });
            await signOut(getFirebaseAuth());
        } finally {
            router.push("/");
            router.refresh();
        }
    }

    return (
        <Button
            disabled={isLoading}
            onClick={handleSignOut}
            type="button"
            variant="outline"
        >
            <LogOut className="size-4" />
            {isLoading ? "Signing out..." : "Sign out"}
        </Button>
    );
}
