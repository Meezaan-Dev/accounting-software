export const accountingSections = [
    "dashboard",
    "companies",
    "customers",
    "suppliers",
    "jobs",
    "documents",
    "purchases",
    "receipts",
    "reports",
    "settings",
] as const;

export type AccountingSection = (typeof accountingSections)[number];
