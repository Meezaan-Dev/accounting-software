import { redirect } from "next/navigation";
import { Calculator, LockKeyhole } from "lucide-react";

import { EmailPasswordSignInForm } from "@/components/auth/EmailPasswordSignInForm";
import { appConfig } from "@/lib/app-config";
import { getCurrentUser } from "@/services/auth";

export default async function LandingPage() {
    const user = await getCurrentUser();

    if (user) {
        redirect("/dashboard");
    }

    return (
        <main className="min-h-screen bg-background">
            <div className="grid min-h-screen lg:grid-cols-[minmax(0,0.95fr)_minmax(28rem,1fr)]">
                <section className="flex min-h-[38vh] flex-col justify-between border-b bg-zinc-950 p-8 text-white lg:min-h-screen lg:border-r lg:border-b-0 lg:p-10">
                    <div className="flex items-center gap-3">
                        <span className="flex size-10 items-center justify-center rounded-md bg-white text-zinc-950">
                            <Calculator className="size-5" />
                        </span>
                        <div>
                            <p className="text-sm font-semibold">
                                {appConfig.name}
                            </p>
                            <p className="text-xs text-zinc-400">
                                {appConfig.tagline}
                            </p>
                        </div>
                    </div>

                    <div className="max-w-xl py-12">
                        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
                            Practical company books, quotes, invoices, receipts,
                            purchases, and reports.
                        </h1>
                        <p className="mt-5 max-w-lg text-base leading-7 text-zinc-300">
                            Manage multiple companies with ZAR, VAT-aware
                            document totals, job costing, customer balances, and
                            ageing reports backed by Firebase.
                        </p>
                    </div>

                    <dl className="grid gap-4 text-sm sm:grid-cols-3">
                        <div>
                            <dt className="text-zinc-400">Currency</dt>
                            <dd className="mt-1 font-medium">ZAR</dd>
                        </div>
                        <div>
                            <dt className="text-zinc-400">Access</dt>
                            <dd className="mt-1 font-medium">Single admin</dd>
                        </div>
                        <div>
                            <dt className="text-zinc-400">Backend</dt>
                            <dd className="mt-1 font-medium">Firebase</dd>
                        </div>
                    </dl>
                </section>

                <section className="flex items-center justify-center px-6 py-10">
                    <div className="w-full max-w-md">
                        <div className="mb-8 flex size-11 items-center justify-center rounded-md border bg-muted/30">
                            <LockKeyhole className="size-5" />
                        </div>
                        <h2 className="text-3xl font-semibold tracking-tight">
                            Sign in
                        </h2>
                        <p className="mt-3 text-sm leading-6 text-muted-foreground">
                            Use the Firebase email and password admin account.
                            Account creation is intentionally disabled in this
                            MVP.
                        </p>
                        <div className="mt-8 rounded-lg border bg-card p-6">
                            <EmailPasswordSignInForm />
                        </div>
                    </div>
                </section>
            </div>
        </main>
    );
}
