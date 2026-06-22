import { notFound, redirect } from "next/navigation";

import { AccountingApp } from "@/features/accounting/components/AccountingApp";
import {
    accountingSections,
    type AccountingSection,
} from "@/features/accounting/lib/sections";
import { getCurrentUser } from "@/services/auth";

type DashboardSectionPageProps = {
    params: Promise<{ section: string }>;
};

export default async function DashboardSectionPage({
    params,
}: DashboardSectionPageProps) {
    const user = await getCurrentUser();

    if (!user) {
        redirect("/");
    }

    const { section } = await params;

    if (!accountingSections.includes(section as AccountingSection)) {
        notFound();
    }

    return (
        <AccountingApp
            email={user.email}
            section={section as AccountingSection}
            uid={user.uid}
        />
    );
}
