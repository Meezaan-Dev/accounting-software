import { redirect } from "next/navigation";

import { AccountingApp } from "@/features/accounting/components/AccountingApp";
import { getCurrentUser } from "@/services/auth";

export default async function DashboardPage() {
    const user = await getCurrentUser();

    if (!user) {
        redirect("/");
    }

    return (
        <AccountingApp email={user.email} section="dashboard" uid={user.uid} />
    );
}
