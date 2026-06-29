"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FirebaseError } from "firebase/app";
import { onAuthStateChanged } from "firebase/auth";
import {
    AlertCircle,
    Building2,
    CheckCircle2,
    ClipboardList,
    Eye,
    FileText,
    FolderKanban,
    LayoutDashboard,
    Loader2,
    Menu,
    Pencil,
    Plus,
    Receipt,
    Settings,
    ShoppingCart,
    Trash2,
    Upload,
    Users,
    X,
} from "lucide-react";

import { SignOutButton } from "@/components/auth/SignOutButton";
import { Button } from "@/components/ui/button";
import { DocumentPreviewDialog } from "@/features/accounting/components/DocumentPreview";
import { appConfig } from "@/lib/app-config";
import { getFirebaseAuth } from "@/services/firebase/client";
import { prepareCompanyLogo } from "@/services/company-logo";
import {
    calculateDocumentTotals,
    createCompany,
    createContact,
    createExpenseCategory,
    createFinancialDocument,
    createJob,
    createPurchase,
    createReceipt,
    deleteAccountingRecord,
    deleteCompany,
    deleteFinancialDocument,
    formatMoney,
    roundMoney,
    subscribeToAccountingData,
    updateCompany,
    updateFinancialDocument,
    DEFAULT_DOCUMENT_TERMS,
    type AccountingData,
    type CompanyInput,
    type CompanyProfile,
    type ContactInput,
    type ContactRecord,
    type DocumentInput,
    type DocumentLine,
    type DocumentStatus,
    type DocumentType,
    type FinancialDocument,
    type JobInput,
    type PurchaseInput,
    type ReceiptInput,
    type VatMode,
} from "@/features/accounting/lib/accounting";
import type { AccountingSection } from "@/features/accounting/lib/sections";

type AccountingAppProps = {
    uid: string;
    email: string | null;
    section: AccountingSection;
};

type NotificationState = {
    kind: "success" | "error";
    message: string;
};

const emptyData: AccountingData = {
    companies: [],
    customers: [],
    suppliers: [],
    jobs: [],
    documents: [],
    purchases: [],
    receipts: [],
    expenseCategories: [],
};

const sectionLinks: Array<{
    label: string;
    href: string;
    section: AccountingSection;
    icon: React.ComponentType<{ className?: string }>;
}> = [
    {
        label: "Dashboard",
        href: "/dashboard",
        section: "dashboard",
        icon: LayoutDashboard,
    },
    {
        label: "Companies",
        href: "/dashboard/companies",
        section: "companies",
        icon: Building2,
    },
    {
        label: "Customers",
        href: "/dashboard/customers",
        section: "customers",
        icon: Users,
    },
    {
        label: "Suppliers",
        href: "/dashboard/suppliers",
        section: "suppliers",
        icon: ClipboardList,
    },
    {
        label: "Jobs",
        href: "/dashboard/jobs",
        section: "jobs",
        icon: FolderKanban,
    },
    {
        label: "Documents",
        href: "/dashboard/documents",
        section: "documents",
        icon: FileText,
    },
    {
        label: "Purchases",
        href: "/dashboard/purchases",
        section: "purchases",
        icon: ShoppingCart,
    },
    {
        label: "Receipts",
        href: "/dashboard/receipts",
        section: "receipts",
        icon: Receipt,
    },
    {
        label: "Reports",
        href: "/dashboard/reports",
        section: "reports",
        icon: Menu,
    },
    {
        label: "Settings",
        href: "/dashboard/settings",
        section: "settings",
        icon: Settings,
    },
];

const today = new Date().toISOString().slice(0, 10);

const defaultCompanyInput: CompanyInput = {
    name: "",
    registrationNumber: "",
    vatNumber: "",
    address: "",
    email: "",
    phone: "",
    website: "",
    logoUrl: "",
    bankName: "",
    accountHolder: "",
    accountNumber: "",
    branchCode: "",
    accountType: "",
    bankReference: "Use the document reference as payment reference",
    documentReferencePrefix: "786",
    defaultQuotationTerms: DEFAULT_DOCUMENT_TERMS,
    defaultInvoiceTerms: DEFAULT_DOCUMENT_TERMS,
};

const defaultContactInput: ContactInput = {
    name: "",
    companyName: "",
    email: "",
    phone: "",
    vatNumber: "",
    address: "",
    notes: "",
};

const defaultJobInput: JobInput = {
    name: "",
    customerId: "",
    status: "active",
    description: "",
};

const defaultLine: DocumentLine = {
    description: "",
    quantity: 1,
    unitPrice: 0,
    discount: 0,
    vatRate: 15,
};

function getFriendlyError(
    error: unknown,
    options?: {
        browserAuthMatchesSession?: boolean;
    }
) {
    if (error instanceof FirebaseError && error.code === "permission-denied") {
        if (options?.browserAuthMatchesSession) {
            return "Firestore denied the operation. You are signed in, so the live Firestore security rules are likely stale or not deployed for this project.";
        }

        return "Firestore denied the operation. Check that you are signed in and that Firestore security rules are deployed.";
    }

    return error instanceof Error ? error.message : "Something went wrong.";
}

function getDocumentLabel(type: DocumentType) {
    return type
        .split("_")
        .map((part) => part[0].toUpperCase() + part.slice(1))
        .join(" ");
}

function suggestDocumentNumber(
    type: DocumentType,
    documents: FinancialDocument[]
) {
    const prefix: Record<DocumentType, string> = {
        quotation: "QUO",
        sales_order: "SO",
        deposit_invoice: "DEP",
        invoice: "INV",
    };
    const highest = documents
        .filter((document) => document.type === type)
        .reduce((current, document) => {
            const value = Number(document.documentNumber.split("-").pop());
            return Number.isFinite(value) ? Math.max(current, value) : current;
        }, 0);
    return `${prefix[type]}-${String(highest + 1).padStart(4, "0")}`;
}

function isInvoice(document: FinancialDocument) {
    return document.type === "invoice" || document.type === "deposit_invoice";
}

function customerName(customers: ContactRecord[], id: string) {
    const customer = customers.find((record) => record.id === id);
    return customer?.companyName || customer?.name || "Unassigned";
}

function daysBetween(dateString: string) {
    if (!dateString) return 0;
    const date = new Date(`${dateString}T00:00:00`);
    const now = new Date(`${today}T00:00:00`);
    return Math.max(
        0,
        Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24))
    );
}

function getAgeBucket(document: FinancialDocument) {
    const days = daysBetween(document.dueDate || document.issueDate);
    if (days <= 29) return "current";
    if (days <= 59) return "30";
    if (days <= 89) return "60";
    return "90";
}

export function AccountingApp({ uid, email, section }: AccountingAppProps) {
    const router = useRouter();
    const [data, setData] = useState<AccountingData>(emptyData);
    const [activeCompanyId, setActiveCompanyId] = useState<string | null>(null);
    const [clientAuthUid, setClientAuthUid] = useState<string | null>(null);
    const [clientAuthReady, setClientAuthReady] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [notification, setNotification] = useState<NotificationState | null>(
        null
    );

    useEffect(() => {
        if (!notification || notification.kind === "error") {
            return;
        }

        const timeoutId = window.setTimeout(() => {
            setNotification((current) =>
                current?.message === notification.message ? null : current
            );
        }, 4000);

        return () => window.clearTimeout(timeoutId);
    }, [notification]);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(getFirebaseAuth(), (user) => {
            setClientAuthUid(user?.uid ?? null);
            setClientAuthReady(true);
        });

        return unsubscribe;
    }, []);

    useEffect(() => {
        if (!clientAuthReady) {
            return;
        }

        if (clientAuthUid !== uid) {
            setData(emptyData);
            setIsLoading(false);
            setNotification({
                kind: "error",
                message:
                    "Your secure session is active, but Firebase browser auth is not connected. Sign out, then sign in again so Firestore can use your account.",
            });
            return;
        }

        setIsLoading(true);
        const unsubscribe = subscribeToAccountingData(
            uid,
            activeCompanyId,
            (nextData) => {
                setData(nextData);
                setIsLoading(false);
                setNotification((current) =>
                    current?.kind === "error" ? null : current
                );
            },
            (snapshotError) => {
                setNotification({
                    kind: "error",
                    message: getFriendlyError(snapshotError, {
                        browserAuthMatchesSession,
                    }),
                });
                setIsLoading(false);
            }
        );

        return unsubscribe;
    }, [activeCompanyId, clientAuthReady, clientAuthUid, uid]);

    useEffect(() => {
        if (!activeCompanyId && data.companies.length > 0) {
            setActiveCompanyId(data.companies[0].id);
        }
    }, [activeCompanyId, data.companies]);

    const activeCompany = data.companies.find(
        (company) => company.id === activeCompanyId
    );

    const reports = useMemo(() => buildReports(data), [data]);
    const browserAuthMatchesSession = clientAuthUid === uid;

    async function runAction(
        successMessage: string,
        action: () => Promise<void>
    ) {
        setIsSaving(true);
        setNotification(null);

        try {
            await action();
            setNotification({
                kind: "success",
                message: successMessage,
            });
            return true;
        } catch (caughtError) {
            setNotification({
                kind: "error",
                message: getFriendlyError(caughtError, {
                    browserAuthMatchesSession,
                }),
            });
            return false;
        } finally {
            setIsSaving(false);
        }
    }

    function requireCompany() {
        if (!activeCompanyId) {
            throw new Error("Create or select a company first.");
        }

        return activeCompanyId;
    }

    return (
        <div className="min-h-screen bg-muted/30">
            <aside className="fixed inset-y-0 left-0 hidden w-64 border-r bg-background xl:block">
                <div className="flex h-full flex-col">
                    <div className="border-b p-5">
                        <Link
                            className="flex items-center gap-3"
                            href="/dashboard"
                        >
                            <span className="flex size-10 items-center justify-center rounded-md bg-primary text-primary-foreground">
                                <Building2 className="size-5" />
                            </span>
                            <span>
                                <span className="block font-semibold">
                                    {appConfig.name}
                                </span>
                                <span className="block text-xs text-muted-foreground">
                                    {appConfig.tagline}
                                </span>
                            </span>
                        </Link>
                    </div>

                    <nav className="flex-1 space-y-1 p-3">
                        {sectionLinks.map((item) => {
                            const Icon = item.icon;
                            const active = item.section === section;

                            return (
                                <Link
                                    className={`flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors ${
                                        active
                                            ? "bg-primary text-primary-foreground"
                                            : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                    }`}
                                    href={item.href}
                                    key={item.section}
                                >
                                    <Icon className="size-4" />
                                    {item.label}
                                </Link>
                            );
                        })}
                    </nav>

                    <div className="border-t p-4 text-xs text-muted-foreground">
                        Signed in as
                        <span className="mt-1 block break-all font-medium text-foreground">
                            {email ?? uid}
                        </span>
                    </div>
                </div>
            </aside>

            <main className="xl:pl-64">
                <header className="sticky top-0 z-20 border-b bg-background/95 px-4 py-4 backdrop-blur sm:px-6">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <p className="text-sm text-muted-foreground">
                                {activeCompany?.name ?? "No company selected"}
                            </p>
                            <h1 className="text-2xl font-semibold tracking-tight">
                                {sectionLinks.find(
                                    (item) => item.section === section
                                )?.label ?? "Dashboard"}
                            </h1>
                        </div>

                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                            <select
                                className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
                                onChange={(event) =>
                                    setActiveCompanyId(
                                        event.target.value || null
                                    )
                                }
                                value={activeCompanyId ?? ""}
                            >
                                <option value="">Select company</option>
                                {data.companies.map((company) => (
                                    <option key={company.id} value={company.id}>
                                        {company.name}
                                    </option>
                                ))}
                            </select>
                            <SignOutButton />
                        </div>
                    </div>

                    <nav className="mt-4 flex gap-2 overflow-x-auto pb-1 xl:hidden">
                        {sectionLinks.map((item) => (
                            <Link
                                className={`shrink-0 rounded-md px-3 py-2 text-sm font-medium ${
                                    item.section === section
                                        ? "bg-primary text-primary-foreground"
                                        : "border bg-background"
                                }`}
                                href={item.href}
                                key={item.section}
                            >
                                {item.label}
                            </Link>
                        ))}
                    </nav>
                </header>

                <div className="space-y-6 p-4 sm:p-6">
                    {isLoading ? (
                        <Panel>
                            <p className="text-sm text-muted-foreground">
                                Loading accounting workspace...
                            </p>
                        </Panel>
                    ) : section === "dashboard" ? (
                        <DashboardSection
                            activeCompany={activeCompany}
                            data={data}
                            reports={reports}
                            routeTo={(nextSection) =>
                                router.push(
                                    nextSection === "dashboard"
                                        ? "/dashboard"
                                        : `/dashboard/${nextSection}`
                                )
                            }
                        />
                    ) : section === "companies" ? (
                        <CompaniesSection
                            activeCompany={activeCompany}
                            companies={data.companies}
                            isSaving={isSaving}
                            onSave={(input, companyId) =>
                                runAction(
                                    "Company profile saved.",
                                    async () => {
                                        if (companyId) {
                                            await updateCompany(
                                                uid,
                                                companyId,
                                                input
                                            );
                                        } else {
                                            await createCompany(uid, input);
                                        }
                                    }
                                )
                            }
                            onDeleteCompany={(company) =>
                                runAction("Company deleted.", async () => {
                                    await deleteCompany(uid, company.id);
                                    const nextCompany = data.companies.find(
                                        (record) => record.id !== company.id
                                    );
                                    if (activeCompanyId === company.id) {
                                        setActiveCompanyId(
                                            nextCompany?.id ?? null
                                        );
                                    }
                                })
                            }
                            onUploadLogo={(file, input, companyId) =>
                                runAction("Company logo saved.", async () => {
                                    const logoUrl =
                                        await prepareCompanyLogo(file);
                                    await updateCompany(uid, companyId, {
                                        ...input,
                                        logoUrl,
                                    });
                                })
                            }
                            setActiveCompanyId={setActiveCompanyId}
                        />
                    ) : !activeCompanyId ? (
                        <EmptyCompanyState />
                    ) : section === "customers" ? (
                        <ContactsSection
                            contacts={data.customers}
                            isSaving={isSaving}
                            label="customer"
                            onCreate={(input) =>
                                runAction("Customer saved.", () =>
                                    createContact(
                                        uid,
                                        requireCompany(),
                                        "customers",
                                        input
                                    )
                                )
                            }
                            onDelete={(recordId) =>
                                runAction("Customer deleted.", () =>
                                    deleteAccountingRecord(
                                        uid,
                                        requireCompany(),
                                        "customers",
                                        recordId
                                    )
                                )
                            }
                        />
                    ) : section === "suppliers" ? (
                        <ContactsSection
                            contacts={data.suppliers}
                            isSaving={isSaving}
                            label="supplier"
                            onCreate={(input) =>
                                runAction("Supplier saved.", () =>
                                    createContact(
                                        uid,
                                        requireCompany(),
                                        "suppliers",
                                        input
                                    )
                                )
                            }
                            onDelete={(recordId) =>
                                runAction("Supplier deleted.", () =>
                                    deleteAccountingRecord(
                                        uid,
                                        requireCompany(),
                                        "suppliers",
                                        recordId
                                    )
                                )
                            }
                        />
                    ) : section === "jobs" ? (
                        <JobsSection
                            customers={data.customers}
                            isSaving={isSaving}
                            jobs={data.jobs}
                            onCreate={(input) =>
                                runAction("Job saved.", () =>
                                    createJob(uid, requireCompany(), input)
                                )
                            }
                        />
                    ) : section === "documents" ? (
                        <DocumentsSection
                            activeCompany={activeCompany}
                            customers={data.customers}
                            documents={data.documents}
                            isSaving={isSaving}
                            jobs={data.jobs}
                            onConvert={(document, type) =>
                                runAction(
                                    `${getDocumentLabel(type)} created from ${document.documentNumber}.`,
                                    () =>
                                        createFinancialDocument(
                                            uid,
                                            requireCompany(),
                                            convertDocument(
                                                document,
                                                type,
                                                suggestDocumentNumber(
                                                    type,
                                                    data.documents
                                                )
                                            ),
                                            activeCompany
                                                ?.documentReferencePrefix ??
                                                "786"
                                        )
                                )
                            }
                            onCreate={(input) =>
                                runAction("Document saved.", () =>
                                    createFinancialDocument(
                                        uid,
                                        requireCompany(),
                                        input,
                                        activeCompany
                                            ?.documentReferencePrefix ?? "786"
                                    )
                                )
                            }
                            onDelete={(documentId) =>
                                runAction("Document deleted.", () =>
                                    deleteFinancialDocument(
                                        uid,
                                        requireCompany(),
                                        documentId
                                    )
                                )
                            }
                            onUpdate={(documentId, input) =>
                                runAction("Document updated.", () =>
                                    updateFinancialDocument(
                                        uid,
                                        requireCompany(),
                                        documentId,
                                        input
                                    )
                                )
                            }
                        />
                    ) : section === "purchases" ? (
                        <PurchasesSection
                            categories={data.expenseCategories}
                            isSaving={isSaving}
                            jobs={data.jobs}
                            onCreate={(input) =>
                                runAction("Purchase saved.", () =>
                                    createPurchase(uid, requireCompany(), input)
                                )
                            }
                            purchases={data.purchases}
                            suppliers={data.suppliers}
                        />
                    ) : section === "receipts" ? (
                        <ReceiptsSection
                            customers={data.customers}
                            documents={data.documents}
                            isSaving={isSaving}
                            onCreate={(input) =>
                                runAction("Receipt allocated.", async () => {
                                    const companyId = requireCompany();
                                    await createReceipt(uid, companyId, input);

                                    await Promise.all(
                                        input.allocations.map((allocation) => {
                                            const document =
                                                data.documents.find(
                                                    (record) =>
                                                        record.id ===
                                                        allocation.documentId
                                                );

                                            if (!document)
                                                return Promise.resolve();

                                            const amountPaid = roundMoney(
                                                document.amountPaid +
                                                    allocation.amount
                                            );
                                            const amountOutstanding =
                                                roundMoney(
                                                    Math.max(
                                                        0,
                                                        document.grandTotal -
                                                            amountPaid
                                                    )
                                                );

                                            return updateFinancialDocument(
                                                uid,
                                                companyId,
                                                document.id,
                                                {
                                                    amountPaid,
                                                    amountOutstanding,
                                                    status:
                                                        amountOutstanding === 0
                                                            ? "paid"
                                                            : "part_paid",
                                                }
                                            );
                                        })
                                    );
                                })
                            }
                            receipts={data.receipts}
                        />
                    ) : section === "reports" ? (
                        <ReportsSection
                            customers={data.customers}
                            reports={reports}
                        />
                    ) : (
                        <SettingsSection
                            categories={data.expenseCategories}
                            isSaving={isSaving}
                            onCreateCategory={(name) =>
                                runAction("Expense category saved.", () =>
                                    createExpenseCategory(
                                        uid,
                                        requireCompany(),
                                        {
                                            name,
                                        }
                                    )
                                )
                            }
                        />
                    )}
                </div>

                <NotificationToast
                    isSaving={isSaving}
                    notification={notification}
                    onDismiss={() => setNotification(null)}
                />
            </main>
        </div>
    );
}

function NotificationToast({
    isSaving,
    notification,
    onDismiss,
}: {
    isSaving: boolean;
    notification: NotificationState | null;
    onDismiss: () => void;
}) {
    if (!isSaving && !notification) {
        return null;
    }

    return (
        <div className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-end gap-3 sm:inset-x-auto sm:right-6 sm:w-full sm:max-w-sm">
            {isSaving ? (
                <div
                    aria-live="polite"
                    className="pointer-events-auto flex w-full items-start gap-3 rounded-xl border border-primary/20 bg-background/95 px-4 py-3 shadow-lg backdrop-blur"
                    role="status"
                >
                    <Loader2 className="mt-0.5 size-4 animate-spin text-primary" />
                    <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-foreground">
                            Saving changes
                        </p>
                        <p className="text-sm text-muted-foreground">
                            Your latest update is being written to Firestore.
                        </p>
                    </div>
                </div>
            ) : null}

            {notification ? (
                <div
                    aria-live={notification.kind === "error" ? "assertive" : "polite"}
                    className={`pointer-events-auto flex w-full items-start gap-3 rounded-xl border px-4 py-3 shadow-lg backdrop-blur ${
                        notification.kind === "success"
                            ? "border-emerald-200 bg-emerald-50/95 text-emerald-950"
                            : "border-destructive/30 bg-background/95 text-foreground"
                    }`}
                    role={notification.kind === "error" ? "alert" : "status"}
                >
                    {notification.kind === "success" ? (
                        <CheckCircle2 className="mt-0.5 size-4 text-emerald-600" />
                    ) : (
                        <AlertCircle className="mt-0.5 size-4 text-destructive" />
                    )}
                    <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium">
                            {notification.kind === "success"
                                ? "Saved successfully"
                                : "Action failed"}
                        </p>
                        <p
                            className={`text-sm ${
                                notification.kind === "success"
                                    ? "text-emerald-800"
                                    : "text-muted-foreground"
                            }`}
                        >
                            {notification.message}
                        </p>
                    </div>
                    <button
                        aria-label="Dismiss notification"
                        className="rounded-md p-1 text-muted-foreground transition hover:bg-black/5 hover:text-foreground"
                        onClick={onDismiss}
                        type="button"
                    >
                        <X className="size-4" />
                    </button>
                </div>
            ) : null}
        </div>
    );
}

function Panel({ children }: { children: React.ReactNode }) {
    return (
        <section className="rounded-lg border bg-background p-5">
            {children}
        </section>
    );
}

function Field({
    label,
    children,
}: {
    label: string;
    children: React.ReactNode;
}) {
    return (
        <label className="block space-y-2 text-sm font-medium">
            {label}
            {children}
        </label>
    );
}

function TextInput(props: React.ComponentProps<"input">) {
    return (
        <input
            {...props}
            className={`h-10 w-full rounded-md border bg-background px-3 font-normal outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 ${props.className ?? ""}`}
        />
    );
}

function TextArea(props: React.ComponentProps<"textarea">) {
    return (
        <textarea
            {...props}
            className={`min-h-24 w-full rounded-md border bg-background px-3 py-2 font-normal outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 ${props.className ?? ""}`}
        />
    );
}

function SelectInput(props: React.ComponentProps<"select">) {
    return (
        <select
            {...props}
            className={`h-10 w-full rounded-md border bg-background px-3 font-normal outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 ${props.className ?? ""}`}
        />
    );
}

function DashboardSection({
    activeCompany,
    data,
    reports,
    routeTo,
}: {
    activeCompany?: CompanyProfile;
    data: AccountingData;
    reports: ReturnType<typeof buildReports>;
    routeTo: (section: AccountingSection) => void;
}) {
    const totalOutstanding = data.documents
        .filter(isInvoice)
        .reduce((total, document) => total + document.amountOutstanding, 0);
    const totalReceived = data.receipts.reduce(
        (total, receipt) => total + receipt.amount,
        0
    );
    const unpaidSupplier = data.purchases
        .filter((purchase) => !purchase.paid)
        .reduce((total, purchase) => total + purchase.amount, 0);

    return (
        <div className="space-y-6">
            {!activeCompany ? <EmptyCompanyState /> : null}
            <div className="grid gap-4 md:grid-cols-4">
                <Metric
                    label="Customers"
                    value={String(data.customers.length)}
                />
                <Metric
                    label="Outstanding"
                    value={formatMoney(totalOutstanding)}
                />
                <Metric
                    label="Cash received"
                    value={formatMoney(totalReceived)}
                />
                <Metric
                    label="Supplier due"
                    value={formatMoney(unpaidSupplier)}
                />
            </div>

            <div className="grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
                <Panel>
                    <div className="flex items-center justify-between gap-4">
                        <div>
                            <h2 className="text-lg font-semibold">
                                Invoice/payment status
                            </h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Live totals from invoices and deposit invoices.
                            </p>
                        </div>
                        <Button
                            onClick={() => routeTo("documents")}
                            type="button"
                            variant="outline"
                        >
                            Documents
                        </Button>
                    </div>
                    <Table
                        headers={[
                            "Document",
                            "Customer",
                            "Total",
                            "Outstanding",
                            "Status",
                        ]}
                        rows={data.documents
                            .filter(isInvoice)
                            .slice(0, 6)
                            .map((document) => [
                                document.documentNumber,
                                customerName(
                                    data.customers,
                                    document.customerId
                                ),
                                formatMoney(document.grandTotal),
                                formatMoney(document.amountOutstanding),
                                document.status.replace("_", " "),
                            ])}
                    />
                </Panel>

                <Panel>
                    <h2 className="text-lg font-semibold">Ageing snapshot</h2>
                    <div className="mt-4 space-y-3">
                        {[
                            ["Current", reports.ageing.current],
                            ["30 days", reports.ageing["30"]],
                            ["60 days", reports.ageing["60"]],
                            ["90+ days", reports.ageing["90"]],
                        ].map(([label, value]) => (
                            <div
                                className="flex items-center justify-between rounded-md border px-3 py-2 text-sm"
                                key={label}
                            >
                                <span>{label}</span>
                                <span className="font-medium">
                                    {formatMoney(Number(value))}
                                </span>
                            </div>
                        ))}
                    </div>
                </Panel>
            </div>
        </div>
    );
}

function Metric({ label, value }: { label: string; value: string }) {
    return (
        <Panel>
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-2 text-2xl font-semibold tracking-tight">
                {value}
            </p>
        </Panel>
    );
}

function EmptyCompanyState() {
    return (
        <Panel>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-lg font-semibold">Create a company</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Company-scoped customers, documents, purchases,
                        receipts, and reports unlock after the first company
                        profile exists.
                    </p>
                </div>
                <Button asChild>
                    <Link href="/dashboard/companies">
                        <Plus className="size-4" />
                        Add company
                    </Link>
                </Button>
            </div>
        </Panel>
    );
}

function CompaniesSection({
    activeCompany,
    companies,
    isSaving,
    onDeleteCompany,
    onSave,
    onUploadLogo,
    setActiveCompanyId,
}: {
    activeCompany?: CompanyProfile;
    companies: CompanyProfile[];
    isSaving: boolean;
    onDeleteCompany: (company: CompanyProfile) => Promise<boolean>;
    onSave: (input: CompanyInput, companyId?: string) => void;
    onUploadLogo: (
        file: File,
        input: CompanyInput,
        companyId: string
    ) => void;
    setActiveCompanyId: (companyId: string) => void;
}) {
    const [draft, setDraft] = useState<CompanyInput>(
        activeCompany ? toCompanyInput(activeCompany) : defaultCompanyInput
    );
    const [editingId, setEditingId] = useState<string | undefined>(
        activeCompany?.id
    );
    const [companyToDelete, setCompanyToDelete] =
        useState<CompanyProfile | null>(null);
    const [deleteConfirmation, setDeleteConfirmation] = useState("");

    useEffect(() => {
        if (activeCompany) {
            setDraft(toCompanyInput(activeCompany));
            setEditingId(activeCompany.id);
        }
    }, [activeCompany]);

    function update<K extends keyof CompanyInput>(
        key: K,
        value: CompanyInput[K]
    ) {
        setDraft((current) => ({ ...current, [key]: value }));
    }

    return (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <Panel>
                <h2 className="text-lg font-semibold">Company profile</h2>
                <form
                    className="mt-5 grid gap-4 md:grid-cols-2"
                    onSubmit={(event) => {
                        event.preventDefault();
                        onSave(draft, editingId);
                    }}
                >
                    <div className="md:col-span-2">
                        <Field label="Company logo">
                            <div
                                className={
                                    "flex flex-wrap items-center gap-3 " +
                                    "rounded-md border p-3"
                                }
                            >
                                {draft.logoUrl ? (
                                    <Image
                                        alt={`${draft.name || "Company"} logo`}
                                        className="h-14 w-28 object-contain"
                                        height={56}
                                        src={draft.logoUrl}
                                        unoptimized
                                        width={112}
                                    />
                                ) : (
                                    <div
                                        className={
                                            "grid h-14 w-28 place-items-center " +
                                            "rounded bg-muted text-xs " +
                                            "font-semibold text-muted-foreground"
                                        }
                                    >
                                        No logo
                                    </div>
                                )}
                                <label
                                    className={
                                        "inline-flex h-9 cursor-pointer " +
                                        "items-center gap-2 rounded-md border " +
                                        "bg-background px-3 text-sm " +
                                        "font-medium hover:bg-accent"
                                    }
                                >
                                    <Upload className="size-4" />
                                    Upload logo
                                    <input
                                        accept="image/png,image/jpeg,image/webp"
                                        className="sr-only"
                                        disabled={!editingId || isSaving}
                                        onChange={(event) => {
                                            const file =
                                                event.target.files?.[0];
                                            if (file && editingId) {
                                                onUploadLogo(
                                                    file,
                                                    draft,
                                                    editingId
                                                );
                                            }
                                        }}
                                        type="file"
                                    />
                                </label>
                                {!editingId ? (
                                    <span className="text-xs text-muted-foreground">
                                        Save the company before uploading a
                                        logo.
                                    </span>
                                ) : null}
                            </div>
                        </Field>
                    </div>
                    <Field label="Company name">
                        <TextInput
                            onChange={(event) =>
                                update("name", event.target.value)
                            }
                            required
                            value={draft.name}
                        />
                    </Field>
                    <Field label="Registration / CK number">
                        <TextInput
                            onChange={(event) =>
                                update("registrationNumber", event.target.value)
                            }
                            value={draft.registrationNumber}
                        />
                    </Field>
                    <Field label="VAT number">
                        <TextInput
                            onChange={(event) =>
                                update("vatNumber", event.target.value)
                            }
                            value={draft.vatNumber}
                        />
                    </Field>
                    <Field label="Email">
                        <TextInput
                            onChange={(event) =>
                                update("email", event.target.value)
                            }
                            type="email"
                            value={draft.email}
                        />
                    </Field>
                    <Field label="Phone">
                        <TextInput
                            onChange={(event) =>
                                update("phone", event.target.value)
                            }
                            value={draft.phone}
                        />
                    </Field>
                    <Field label="Website">
                        <TextInput
                            onChange={(event) =>
                                update("website", event.target.value)
                            }
                            value={draft.website}
                        />
                    </Field>
                    <Field label="Bank name">
                        <TextInput
                            onChange={(event) =>
                                update("bankName", event.target.value)
                            }
                            value={draft.bankName}
                        />
                    </Field>
                    <Field label="Account holder">
                        <TextInput
                            onChange={(event) =>
                                update("accountHolder", event.target.value)
                            }
                            value={draft.accountHolder}
                        />
                    </Field>
                    <Field label="Account number">
                        <TextInput
                            onChange={(event) =>
                                update("accountNumber", event.target.value)
                            }
                            value={draft.accountNumber}
                        />
                    </Field>
                    <Field label="Branch code">
                        <TextInput
                            onChange={(event) =>
                                update("branchCode", event.target.value)
                            }
                            value={draft.branchCode}
                        />
                    </Field>
                    <Field label="Account type">
                        <TextInput
                            onChange={(event) =>
                                update("accountType", event.target.value)
                            }
                            value={draft.accountType}
                        />
                    </Field>
                    <Field label="Payment reference instruction">
                        <TextInput
                            onChange={(event) =>
                                update("bankReference", event.target.value)
                            }
                            value={draft.bankReference}
                        />
                    </Field>
                    <Field label="Document reference prefix">
                        <TextInput
                            onChange={(event) =>
                                update(
                                    "documentReferencePrefix",
                                    event.target.value
                                )
                            }
                            required
                            value={draft.documentReferencePrefix}
                        />
                    </Field>
                    <Field label="Address">
                        <TextArea
                            onChange={(event) =>
                                update("address", event.target.value)
                            }
                            value={draft.address}
                        />
                    </Field>
                    <Field label="Quotation terms">
                        <TextArea
                            onChange={(event) =>
                                update(
                                    "defaultQuotationTerms",
                                    event.target.value
                                )
                            }
                            value={draft.defaultQuotationTerms}
                        />
                    </Field>
                    <Field label="Invoice terms">
                        <TextArea
                            onChange={(event) =>
                                update(
                                    "defaultInvoiceTerms",
                                    event.target.value
                                )
                            }
                            value={draft.defaultInvoiceTerms}
                        />
                    </Field>
                    <div className="flex items-end gap-2">
                        <Button disabled={isSaving} type="submit">
                            Save company
                        </Button>
                        <Button
                            onClick={() => {
                                setDraft(defaultCompanyInput);
                                setEditingId(undefined);
                            }}
                            type="button"
                            variant="outline"
                        >
                            New
                        </Button>
                    </div>
                </form>
            </Panel>

            <Panel>
                <h2 className="text-lg font-semibold">Companies</h2>
                <div className="mt-4 space-y-2">
                    {companies.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            No companies yet.
                        </p>
                    ) : (
                        companies.map((company) => (
                            <div
                                className="flex items-stretch gap-2"
                                key={company.id}
                            >
                                <button
                                    className={
                                        "min-w-0 flex-1 rounded-md border " +
                                        "px-3 py-2 text-left text-sm " +
                                        "hover:bg-accent"
                                    }
                                    onClick={() => {
                                        setActiveCompanyId(company.id);
                                        setDraft(toCompanyInput(company));
                                        setEditingId(company.id);
                                    }}
                                    type="button"
                                >
                                    <span className="block truncate font-medium">
                                        {company.name}
                                    </span>
                                    <span
                                        className={
                                            "text-xs text-muted-foreground"
                                        }
                                    >
                                        {company.vatNumber || "No VAT number"}
                                    </span>
                                </button>
                                <Button
                                    aria-label={`Delete ${company.name}`}
                                    onClick={() => {
                                        setCompanyToDelete(company);
                                        setDeleteConfirmation("");
                                    }}
                                    size="icon"
                                    type="button"
                                    variant="outline"
                                >
                                    <Trash2 />
                                </Button>
                            </div>
                        ))
                    )}
                </div>
            </Panel>
            {companyToDelete ? (
                <div
                    aria-label={`Delete ${companyToDelete.name}`}
                    aria-modal="true"
                    className={
                        "fixed inset-0 z-50 grid place-items-center " +
                        "bg-black/65 p-4 backdrop-blur-sm"
                    }
                    role="dialog"
                >
                    <div className="w-full max-w-md rounded-lg bg-background p-6 shadow-2xl">
                        <h2 className="text-lg font-semibold">
                            Delete {companyToDelete.name}?
                        </h2>
                        <p className="mt-2 text-sm text-muted-foreground">
                            This permanently removes the company and all of its
                            customers, suppliers, jobs, documents, purchases,
                            receipts, sequences, and stored logo.
                        </p>
                        <Field
                            label={`Type ${companyToDelete.name} to confirm`}
                        >
                            <TextInput
                                autoFocus
                                onChange={(event) =>
                                    setDeleteConfirmation(event.target.value)
                                }
                                value={deleteConfirmation}
                            />
                        </Field>
                        <div className="mt-5 flex justify-end gap-2">
                            <Button
                                onClick={() => {
                                    setCompanyToDelete(null);
                                    setDeleteConfirmation("");
                                }}
                                type="button"
                                variant="outline"
                            >
                                Cancel
                            </Button>
                            <Button
                                disabled={
                                    isSaving ||
                                    deleteConfirmation !== companyToDelete.name
                                }
                                onClick={async () => {
                                    const deleted = await onDeleteCompany(
                                        companyToDelete
                                    );
                                    if (!deleted) return;

                                    setCompanyToDelete(null);
                                    setDeleteConfirmation("");
                                }}
                                type="button"
                                variant="destructive"
                            >
                                Delete company
                            </Button>
                        </div>
                    </div>
                </div>
            ) : null}
        </div>
    );
}

function toCompanyInput(company: CompanyProfile): CompanyInput {
    return {
        name: company.name,
        registrationNumber: company.registrationNumber,
        vatNumber: company.vatNumber,
        address: company.address,
        email: company.email,
        phone: company.phone,
        website: company.website,
        logoUrl: company.logoUrl,
        bankName: company.bankName,
        accountHolder: company.accountHolder,
        accountNumber: company.accountNumber,
        branchCode: company.branchCode,
        accountType: company.accountType,
        bankReference: company.bankReference,
        documentReferencePrefix: company.documentReferencePrefix,
        defaultQuotationTerms: company.defaultQuotationTerms,
        defaultInvoiceTerms: company.defaultInvoiceTerms,
    };
}

function toCompanyDocumentSnapshot(
    company: CompanyProfile
): NonNullable<FinancialDocument["companySnapshot"]> {
    return {
        name: company.name,
        registrationNumber: company.registrationNumber,
        vatNumber: company.vatNumber,
        address: company.address,
        email: company.email,
        phone: company.phone,
        website: company.website,
        logoUrl: company.logoUrl,
        bankName: company.bankName,
        accountHolder: company.accountHolder,
        accountNumber: company.accountNumber,
        branchCode: company.branchCode,
        accountType: company.accountType,
        bankReference: company.bankReference,
    };
}

function toCustomerDocumentSnapshot(
    customer: ContactRecord
): NonNullable<FinancialDocument["customerSnapshot"]> {
    return {
        name: customer.name,
        companyName: customer.companyName,
        email: customer.email,
        phone: customer.phone,
        vatNumber: customer.vatNumber,
        address: customer.address,
    };
}

function ContactsSection({
    contacts,
    isSaving,
    label,
    onCreate,
    onDelete,
}: {
    contacts: ContactRecord[];
    isSaving: boolean;
    label: "customer" | "supplier";
    onCreate: (input: ContactInput) => void;
    onDelete: (recordId: string) => void;
}) {
    const [draft, setDraft] = useState<ContactInput>(defaultContactInput);

    function update<K extends keyof ContactInput>(
        key: K,
        value: ContactInput[K]
    ) {
        setDraft((current) => ({ ...current, [key]: value }));
    }

    return (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
            <Panel>
                <h2 className="text-lg font-semibold">
                    {label === "customer" ? "Customers" : "Suppliers"}
                </h2>
                <Table
                    headers={["Name", "Company", "Email", "Phone", ""]}
                    rows={contacts.map((contact) => [
                        contact.name,
                        contact.companyName,
                        contact.email,
                        contact.phone,
                        <Button
                            key={contact.id}
                            onClick={() => onDelete(contact.id)}
                            size="sm"
                            type="button"
                            variant="ghost"
                        >
                            Delete
                        </Button>,
                    ])}
                />
            </Panel>

            <Panel>
                <h2 className="text-lg font-semibold">Add {label}</h2>
                <form
                    className="mt-5 space-y-4"
                    onSubmit={(event) => {
                        event.preventDefault();
                        onCreate(draft);
                        setDraft(defaultContactInput);
                    }}
                >
                    <Field label="Contact name">
                        <TextInput
                            onChange={(event) =>
                                update("name", event.target.value)
                            }
                            required
                            value={draft.name}
                        />
                    </Field>
                    <Field label="Company / trading name">
                        <TextInput
                            onChange={(event) =>
                                update("companyName", event.target.value)
                            }
                            value={draft.companyName}
                        />
                    </Field>
                    <Field label="Email">
                        <TextInput
                            onChange={(event) =>
                                update("email", event.target.value)
                            }
                            type="email"
                            value={draft.email}
                        />
                    </Field>
                    <Field label="Phone">
                        <TextInput
                            onChange={(event) =>
                                update("phone", event.target.value)
                            }
                            value={draft.phone}
                        />
                    </Field>
                    <Field label="VAT number">
                        <TextInput
                            onChange={(event) =>
                                update("vatNumber", event.target.value)
                            }
                            value={draft.vatNumber}
                        />
                    </Field>
                    <Field label="Address">
                        <TextArea
                            onChange={(event) =>
                                update("address", event.target.value)
                            }
                            value={draft.address}
                        />
                    </Field>
                    <Field label="Notes">
                        <TextArea
                            onChange={(event) =>
                                update("notes", event.target.value)
                            }
                            value={draft.notes}
                        />
                    </Field>
                    <Button disabled={isSaving} type="submit">
                        Save {label}
                    </Button>
                </form>
            </Panel>
        </div>
    );
}

function JobsSection({
    customers,
    isSaving,
    jobs,
    onCreate,
}: {
    customers: ContactRecord[];
    isSaving: boolean;
    jobs: ReturnType<typeof buildReports>["jobs"];
    onCreate: (input: JobInput) => void;
}) {
    const [draft, setDraft] = useState<JobInput>(defaultJobInput);

    function update<K extends keyof JobInput>(key: K, value: JobInput[K]) {
        setDraft((current) => ({ ...current, [key]: value }));
    }

    return (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
            <Panel>
                <h2 className="text-lg font-semibold">Jobs</h2>
                <Table
                    headers={["Job", "Customer", "Status", "Description"]}
                    rows={jobs.map((job) => [
                        job.name,
                        customerName(customers, job.customerId),
                        job.status.replace("_", " "),
                        job.description,
                    ])}
                />
            </Panel>
            <Panel>
                <h2 className="text-lg font-semibold">Add job</h2>
                <form
                    className="mt-5 space-y-4"
                    onSubmit={(event) => {
                        event.preventDefault();
                        onCreate(draft);
                        setDraft(defaultJobInput);
                    }}
                >
                    <Field label="Job name">
                        <TextInput
                            onChange={(event) =>
                                update("name", event.target.value)
                            }
                            required
                            value={draft.name}
                        />
                    </Field>
                    <Field label="Customer">
                        <SelectInput
                            onChange={(event) =>
                                update("customerId", event.target.value)
                            }
                            value={draft.customerId}
                        >
                            <option value="">No customer</option>
                            {customers.map((customer) => (
                                <option key={customer.id} value={customer.id}>
                                    {customer.companyName || customer.name}
                                </option>
                            ))}
                        </SelectInput>
                    </Field>
                    <Field label="Status">
                        <SelectInput
                            onChange={(event) =>
                                update(
                                    "status",
                                    event.target.value as JobInput["status"]
                                )
                            }
                            value={draft.status}
                        >
                            <option value="active">Active</option>
                            <option value="completed">Completed</option>
                            <option value="on_hold">On hold</option>
                        </SelectInput>
                    </Field>
                    <Field label="Description">
                        <TextArea
                            onChange={(event) =>
                                update("description", event.target.value)
                            }
                            value={draft.description}
                        />
                    </Field>
                    <Button disabled={isSaving} type="submit">
                        Save job
                    </Button>
                </form>
            </Panel>
        </div>
    );
}

function DocumentsSection({
    activeCompany,
    customers,
    documents,
    isSaving,
    jobs,
    onConvert,
    onCreate,
    onDelete,
    onUpdate,
}: {
    activeCompany?: CompanyProfile;
    customers: ContactRecord[];
    documents: FinancialDocument[];
    isSaving: boolean;
    jobs: ReturnType<typeof buildReports>["jobs"];
    onConvert: (document: FinancialDocument, type: DocumentType) => void;
    onCreate: (input: DocumentInput) => void;
    onDelete: (documentId: string) => Promise<boolean>;
    onUpdate: (documentId: string, input: DocumentInput) => void;
}) {
    const [type, setType] = useState<DocumentType>("quotation");
    const [customerId, setCustomerId] = useState("");
    const [jobId, setJobId] = useState("");
    const [issueDate, setIssueDate] = useState(today);
    const [dueDate, setDueDate] = useState(today);
    const [expiryDate, setExpiryDate] = useState(() => {
        const date = new Date();
        date.setDate(date.getDate() + 30);
        return date.toISOString().slice(0, 10);
    });
    const [status, setStatus] = useState<DocumentStatus>("draft");
    const [vatMode, setVatMode] = useState<VatMode>("exclusive");
    const [lines, setLines] = useState<DocumentLine[]>([defaultLine]);
    const [terms, setTerms] = useState(
        activeCompany?.defaultQuotationTerms ?? DEFAULT_DOCUMENT_TERMS
    );
    const [previewing, setPreviewing] = useState<FinancialDocument | null>(
        null
    );
    const [editing, setEditing] = useState<FinancialDocument | null>(null);
    const [documentToDelete, setDocumentToDelete] =
        useState<FinancialDocument | null>(null);
    const [deleteConfirmation, setDeleteConfirmation] = useState("");
    const totals = calculateDocumentTotals(lines, vatMode);
    const previewCustomer = previewing
        ? (previewing.customerSnapshot ??
          customers.find((customer) => customer.id === previewing.customerId))
        : null;

    function updateLine(
        index: number,
        key: keyof DocumentLine,
        value: string | number
    ) {
        setLines((current) =>
            current.map((line, currentIndex) =>
                currentIndex === index ? { ...line, [key]: value } : line
            )
        );
    }

    function editDocument(document: FinancialDocument) {
        setEditing(document);
        setType(document.type);
        setCustomerId(document.customerId);
        setJobId(document.jobId);
        setIssueDate(document.issueDate);
        setDueDate(document.dueDate);
        setExpiryDate(document.expiryDate);
        setStatus(document.status);
        setVatMode(document.vatMode);
        setLines(document.lines);
        setTerms(document.termsSnapshot);
        window.scrollTo({ behavior: "smooth", top: 0 });
    }

    function resetForm() {
        setEditing(null);
        setType("quotation");
        setCustomerId("");
        setJobId("");
        setIssueDate(today);
        setDueDate(today);
        const nextExpiryDate = new Date();
        nextExpiryDate.setDate(nextExpiryDate.getDate() + 30);
        setExpiryDate(nextExpiryDate.toISOString().slice(0, 10));
        setStatus("draft");
        setVatMode("exclusive");
        setLines([defaultLine]);
        setTerms(
            activeCompany?.defaultQuotationTerms ?? DEFAULT_DOCUMENT_TERMS
        );
    }

    function changeType(nextType: DocumentType) {
        setType(nextType);
        setTerms(
            nextType === "quotation"
                ? (activeCompany?.defaultQuotationTerms ??
                      DEFAULT_DOCUMENT_TERMS)
                : (activeCompany?.defaultInvoiceTerms ??
                      DEFAULT_DOCUMENT_TERMS)
        );
    }

    return (
        <div className="space-y-6">
            <Panel>
                <div className="flex items-center justify-between gap-3">
                    <h2 className="text-lg font-semibold">
                        {editing
                            ? `Edit ${editing.documentNumber}`
                            : "Create document"}
                    </h2>
                    {editing ? (
                        <Button
                            onClick={() => {
                                resetForm();
                            }}
                            type="button"
                            variant="ghost"
                        >
                            Cancel editing
                        </Button>
                    ) : null}
                </div>
                <form
                    className="mt-5 space-y-5"
                    onSubmit={(event) => {
                        event.preventDefault();
                        const customer = customers.find(
                            (record) => record.id === customerId
                        );
                        const finalized = status !== "draft";

                        const input: DocumentInput = {
                            type,
                            customerId,
                            jobId,
                            documentNumber:
                                editing?.documentNumber ??
                                suggestDocumentNumber(type, documents),
                            reference: editing?.reference ?? "",
                            issueDate,
                            dueDate,
                            expiryDate: type === "quotation" ? expiryDate : "",
                            status,
                            vatMode,
                            lines,
                            subtotal: totals.subtotal,
                            vatTotal: totals.vatTotal,
                            grandTotal: totals.grandTotal,
                            amountPaid: editing?.amountPaid ?? 0,
                            amountOutstanding: isInvoiceType(type)
                                ? Math.max(
                                    0,
                                    totals.grandTotal -
                                        (editing?.amountPaid ?? 0)
                                )
                                : 0,
                            termsSnapshot: terms,
                            companySnapshot:
                                finalized && activeCompany
                                    ? (editing?.companySnapshot ??
                                      toCompanyDocumentSnapshot(activeCompany))
                                    : null,
                            customerSnapshot:
                                finalized && customer
                                    ? (editing?.customerSnapshot ??
                                      toCustomerDocumentSnapshot(customer))
                                    : null,
                            finalizedAt: finalized
                                ? (editing?.finalizedAt ||
                                  new Date().toISOString())
                                : "",
                            linkedSourceIds:
                                editing?.linkedSourceIds ?? [],
                            pdfStoragePath: editing?.pdfStoragePath ?? "",
                        };

                        if (editing) {
                            onUpdate(editing.id, input);
                        } else {
                            onCreate(input);
                        }
                        resetForm();
                    }}
                >
                    <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
                        <Field label="Type">
                            <SelectInput
                                onChange={(event) =>
                                    changeType(
                                        event.target.value as DocumentType
                                    )
                                }
                                disabled={Boolean(editing)}
                                value={type}
                            >
                                <option value="quotation">Quotation</option>
                                <option value="sales_order">Sales order</option>
                                <option value="deposit_invoice">
                                    Deposit invoice
                                </option>
                                <option value="invoice">Invoice</option>
                            </SelectInput>
                        </Field>
                        <Field label="Customer">
                            <SelectInput
                                onChange={(event) =>
                                    setCustomerId(event.target.value)
                                }
                                required
                                value={customerId}
                            >
                                <option value="">Select customer</option>
                                {customers.map((customer) => (
                                    <option
                                        key={customer.id}
                                        value={customer.id}
                                    >
                                        {customer.companyName || customer.name}
                                    </option>
                                ))}
                            </SelectInput>
                        </Field>
                        <Field label="Job">
                            <SelectInput
                                onChange={(event) =>
                                    setJobId(event.target.value)
                                }
                                value={jobId}
                            >
                                <option value="">No job</option>
                                {jobs.map((job) => (
                                    <option key={job.id} value={job.id}>
                                        {job.name}
                                    </option>
                                ))}
                            </SelectInput>
                        </Field>
                        <Field label="Issue date">
                            <TextInput
                                onChange={(event) =>
                                    setIssueDate(event.target.value)
                                }
                                type="date"
                                value={issueDate}
                            />
                        </Field>
                        <Field label="Due date">
                            <TextInput
                                onChange={(event) =>
                                    setDueDate(event.target.value)
                                }
                                type="date"
                                value={dueDate}
                            />
                        </Field>
                        {type === "quotation" ? (
                            <Field label="Expiry date">
                                <TextInput
                                    onChange={(event) =>
                                        setExpiryDate(event.target.value)
                                    }
                                    type="date"
                                    value={expiryDate}
                                />
                            </Field>
                        ) : null}
                        <Field label="Status">
                            <SelectInput
                                onChange={(event) =>
                                    setStatus(
                                        event.target.value as DocumentStatus
                                    )
                                }
                                value={status}
                            >
                                {!editing?.finalizedAt ? (
                                    <option value="draft">Draft</option>
                                ) : null}
                                <option value="sent">Sent</option>
                                {type === "quotation" ? (
                                    <option value="accepted">Accepted</option>
                                ) : null}
                                {type === "quotation" ||
                                    type === "sales_order" ? (
                                        <option value="invoiced">
                                            Invoiced
                                        </option>
                                    ) : null}
                                {isInvoiceType(type) ? (
                                    <>
                                        <option value="part_paid">
                                            Part paid
                                        </option>
                                        <option value="paid">Paid</option>
                                        <option value="overdue">Overdue</option>
                                    </>
                                ) : null}
                            </SelectInput>
                        </Field>
                    </div>

                    <Field label="VAT mode">
                        <SelectInput
                            onChange={(event) =>
                                setVatMode(event.target.value as VatMode)
                            }
                            value={vatMode}
                        >
                            <option value="exclusive">VAT exclusive</option>
                            <option value="inclusive">VAT inclusive</option>
                            <option value="none">No VAT</option>
                        </SelectInput>
                    </Field>

                    <div className="space-y-3">
                        {lines.map((line, index) => (
                            <div
                                className="grid gap-3 rounded-md border p-3 md:grid-cols-[1fr_6rem_8rem_6rem_6rem_auto]"
                                key={index}
                            >
                                <TextInput
                                    onChange={(event) =>
                                        updateLine(
                                            index,
                                            "description",
                                            event.target.value
                                        )
                                    }
                                    placeholder="Line description"
                                    required
                                    value={line.description}
                                />
                                <TextInput
                                    min="0"
                                    onChange={(event) =>
                                        updateLine(
                                            index,
                                            "quantity",
                                            Number(event.target.value)
                                        )
                                    }
                                    step="0.01"
                                    type="number"
                                    value={line.quantity}
                                />
                                <TextInput
                                    min="0"
                                    onChange={(event) =>
                                        updateLine(
                                            index,
                                            "unitPrice",
                                            Number(event.target.value)
                                        )
                                    }
                                    step="0.01"
                                    type="number"
                                    value={line.unitPrice}
                                />
                                <TextInput
                                    aria-label="Discount percentage"
                                    max="100"
                                    min="0"
                                    onChange={(event) =>
                                        updateLine(
                                            index,
                                            "discount",
                                            Number(event.target.value)
                                        )
                                    }
                                    placeholder="Discount %"
                                    step="0.01"
                                    type="number"
                                    value={line.discount}
                                />
                                <TextInput
                                    min="0"
                                    onChange={(event) =>
                                        updateLine(
                                            index,
                                            "vatRate",
                                            Number(event.target.value)
                                        )
                                    }
                                    step="0.01"
                                    type="number"
                                    value={line.vatRate}
                                />
                                <Button
                                    aria-label={`Remove line ${index + 1}`}
                                    disabled={lines.length === 1}
                                    onClick={() =>
                                        setLines((current) =>
                                            current.filter(
                                                (_, currentIndex) =>
                                                    currentIndex !== index
                                            )
                                        )
                                    }
                                    size="icon"
                                    type="button"
                                    variant="outline"
                                >
                                    <Trash2 />
                                </Button>
                            </div>
                        ))}
                    </div>

                    <Field label="Terms and conditions">
                        <TextArea
                            onChange={(event) => setTerms(event.target.value)}
                            required
                            value={terms}
                        />
                    </Field>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <Button
                            onClick={() =>
                                setLines((current) => [...current, defaultLine])
                            }
                            type="button"
                            variant="outline"
                        >
                            <Plus className="size-4" />
                            Add line
                        </Button>
                        <div className="grid gap-1 text-sm sm:text-right">
                            <span>
                                Subtotal: {formatMoney(totals.subtotal)}
                            </span>
                            <span>VAT: {formatMoney(totals.vatTotal)}</span>
                            <span className="font-semibold">
                                Total: {formatMoney(totals.grandTotal)}
                            </span>
                        </div>
                        <Button disabled={isSaving} type="submit">
                            Save document
                        </Button>
                    </div>
                </form>
            </Panel>

            <Panel>
                <h2 className="text-lg font-semibold">Documents</h2>
                <Table
                    headers={[
                        "Number",
                        "Reference",
                        "Type",
                        "Customer",
                        "Total",
                        "Outstanding",
                        "Status",
                        "Actions",
                    ]}
                    rows={documents.map((document) => [
                        document.documentNumber,
                        document.reference || "—",
                        getDocumentLabel(document.type),
                        customerName(customers, document.customerId),
                        formatMoney(document.grandTotal),
                        formatMoney(document.amountOutstanding),
                        document.status.replace("_", " "),
                        <div className="flex flex-wrap gap-2" key={document.id}>
                            <Button
                                onClick={() => setPreviewing(document)}
                                size="sm"
                                type="button"
                                variant="outline"
                            >
                                <Eye />
                                Preview
                            </Button>
                            <Button
                                onClick={() => editDocument(document)}
                                size="sm"
                                type="button"
                                variant="outline"
                            >
                                <Pencil />
                                Edit
                            </Button>
                            {document.type === "quotation" ? (
                                <Button
                                    onClick={() =>
                                        onConvert(document, "sales_order")
                                    }
                                    size="sm"
                                    type="button"
                                    variant="outline"
                                >
                                    Sales order
                                </Button>
                            ) : null}
                            {document.type === "sales_order" ? (
                                <>
                                    <Button
                                        onClick={() =>
                                            onConvert(
                                                document,
                                                "deposit_invoice"
                                            )
                                        }
                                        size="sm"
                                        type="button"
                                        variant="outline"
                                    >
                                        Deposit
                                    </Button>
                                    <Button
                                        onClick={() =>
                                            onConvert(document, "invoice")
                                        }
                                        size="sm"
                                        type="button"
                                        variant="outline"
                                    >
                                        Final
                                    </Button>
                                </>
                            ) : null}
                            <Button
                                aria-label={`Delete ${document.documentNumber}`}
                                onClick={() => {
                                    setDocumentToDelete(document);
                                    setDeleteConfirmation("");
                                }}
                                size="sm"
                                type="button"
                                variant="destructive"
                            >
                                <Trash2 />
                                Delete
                            </Button>
                        </div>,
                    ])}
                />
            </Panel>
            {previewing && activeCompany && previewCustomer ? (
                <DocumentPreviewDialog
                    company={previewing.companySnapshot ?? activeCompany}
                    customer={previewCustomer}
                    document={previewing}
                    onClose={() => setPreviewing(null)}
                />
            ) : null}
            {documentToDelete ? (
                <div
                    aria-label={`Delete ${documentToDelete.documentNumber}`}
                    aria-modal="true"
                    className="fixed inset-0 z-50 grid place-items-center bg-black/65 p-4 backdrop-blur-sm"
                    role="dialog"
                >
                    <div className="w-full max-w-md rounded-lg bg-background p-6 shadow-2xl">
                        <h2 className="text-lg font-semibold">
                            Delete {documentToDelete.documentNumber}?
                        </h2>
                        <p className="mt-2 text-sm text-muted-foreground">
                            This permanently deletes the document. Related
                            conversion links and receipt allocations will also
                            be cleaned up. Its number will not be reused.
                        </p>
                        <div className="mt-4">
                            <Field
                                label={`Type ${documentToDelete.documentNumber} to confirm`}
                            >
                                <TextInput
                                    autoFocus
                                    onChange={(event) =>
                                        setDeleteConfirmation(
                                            event.target.value
                                        )
                                    }
                                    value={deleteConfirmation}
                                />
                            </Field>
                        </div>
                        <div className="mt-5 flex justify-end gap-2">
                            <Button
                                onClick={() => {
                                    setDocumentToDelete(null);
                                    setDeleteConfirmation("");
                                }}
                                type="button"
                                variant="outline"
                            >
                                Cancel
                            </Button>
                            <Button
                                disabled={
                                    isSaving ||
                                    deleteConfirmation !==
                                        documentToDelete.documentNumber
                                }
                                onClick={async () => {
                                    const deleted = await onDelete(
                                        documentToDelete.id
                                    );
                                    if (!deleted) return;

                                    if (editing?.id === documentToDelete.id) {
                                        resetForm();
                                    }
                                    if (
                                        previewing?.id === documentToDelete.id
                                    ) {
                                        setPreviewing(null);
                                    }
                                    setDocumentToDelete(null);
                                    setDeleteConfirmation("");
                                }}
                                type="button"
                                variant="destructive"
                            >
                                Delete document
                            </Button>
                        </div>
                    </div>
                </div>
            ) : null}
        </div>
    );
}

function isInvoiceType(type: DocumentType) {
    return type === "invoice" || type === "deposit_invoice";
}

function convertDocument(
    source: FinancialDocument,
    type: DocumentType,
    documentNumber: string
): DocumentInput {
    return {
        type,
        customerId: source.customerId,
        jobId: source.jobId,
        documentNumber,
        reference: source.reference,
        issueDate: today,
        dueDate: today,
        expiryDate: "",
        status: "draft",
        vatMode: source.vatMode,
        lines: source.lines,
        subtotal: source.subtotal,
        vatTotal: source.vatTotal,
        grandTotal: source.grandTotal,
        amountPaid: 0,
        amountOutstanding: isInvoiceType(type) ? source.grandTotal : 0,
        termsSnapshot: source.termsSnapshot,
        companySnapshot: source.companySnapshot,
        customerSnapshot: source.customerSnapshot,
        finalizedAt: "",
        linkedSourceIds: [...source.linkedSourceIds, source.id],
        pdfStoragePath: "",
    };
}

function PurchasesSection({
    categories,
    isSaving,
    jobs,
    onCreate,
    purchases,
    suppliers,
}: {
    categories: AccountingData["expenseCategories"];
    isSaving: boolean;
    jobs: ReturnType<typeof buildReports>["jobs"];
    onCreate: (input: PurchaseInput) => void;
    purchases: AccountingData["purchases"];
    suppliers: ContactRecord[];
}) {
    const [draft, setDraft] = useState<PurchaseInput>({
        supplierId: "",
        jobId: "",
        category: "",
        description: "",
        purchaseDate: today,
        month: today.slice(0, 7),
        amount: 0,
        vatAmount: 0,
        paid: false,
        attachmentPath: "",
    });

    function update<K extends keyof PurchaseInput>(
        key: K,
        value: PurchaseInput[K]
    ) {
        setDraft((current) => ({ ...current, [key]: value }));
    }

    return (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
            <Panel>
                <h2 className="text-lg font-semibold">
                    Purchases and expenses
                </h2>
                <Table
                    headers={["Date", "Supplier", "Category", "Amount", "Paid"]}
                    rows={purchases.map((purchase) => [
                        purchase.purchaseDate,
                        suppliers.find(
                            (supplier) => supplier.id === purchase.supplierId
                        )?.companyName ||
                            suppliers.find(
                                (supplier) =>
                                    supplier.id === purchase.supplierId
                            )?.name ||
                            "Unassigned",
                        purchase.category,
                        formatMoney(purchase.amount),
                        purchase.paid ? "Yes" : "No",
                    ])}
                />
            </Panel>
            <Panel>
                <h2 className="text-lg font-semibold">Add purchase</h2>
                <form
                    className="mt-5 space-y-4"
                    onSubmit={(event) => {
                        event.preventDefault();
                        onCreate(draft);
                    }}
                >
                    <Field label="Supplier">
                        <SelectInput
                            onChange={(event) =>
                                update("supplierId", event.target.value)
                            }
                            required
                            value={draft.supplierId}
                        >
                            <option value="">Select supplier</option>
                            {suppliers.map((supplier) => (
                                <option key={supplier.id} value={supplier.id}>
                                    {supplier.companyName || supplier.name}
                                </option>
                            ))}
                        </SelectInput>
                    </Field>
                    <Field label="Job">
                        <SelectInput
                            onChange={(event) =>
                                update("jobId", event.target.value)
                            }
                            value={draft.jobId}
                        >
                            <option value="">No job</option>
                            {jobs.map((job) => (
                                <option key={job.id} value={job.id}>
                                    {job.name}
                                </option>
                            ))}
                        </SelectInput>
                    </Field>
                    <Field label="Category">
                        <TextInput
                            list="expense-categories"
                            onChange={(event) =>
                                update("category", event.target.value)
                            }
                            required
                            value={draft.category}
                        />
                        <datalist id="expense-categories">
                            {categories.map((category) => (
                                <option
                                    key={category.id}
                                    value={category.name}
                                />
                            ))}
                        </datalist>
                    </Field>
                    <Field label="Description">
                        <TextArea
                            onChange={(event) =>
                                update("description", event.target.value)
                            }
                            required
                            value={draft.description}
                        />
                    </Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Date">
                            <TextInput
                                onChange={(event) => {
                                    update("purchaseDate", event.target.value);
                                    update(
                                        "month",
                                        event.target.value.slice(0, 7)
                                    );
                                }}
                                type="date"
                                value={draft.purchaseDate}
                            />
                        </Field>
                        <Field label="Amount">
                            <TextInput
                                min="0"
                                onChange={(event) =>
                                    update("amount", Number(event.target.value))
                                }
                                step="0.01"
                                type="number"
                                value={draft.amount}
                            />
                        </Field>
                    </div>
                    <Field label="VAT amount">
                        <TextInput
                            min="0"
                            onChange={(event) =>
                                update("vatAmount", Number(event.target.value))
                            }
                            step="0.01"
                            type="number"
                            value={draft.vatAmount}
                        />
                    </Field>
                    <label className="flex items-center gap-2 text-sm">
                        <input
                            checked={draft.paid}
                            onChange={(event) =>
                                update("paid", event.target.checked)
                            }
                            type="checkbox"
                        />
                        Paid
                    </label>
                    <Button disabled={isSaving} type="submit">
                        Save purchase
                    </Button>
                </form>
            </Panel>
        </div>
    );
}

function ReceiptsSection({
    customers,
    documents,
    isSaving,
    onCreate,
    receipts,
}: {
    customers: ContactRecord[];
    documents: FinancialDocument[];
    isSaving: boolean;
    onCreate: (input: ReceiptInput) => void;
    receipts: AccountingData["receipts"];
}) {
    const openInvoices = documents.filter(
        (document) => isInvoice(document) && document.amountOutstanding > 0
    );
    const [documentId, setDocumentId] = useState("");
    const selectedDocument = openInvoices.find(
        (document) => document.id === documentId
    );
    const [receiptDate, setReceiptDate] = useState(today);
    const [reference, setReference] = useState("");
    const [amount, setAmount] = useState(0);
    const [notes, setNotes] = useState("");

    return (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
            <Panel>
                <h2 className="text-lg font-semibold">Receipts</h2>
                <Table
                    headers={["Date", "Reference", "Customer", "Amount"]}
                    rows={receipts.map((receipt) => [
                        receipt.receiptDate,
                        receipt.reference,
                        customerName(customers, receipt.customerId),
                        formatMoney(receipt.amount),
                    ])}
                />
            </Panel>
            <Panel>
                <h2 className="text-lg font-semibold">Allocate receipt</h2>
                <form
                    className="mt-5 space-y-4"
                    onSubmit={(event) => {
                        event.preventDefault();
                        if (!selectedDocument) return;

                        const allocationAmount = Math.min(
                            amount,
                            selectedDocument.amountOutstanding
                        );

                        onCreate({
                            receiptDate,
                            reference,
                            customerId: selectedDocument.customerId,
                            amount: allocationAmount,
                            allocations: [
                                {
                                    documentId: selectedDocument.id,
                                    amount: allocationAmount,
                                },
                            ],
                            notes,
                        });
                    }}
                >
                    <Field label="Invoice">
                        <SelectInput
                            onChange={(event) => {
                                setDocumentId(event.target.value);
                                const nextDocument = openInvoices.find(
                                    (document) =>
                                        document.id === event.target.value
                                );
                                setAmount(nextDocument?.amountOutstanding ?? 0);
                            }}
                            required
                            value={documentId}
                        >
                            <option value="">Select invoice</option>
                            {openInvoices.map((document) => (
                                <option key={document.id} value={document.id}>
                                    {document.documentNumber} -{" "}
                                    {formatMoney(document.amountOutstanding)}
                                </option>
                            ))}
                        </SelectInput>
                    </Field>
                    <Field label="Receipt date">
                        <TextInput
                            onChange={(event) =>
                                setReceiptDate(event.target.value)
                            }
                            type="date"
                            value={receiptDate}
                        />
                    </Field>
                    <Field label="Reference">
                        <TextInput
                            onChange={(event) =>
                                setReference(event.target.value)
                            }
                            required
                            value={reference}
                        />
                    </Field>
                    <Field label="Amount">
                        <TextInput
                            max={selectedDocument?.amountOutstanding}
                            min="0"
                            onChange={(event) =>
                                setAmount(Number(event.target.value))
                            }
                            step="0.01"
                            type="number"
                            value={amount}
                        />
                    </Field>
                    <Field label="Notes">
                        <TextArea
                            onChange={(event) => setNotes(event.target.value)}
                            value={notes}
                        />
                    </Field>
                    <Button
                        disabled={isSaving || !selectedDocument}
                        type="submit"
                    >
                        Allocate receipt
                    </Button>
                </form>
            </Panel>
        </div>
    );
}

function ReportsSection({
    customers,
    reports,
}: {
    customers: ContactRecord[];
    reports: ReturnType<typeof buildReports>;
}) {
    return (
        <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-4">
                <Metric
                    label="Current"
                    value={formatMoney(reports.ageing.current)}
                />
                <Metric
                    label="30 days"
                    value={formatMoney(reports.ageing["30"])}
                />
                <Metric
                    label="60 days"
                    value={formatMoney(reports.ageing["60"])}
                />
                <Metric
                    label="90+ days"
                    value={formatMoney(reports.ageing["90"])}
                />
            </div>
            <Panel>
                <h2 className="text-lg font-semibold">Customer ageing</h2>
                <Table
                    headers={["Customer", "Current", "30", "60", "90+"]}
                    rows={reports.customerAgeing.map((row) => [
                        customerName(customers, row.customerId),
                        formatMoney(row.current),
                        formatMoney(row["30"]),
                        formatMoney(row["60"]),
                        formatMoney(row["90"]),
                    ])}
                />
            </Panel>
            <Panel>
                <h2 className="text-lg font-semibold">Job profitability</h2>
                <Table
                    headers={["Job", "Income", "Expenses", "Profit"]}
                    rows={reports.jobProfitability.map((row) => [
                        row.name,
                        formatMoney(row.income),
                        formatMoney(row.expenses),
                        formatMoney(row.profit),
                    ])}
                />
            </Panel>
            <Panel>
                <h2 className="text-lg font-semibold">Expenses by month</h2>
                <Table
                    headers={["Month", "Amount"]}
                    rows={reports.expensesByMonth.map((row) => [
                        row.month,
                        formatMoney(row.amount),
                    ])}
                />
            </Panel>
        </div>
    );
}

function SettingsSection({
    categories,
    isSaving,
    onCreateCategory,
}: {
    categories: AccountingData["expenseCategories"];
    isSaving: boolean;
    onCreateCategory: (name: string) => void;
}) {
    const [name, setName] = useState("");

    return (
        <div className="grid gap-6 lg:grid-cols-[24rem_minmax(0,1fr)]">
            <Panel>
                <h2 className="text-lg font-semibold">Expense categories</h2>
                <form
                    className="mt-5 space-y-4"
                    onSubmit={(event) => {
                        event.preventDefault();
                        onCreateCategory(name);
                        setName("");
                    }}
                >
                    <Field label="Category name">
                        <TextInput
                            onChange={(event) => setName(event.target.value)}
                            required
                            value={name}
                        />
                    </Field>
                    <Button disabled={isSaving} type="submit">
                        Save category
                    </Button>
                </form>
            </Panel>
            <Panel>
                <h2 className="text-lg font-semibold">Current categories</h2>
                <div className="mt-4 flex flex-wrap gap-2">
                    {categories.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            No categories yet.
                        </p>
                    ) : (
                        categories.map((category) => (
                            <span
                                className="rounded-md border bg-muted/30 px-3 py-1 text-sm"
                                key={category.id}
                            >
                                {category.name}
                            </span>
                        ))
                    )}
                </div>
            </Panel>
        </div>
    );
}

function Table({
    headers,
    rows,
}: {
    headers: string[];
    rows: Array<Array<React.ReactNode>>;
}) {
    return (
        <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[42rem] text-left text-sm">
                <thead className="border-b text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                        {headers.map((header) => (
                            <th className="px-3 py-3 font-medium" key={header}>
                                {header}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.length === 0 ? (
                        <tr>
                            <td
                                className="px-3 py-6 text-center text-muted-foreground"
                                colSpan={headers.length}
                            >
                                No records yet.
                            </td>
                        </tr>
                    ) : (
                        rows.map((row, index) => (
                            <tr
                                className="border-b last:border-b-0"
                                key={index}
                            >
                                {row.map((cell, cellIndex) => (
                                    <td
                                        className="max-w-[18rem] px-3 py-3 align-top"
                                        key={cellIndex}
                                    >
                                        {cell}
                                    </td>
                                ))}
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );
}

function buildReports(data: AccountingData) {
    const invoiceDocuments = data.documents.filter(isInvoice);
    const ageing = { current: 0, "30": 0, "60": 0, "90": 0 };
    const customerAgeing = data.customers.map((customer) => ({
        customerId: customer.id,
        current: 0,
        "30": 0,
        "60": 0,
        "90": 0,
    }));

    invoiceDocuments.forEach((document) => {
        const bucket = getAgeBucket(document);
        ageing[bucket] = roundMoney(
            ageing[bucket] + document.amountOutstanding
        );
        const row = customerAgeing.find(
            (customerRow) => customerRow.customerId === document.customerId
        );

        if (row) {
            row[bucket] = roundMoney(row[bucket] + document.amountOutstanding);
        }
    });

    const jobProfitability = data.jobs.map((job) => {
        const income = invoiceDocuments
            .filter((document) => document.jobId === job.id)
            .reduce((total, document) => total + document.grandTotal, 0);
        const expenses = data.purchases
            .filter((purchase) => purchase.jobId === job.id)
            .reduce((total, purchase) => total + purchase.amount, 0);

        return {
            id: job.id,
            name: job.name,
            income: roundMoney(income),
            expenses: roundMoney(expenses),
            profit: roundMoney(income - expenses),
        };
    });

    const expensesByMonth = Object.entries(
        data.purchases.reduce<Record<string, number>>((months, purchase) => {
            months[purchase.month] = roundMoney(
                (months[purchase.month] ?? 0) + purchase.amount
            );
            return months;
        }, {})
    )
        .sort(([left], [right]) => right.localeCompare(left))
        .map(([month, amount]) => ({ month, amount }));

    return {
        ageing,
        customerAgeing,
        expensesByMonth,
        jobProfitability,
        jobs: data.jobs,
    };
}
