import "server-only";

import { cookies } from "next/headers";

import { getFirebaseAdminAuth } from "@/services/firebase/admin";

export const SESSION_COOKIE_NAME = "firebase-session";
export const CSRF_COOKIE_NAME = "firebase-csrf";
export const SESSION_DURATION_MS = 5 * 24 * 60 * 60 * 1000;

export type CurrentUser = {
    uid: string;
    email: string | null;
    displayName: string | null;
    photoURL: string | null;
};

export async function getCurrentUser(): Promise<CurrentUser | null> {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;

    if (!sessionCookie) {
        return null;
    }

    try {
        const decodedToken = await getFirebaseAdminAuth().verifySessionCookie(
            sessionCookie,
            true
        );

        return {
            uid: decodedToken.uid,
            email:
                typeof decodedToken.email === "string"
                    ? decodedToken.email
                    : null,
            displayName:
                typeof decodedToken.name === "string"
                    ? decodedToken.name
                    : null,
            photoURL:
                typeof decodedToken.picture === "string"
                    ? decodedToken.picture
                    : null,
        };
    } catch {
        return null;
    }
}
