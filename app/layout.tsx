import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
    title: "AK Accounting",
    description:
        "A Firebase-backed South African accounting MVP for companies, customers, documents, purchases, receipts, and reports.",
    keywords: [
        "Next.js",
        "Firebase",
        "Firestore",
        "Accounting",
        "Invoices",
        "South Africa",
        "VAT",
        "ZAR",
        "React",
        "TypeScript",
    ],
    authors: [{ name: "CodeLab Davis" }],
    creator: "CodeLab Davis",
    openGraph: {
        type: "website",
        locale: "en_ZA",
        title: "AK Accounting",
        description:
            "A Firebase-backed South African accounting MVP for practical bookkeeping workflows.",
        siteName: "AK Accounting",
    },
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en">
            <body className="antialiased">{children}</body>
        </html>
    );
}
