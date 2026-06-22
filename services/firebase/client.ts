"use client";

import { getApp, getApps, initializeApp } from "firebase/app";
import {
    connectAuthEmulator,
    getAuth,
    type Auth,
} from "firebase/auth";
import {
    connectFirestoreEmulator,
    getFirestore,
    type Firestore,
} from "firebase/firestore";

const firebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

let emulatorConnectionsInitialized = false;

function requireFirebaseConfig() {
    const missing = Object.entries(firebaseConfig)
        .filter(([, value]) => !value)
        .map(([key]) => key);

    if (missing.length > 0) {
        throw new Error(
            `Firebase is not configured. Missing: ${missing.join(", ")}`
        );
    }
}

type FirebaseClients = {
    auth: Auth;
    db: Firestore;
};

function initializeFirebase(): FirebaseClients {
    requireFirebaseConfig();

    const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    const auth = getAuth(app);
    const db = getFirestore(app);

    if (
        process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === "true" &&
        !emulatorConnectionsInitialized
    ) {
        connectAuthEmulator(auth, "http://127.0.0.1:9099", {
            disableWarnings: true,
        });
        connectFirestoreEmulator(db, "127.0.0.1", 8080);
        emulatorConnectionsInitialized = true;
    }

    return { auth, db };
}

export function getFirebaseAuth() {
    return initializeFirebase().auth;
}

export function getFirebaseDb() {
    return initializeFirebase().db;
}
