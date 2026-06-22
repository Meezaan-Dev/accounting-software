import "server-only";

import {
    applicationDefault,
    cert,
    getApps,
    initializeApp,
} from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

function getConfiguredValue(value: string | undefined) {
    if (
        !value ||
        value.startsWith("your_") ||
        value.includes("example") ||
        value.includes("YOUR_PRIVATE_KEY")
    ) {
        return undefined;
    }

    return value;
}

function getAdminCredential(projectId: string) {
    const clientEmail = getConfiguredValue(
        process.env.FIREBASE_ADMIN_CLIENT_EMAIL
    );
    const privateKey = getConfiguredValue(
        process.env.FIREBASE_ADMIN_PRIVATE_KEY
    )?.replace(/\\n/g, "\n");

    if (clientEmail && privateKey) {
        return cert({ projectId, clientEmail, privateKey });
    }

    if (
        process.env.GOOGLE_APPLICATION_CREDENTIALS ||
        process.env.FIREBASE_CONFIG
    ) {
        return applicationDefault();
    }

    throw new Error(
        "Firebase Admin service account is not configured. Replace FIREBASE_ADMIN_CLIENT_EMAIL and FIREBASE_ADMIN_PRIVATE_KEY with values from Firebase Console > Project settings > Service accounts."
    );
}

function getAdminApp() {
    if (getApps().length > 0) {
        return getApps()[0];
    }

    const projectId =
        getConfiguredValue(process.env.FIREBASE_ADMIN_PROJECT_ID) ??
        getConfiguredValue(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID);

    if (!projectId) {
        throw new Error("FIREBASE_ADMIN_PROJECT_ID is not configured.");
    }

    if (process.env.FIREBASE_AUTH_EMULATOR_HOST) {
        return initializeApp({ projectId });
    }

    return initializeApp({
        credential: getAdminCredential(projectId),
        projectId,
    });
}

export function getFirebaseAdminAuth() {
    return getAuth(getAdminApp());
}
