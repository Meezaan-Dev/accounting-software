import { timingSafeEqual } from "node:crypto";

import { type NextRequest, NextResponse } from "next/server";

import {
    CSRF_COOKIE_NAME,
    SESSION_COOKIE_NAME,
    SESSION_DURATION_MS,
} from "@/services/auth";
import { getFirebaseAdminAuth } from "@/services/firebase/admin";

export const runtime = "nodejs";

type SessionRequest = {
    idToken?: string;
    csrfToken?: string;
};

function getSessionError(caughtError: unknown) {
    if (
        caughtError &&
        typeof caughtError === "object" &&
        "code" in caughtError &&
        typeof caughtError.code === "string"
    ) {
        switch (caughtError.code) {
        case "app/invalid-credential":
        case "app/invalid-cert":
            return "Firebase Admin credentials are invalid.";
        case "auth/argument-error":
        case "auth/invalid-credential":
        case "auth/id-token-expired":
        case "auth/id-token-revoked":
            return "Firebase rejected the sign-in token.";
        default:
            return `Firebase session error: ${caughtError.code}`;
        }
    }

    return "Unable to create a session.";
}

function csrfMatches(request: NextRequest, submittedToken?: string) {
    const cookieToken = request.cookies.get(CSRF_COOKIE_NAME)?.value;

    if (!cookieToken || !submittedToken) {
        return false;
    }

    const cookieBuffer = Buffer.from(cookieToken);
    const submittedBuffer = Buffer.from(submittedToken);

    return (
        cookieBuffer.length === submittedBuffer.length &&
        timingSafeEqual(cookieBuffer, submittedBuffer)
    );
}

export async function POST(request: NextRequest) {
    let body: SessionRequest;

    try {
        body = (await request.json()) as SessionRequest;
    } catch {
        return NextResponse.json(
            { error: "Invalid request body." },
            { status: 400 }
        );
    }

    if (!csrfMatches(request, body.csrfToken) || !body.idToken) {
        return NextResponse.json(
            { error: "Unauthorized request." },
            { status: 401 }
        );
    }

    try {
        const adminAuth = getFirebaseAdminAuth();
        const decodedToken = await adminAuth.verifyIdToken(body.idToken);
        const signedInAt = decodedToken.auth_time * 1000;

        if (Date.now() - signedInAt > 5 * 60 * 1000) {
            return NextResponse.json(
                { error: "Recent sign-in required." },
                { status: 401 }
            );
        }

        const sessionCookie = await adminAuth.createSessionCookie(
            body.idToken,
            { expiresIn: SESSION_DURATION_MS }
        );
        const response = NextResponse.json({ status: "success" });

        response.cookies.set(SESSION_COOKIE_NAME, sessionCookie, {
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
            path: "/",
            maxAge: SESSION_DURATION_MS / 1000,
        });
        response.cookies.delete(CSRF_COOKIE_NAME);

        return response;
    } catch (caughtError) {
        console.error("Unable to create Firebase session", caughtError);

        return NextResponse.json(
            { error: getSessionError(caughtError) },
            { status: 401 }
        );
    }
}

export async function DELETE(request: NextRequest) {
    let body: Pick<SessionRequest, "csrfToken">;

    try {
        body = (await request.json()) as Pick<SessionRequest, "csrfToken">;
    } catch {
        return NextResponse.json(
            { error: "Invalid request body." },
            { status: 400 }
        );
    }

    if (!csrfMatches(request, body.csrfToken)) {
        return NextResponse.json(
            { error: "Unauthorized request." },
            { status: 401 }
        );
    }

    const response = NextResponse.json({ status: "success" });
    response.cookies.delete(SESSION_COOKIE_NAME);
    response.cookies.delete(CSRF_COOKIE_NAME);

    return response;
}
