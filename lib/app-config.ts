const configuredName = process.env.NEXT_PUBLIC_APP_NAME?.trim();
const configuredTagline = process.env.NEXT_PUBLIC_APP_TAGLINE?.trim();

export const appConfig = {
    name: configuredName || "Dashboard",
    tagline: configuredTagline || "Control your business from anywhere",
} as const;
