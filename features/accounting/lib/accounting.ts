"use client";

import {
    addDoc,
    collection,
    deleteDoc,
    doc,
    getDocs,
    onSnapshot,
    orderBy,
    query,
    runTransaction,
    serverTimestamp,
    setDoc,
    updateDoc,
    writeBatch,
    type FirestoreError,
    type Timestamp,
    type Unsubscribe,
} from "firebase/firestore";

import { getFirebaseDb } from "@/services/firebase/client";

export type VatMode = "exclusive" | "inclusive" | "none";
export type DocumentType =
    | "quotation"
    | "sales_order"
    | "deposit_invoice"
    | "invoice";
export type DocumentStatus =
    | "draft"
    | "sent"
    | "accepted"
    | "invoiced"
    | "part_paid"
    | "paid"
    | "overdue";

export const DEFAULT_DOCUMENT_TERMS = [
    "50% deposit is required for all materials",
    "Balance to be paid on completion",
    "All work strictly COD",
].join("\n");

export type CompanyProfile = {
    id: string;
    name: string;
    registrationNumber: string;
    vatNumber: string;
    address: string;
    email: string;
    phone: string;
    website: string;
    logoUrl: string;
    bankName: string;
    accountHolder: string;
    accountNumber: string;
    branchCode: string;
    accountType: string;
    bankReference: string;
    documentReferencePrefix: string;
    defaultQuotationTerms: string;
    defaultInvoiceTerms: string;
    createdAt: Timestamp | null;
    updatedAt: Timestamp | null;
};

export type ContactRecord = {
    id: string;
    name: string;
    companyName: string;
    email: string;
    phone: string;
    vatNumber: string;
    address: string;
    notes: string;
    balance: number;
    createdAt: Timestamp | null;
    updatedAt: Timestamp | null;
};

export type JobRecord = {
    id: string;
    name: string;
    customerId: string;
    status: "active" | "completed" | "on_hold";
    description: string;
    createdAt: Timestamp | null;
    updatedAt: Timestamp | null;
};

export type DocumentLine = {
    description: string;
    quantity: number;
    unitPrice: number;
    discount: number;
    vatRate: number;
};

export type CompanyDocumentSnapshot = Pick<
    CompanyProfile,
    | "name"
    | "registrationNumber"
    | "vatNumber"
    | "address"
    | "email"
    | "phone"
    | "website"
    | "logoUrl"
    | "bankName"
    | "accountHolder"
    | "accountNumber"
    | "branchCode"
    | "accountType"
    | "bankReference"
>;

export type CustomerDocumentSnapshot = Pick<
    ContactRecord,
    "name" | "companyName" | "email" | "phone" | "vatNumber" | "address"
>;

export type FinancialDocument = {
    id: string;
    type: DocumentType;
    customerId: string;
    jobId: string;
    documentNumber: string;
    reference: string;
    issueDate: string;
    dueDate: string;
    expiryDate: string;
    status: DocumentStatus;
    vatMode: VatMode;
    lines: DocumentLine[];
    subtotal: number;
    vatTotal: number;
    grandTotal: number;
    amountPaid: number;
    amountOutstanding: number;
    termsSnapshot: string;
    companySnapshot: CompanyDocumentSnapshot | null;
    customerSnapshot: CustomerDocumentSnapshot | null;
    finalizedAt: string;
    linkedSourceIds: string[];
    pdfStoragePath: string;
    createdAt: Timestamp | null;
    updatedAt: Timestamp | null;
};

export type PurchaseRecord = {
    id: string;
    supplierId: string;
    jobId: string;
    category: string;
    description: string;
    purchaseDate: string;
    month: string;
    amount: number;
    vatAmount: number;
    paid: boolean;
    attachmentPath: string;
    createdAt: Timestamp | null;
    updatedAt: Timestamp | null;
};

export type ReceiptAllocation = {
    documentId: string;
    amount: number;
};

export type ReceiptRecord = {
    id: string;
    receiptDate: string;
    reference: string;
    customerId: string;
    amount: number;
    allocations: ReceiptAllocation[];
    notes: string;
    createdAt: Timestamp | null;
    updatedAt: Timestamp | null;
};

export type ExpenseCategory = {
    id: string;
    name: string;
    createdAt: Timestamp | null;
    updatedAt: Timestamp | null;
};

export type AccountingData = {
    companies: CompanyProfile[];
    customers: ContactRecord[];
    suppliers: ContactRecord[];
    jobs: JobRecord[];
    documents: FinancialDocument[];
    purchases: PurchaseRecord[];
    receipts: ReceiptRecord[];
    expenseCategories: ExpenseCategory[];
};

export type CompanyInput = Omit<
    CompanyProfile,
    "id" | "createdAt" | "updatedAt"
>;
export type ContactInput = Omit<
    ContactRecord,
    "id" | "balance" | "createdAt" | "updatedAt"
>;
export type JobInput = Omit<JobRecord, "id" | "createdAt" | "updatedAt">;
export type DocumentInput = Omit<
    FinancialDocument,
    "id" | "createdAt" | "updatedAt"
>;
export type PurchaseInput = Omit<
    PurchaseRecord,
    "id" | "createdAt" | "updatedAt"
>;
export type ReceiptInput = Omit<
    ReceiptRecord,
    "id" | "createdAt" | "updatedAt"
>;
export type ExpenseCategoryInput = Omit<
    ExpenseCategory,
    "id" | "createdAt" | "updatedAt"
>;

type CompanyCollectionName =
    | "customers"
    | "suppliers"
    | "jobs"
    | "documents"
    | "purchases"
    | "receipts"
    | "expenseCategories"
    | "numberSequences";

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

function userCompanies(uid: string) {
    return collection(getFirebaseDb(), "users", uid, "companies");
}

function companyDoc(uid: string, companyId: string) {
    return doc(getFirebaseDb(), "users", uid, "companies", companyId);
}

function companyCollection(
    uid: string,
    companyId: string,
    collectionName: CompanyCollectionName
) {
    return collection(
        getFirebaseDb(),
        "users",
        uid,
        "companies",
        companyId,
        collectionName
    );
}

function normalizeNumber(value: unknown) {
    return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function normalizeString(value: unknown) {
    return typeof value === "string" ? value : "";
}

function normalizeTerms(value: unknown) {
    const terms = normalizeString(value).trim();
    if (
        !terms ||
        terms === "Valid for 14 days unless otherwise stated." ||
        terms === "Payment due within 7 days from invoice date." ||
        terms.toLowerCase().includes("no refunds") ||
        terms.toLowerCase().includes("atm deposits")
    ) {
        return DEFAULT_DOCUMENT_TERMS;
    }
    return terms;
}

function normalizeLine(value: unknown): DocumentLine {
    const line = value && typeof value === "object" ? value : {};

    return {
        description: normalizeString((line as DocumentLine).description),
        quantity: normalizeNumber((line as DocumentLine).quantity),
        unitPrice: normalizeNumber((line as DocumentLine).unitPrice),
        discount: normalizeNumber((line as DocumentLine).discount),
        vatRate: normalizeNumber((line as DocumentLine).vatRate),
    };
}

function normalizeCompanySnapshot(
    value: unknown
): CompanyDocumentSnapshot | null {
    if (!value || typeof value !== "object") return null;
    const snapshot = value as CompanyDocumentSnapshot;
    return {
        name: normalizeString(snapshot.name),
        registrationNumber: normalizeString(snapshot.registrationNumber),
        vatNumber: normalizeString(snapshot.vatNumber),
        address: normalizeString(snapshot.address),
        email: normalizeString(snapshot.email),
        phone: normalizeString(snapshot.phone),
        website: normalizeString(snapshot.website),
        logoUrl: normalizeString(snapshot.logoUrl),
        bankName: normalizeString(snapshot.bankName),
        accountHolder: normalizeString(snapshot.accountHolder),
        accountNumber: normalizeString(snapshot.accountNumber),
        branchCode: normalizeString(snapshot.branchCode),
        accountType: normalizeString(snapshot.accountType),
        bankReference: normalizeString(snapshot.bankReference),
    };
}

function normalizeCustomerSnapshot(
    value: unknown
): CustomerDocumentSnapshot | null {
    if (!value || typeof value !== "object") return null;
    const snapshot = value as CustomerDocumentSnapshot;
    return {
        name: normalizeString(snapshot.name),
        companyName: normalizeString(snapshot.companyName),
        email: normalizeString(snapshot.email),
        phone: normalizeString(snapshot.phone),
        vatNumber: normalizeString(snapshot.vatNumber),
        address: normalizeString(snapshot.address),
    };
}

export function calculateDocumentTotals(
    lines: DocumentLine[],
    vatMode: VatMode
) {
    const totals = lines.reduce(
        (current, line) => {
            const lineTotal =
                line.quantity * line.unitPrice * (1 - line.discount / 100);
            const vatRate = line.vatRate / 100;

            if (vatMode === "inclusive") {
                const net = vatRate > 0 ? lineTotal / (1 + vatRate) : lineTotal;
                current.subtotal += net;
                current.vatTotal += lineTotal - net;
                return current;
            }

            current.subtotal += lineTotal;
            current.vatTotal +=
                vatMode === "exclusive" ? lineTotal * vatRate : 0;
            return current;
        },
        { subtotal: 0, vatTotal: 0 }
    );

    const subtotal = roundMoney(totals.subtotal);
    const vatTotal = roundMoney(totals.vatTotal);

    return {
        subtotal,
        vatTotal,
        grandTotal: roundMoney(subtotal + vatTotal),
    };
}

export function roundMoney(value: number) {
    return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatMoney(value: number) {
    return new Intl.NumberFormat("en-ZA", {
        currency: "ZAR",
        style: "currency",
    }).format(value);
}

export function subscribeToAccountingData(
    uid: string,
    activeCompanyId: string | null,
    onData: (data: AccountingData) => void,
    onError: (error: FirestoreError) => void
): Unsubscribe {
    const unsubscribers: Unsubscribe[] = [];
    let currentData = { ...emptyData };

    function publish(partial: Partial<AccountingData>) {
        currentData = { ...currentData, ...partial };
        onData(currentData);
    }

    unsubscribers.push(
        onSnapshot(
            query(userCompanies(uid), orderBy("updatedAt", "desc")),
            (snapshot) => {
                publish({
                    companies: snapshot.docs.map((companySnapshot) => {
                        const data = companySnapshot.data();

                        return {
                            id: companySnapshot.id,
                            name: normalizeString(data.name),
                            registrationNumber: normalizeString(
                                data.registrationNumber
                            ),
                            vatNumber: normalizeString(data.vatNumber),
                            address: normalizeString(data.address),
                            email: normalizeString(data.email),
                            phone: normalizeString(data.phone),
                            website: normalizeString(data.website),
                            logoUrl: normalizeString(data.logoUrl),
                            bankName: normalizeString(data.bankName),
                            accountHolder: normalizeString(data.accountHolder),
                            accountNumber: normalizeString(data.accountNumber),
                            branchCode: normalizeString(data.branchCode),
                            accountType: normalizeString(data.accountType),
                            bankReference: normalizeString(data.bankReference),
                            documentReferencePrefix:
                                normalizeString(data.documentReferencePrefix) ||
                                "786",
                            defaultQuotationTerms: normalizeTerms(
                                data.defaultQuotationTerms
                            ),
                            defaultInvoiceTerms: normalizeTerms(
                                data.defaultInvoiceTerms
                            ),
                            createdAt:
                                (data.createdAt as Timestamp | null) ?? null,
                            updatedAt:
                                (data.updatedAt as Timestamp | null) ?? null,
                        };
                    }),
                });
            },
            onError
        )
    );

    if (!activeCompanyId) {
        publish({
            customers: [],
            suppliers: [],
            jobs: [],
            documents: [],
            purchases: [],
            receipts: [],
            expenseCategories: [],
        });
        return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
    }

    unsubscribers.push(
        subscribeContacts(uid, activeCompanyId, "customers", (customers) =>
            publish({ customers })
        ),
        subscribeContacts(uid, activeCompanyId, "suppliers", (suppliers) =>
            publish({ suppliers })
        ),
        onSnapshot(
            query(
                companyCollection(uid, activeCompanyId, "jobs"),
                orderBy("updatedAt", "desc")
            ),
            (snapshot) =>
                publish({
                    jobs: snapshot.docs.map((jobSnapshot) => {
                        const data = jobSnapshot.data();

                        return {
                            id: jobSnapshot.id,
                            name: normalizeString(data.name),
                            customerId: normalizeString(data.customerId),
                            status:
                                data.status === "completed" ||
                                data.status === "on_hold"
                                    ? data.status
                                    : "active",
                            description: normalizeString(data.description),
                            createdAt:
                                (data.createdAt as Timestamp | null) ?? null,
                            updatedAt:
                                (data.updatedAt as Timestamp | null) ?? null,
                        };
                    }),
                }),
            onError
        ),
        onSnapshot(
            query(
                companyCollection(uid, activeCompanyId, "documents"),
                orderBy("updatedAt", "desc")
            ),
            (snapshot) =>
                publish({
                    documents: snapshot.docs.map((documentSnapshot) => {
                        const data = documentSnapshot.data();

                        return {
                            id: documentSnapshot.id,
                            type: normalizeString(data.type) as DocumentType,
                            customerId: normalizeString(data.customerId),
                            jobId: normalizeString(data.jobId),
                            documentNumber: normalizeString(
                                data.documentNumber
                            ),
                            reference: normalizeString(data.reference),
                            issueDate: normalizeString(data.issueDate),
                            dueDate: normalizeString(data.dueDate),
                            expiryDate: normalizeString(data.expiryDate),
                            status: normalizeString(
                                data.status
                            ) as DocumentStatus,
                            vatMode: normalizeString(data.vatMode) as VatMode,
                            lines: Array.isArray(data.lines)
                                ? data.lines.map(normalizeLine)
                                : [],
                            subtotal: normalizeNumber(data.subtotal),
                            vatTotal: normalizeNumber(data.vatTotal),
                            grandTotal: normalizeNumber(data.grandTotal),
                            amountPaid: normalizeNumber(data.amountPaid),
                            amountOutstanding: normalizeNumber(
                                data.amountOutstanding
                            ),
                            termsSnapshot: normalizeTerms(data.termsSnapshot),
                            companySnapshot: normalizeCompanySnapshot(
                                data.companySnapshot
                            ),
                            customerSnapshot: normalizeCustomerSnapshot(
                                data.customerSnapshot
                            ),
                            finalizedAt: normalizeString(data.finalizedAt),
                            linkedSourceIds: Array.isArray(data.linkedSourceIds)
                                ? data.linkedSourceIds.map(String)
                                : [],
                            pdfStoragePath: normalizeString(
                                data.pdfStoragePath
                            ),
                            createdAt:
                                (data.createdAt as Timestamp | null) ?? null,
                            updatedAt:
                                (data.updatedAt as Timestamp | null) ?? null,
                        };
                    }),
                }),
            onError
        ),
        onSnapshot(
            query(
                companyCollection(uid, activeCompanyId, "purchases"),
                orderBy("updatedAt", "desc")
            ),
            (snapshot) =>
                publish({
                    purchases: snapshot.docs.map((purchaseSnapshot) => {
                        const data = purchaseSnapshot.data();

                        return {
                            id: purchaseSnapshot.id,
                            supplierId: normalizeString(data.supplierId),
                            jobId: normalizeString(data.jobId),
                            category: normalizeString(data.category),
                            description: normalizeString(data.description),
                            purchaseDate: normalizeString(data.purchaseDate),
                            month: normalizeString(data.month),
                            amount: normalizeNumber(data.amount),
                            vatAmount: normalizeNumber(data.vatAmount),
                            paid: Boolean(data.paid),
                            attachmentPath: normalizeString(
                                data.attachmentPath
                            ),
                            createdAt:
                                (data.createdAt as Timestamp | null) ?? null,
                            updatedAt:
                                (data.updatedAt as Timestamp | null) ?? null,
                        };
                    }),
                }),
            onError
        ),
        onSnapshot(
            query(
                companyCollection(uid, activeCompanyId, "receipts"),
                orderBy("updatedAt", "desc")
            ),
            (snapshot) =>
                publish({
                    receipts: snapshot.docs.map((receiptSnapshot) => {
                        const data = receiptSnapshot.data();

                        return {
                            id: receiptSnapshot.id,
                            receiptDate: normalizeString(data.receiptDate),
                            reference: normalizeString(data.reference),
                            customerId: normalizeString(data.customerId),
                            amount: normalizeNumber(data.amount),
                            allocations: Array.isArray(data.allocations)
                                ? data.allocations.map((allocation) => ({
                                    documentId: normalizeString(
                                        allocation.documentId
                                    ),
                                    amount: normalizeNumber(
                                        allocation.amount
                                    ),
                                }))
                                : [],
                            notes: normalizeString(data.notes),
                            createdAt:
                                (data.createdAt as Timestamp | null) ?? null,
                            updatedAt:
                                (data.updatedAt as Timestamp | null) ?? null,
                        };
                    }),
                }),
            onError
        ),
        onSnapshot(
            query(
                companyCollection(uid, activeCompanyId, "expenseCategories"),
                orderBy("updatedAt", "desc")
            ),
            (snapshot) =>
                publish({
                    expenseCategories: snapshot.docs.map((categorySnapshot) => {
                        const data = categorySnapshot.data();

                        return {
                            id: categorySnapshot.id,
                            name: normalizeString(data.name),
                            createdAt:
                                (data.createdAt as Timestamp | null) ?? null,
                            updatedAt:
                                (data.updatedAt as Timestamp | null) ?? null,
                        };
                    }),
                }),
            onError
        )
    );

    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
}

function subscribeContacts(
    uid: string,
    companyId: string,
    collectionName: "customers" | "suppliers",
    onData: (contacts: ContactRecord[]) => void
) {
    return onSnapshot(
        query(
            companyCollection(uid, companyId, collectionName),
            orderBy("updatedAt", "desc")
        ),
        (snapshot) =>
            onData(
                snapshot.docs.map((contactSnapshot) => {
                    const data = contactSnapshot.data();

                    return {
                        id: contactSnapshot.id,
                        name: normalizeString(data.name),
                        companyName: normalizeString(data.companyName),
                        email: normalizeString(data.email),
                        phone: normalizeString(data.phone),
                        vatNumber: normalizeString(data.vatNumber),
                        address: normalizeString(data.address),
                        notes: normalizeString(data.notes),
                        balance: normalizeNumber(data.balance),
                        createdAt: (data.createdAt as Timestamp | null) ?? null,
                        updatedAt: (data.updatedAt as Timestamp | null) ?? null,
                    };
                })
            )
    );
}

export async function createCompany(uid: string, input: CompanyInput) {
    await addDoc(userCompanies(uid), {
        ...input,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    });
}

export async function updateCompany(
    uid: string,
    companyId: string,
    input: CompanyInput
) {
    await updateDoc(companyDoc(uid, companyId), {
        ...input,
        updatedAt: serverTimestamp(),
    });
}

export async function deleteCompany(uid: string, companyId: string) {
    const collectionNames: CompanyCollectionName[] = [
        "customers",
        "suppliers",
        "jobs",
        "documents",
        "purchases",
        "receipts",
        "expenseCategories",
        "numberSequences",
    ];
    const database = getFirebaseDb();

    for (const collectionName of collectionNames) {
        const snapshot = await getDocs(
            companyCollection(uid, companyId, collectionName)
        );

        for (let start = 0; start < snapshot.docs.length; start += 400) {
            const batch = writeBatch(database);
            snapshot.docs
                .slice(start, start + 400)
                .forEach((record) => batch.delete(record.ref));
            await batch.commit();
        }
    }

    await deleteDoc(companyDoc(uid, companyId));
}

export async function createContact(
    uid: string,
    companyId: string,
    collectionName: "customers" | "suppliers",
    input: ContactInput
) {
    await addDoc(companyCollection(uid, companyId, collectionName), {
        ...input,
        balance: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    });
}

export async function updateContact(
    uid: string,
    companyId: string,
    collectionName: "customers" | "suppliers",
    contactId: string,
    input: ContactInput
) {
    await updateDoc(
        doc(companyCollection(uid, companyId, collectionName), contactId),
        { ...input, updatedAt: serverTimestamp() }
    );
}

export async function createJob(
    uid: string,
    companyId: string,
    input: JobInput
) {
    await addDoc(companyCollection(uid, companyId, "jobs"), {
        ...input,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    });
}

export async function createFinancialDocument(
    uid: string,
    companyId: string,
    input: DocumentInput,
    referencePrefix: string
) {
    const sequenceRef = doc(
        companyCollection(uid, companyId, "numberSequences"),
        input.type
    );
    const documentRef = doc(
        companyCollection(uid, companyId, "documents")
    );
    const referenceSequenceRef = doc(
        companyCollection(uid, companyId, "numberSequences"),
        "document_reference"
    );

    await runTransaction(getFirebaseDb(), async (transaction) => {
        const sequence = await transaction.get(sequenceRef);
        const needsReference = !input.reference.trim();
        const referenceSequence = needsReference
            ? await transaction.get(referenceSequenceRef)
            : null;
        const suggestedNumber = Number(
            input.documentNumber.split("-").pop()
        );
        const nextNumber =
            normalizeNumber(sequence.data()?.nextNumber) ||
            (Number.isFinite(suggestedNumber) ? suggestedNumber : 1);
        const prefix: Record<DocumentType, string> = {
            quotation: "QUO",
            sales_order: "SO",
            deposit_invoice: "DEP",
            invoice: "INV",
        };
        const normalizedReferencePrefix =
            referencePrefix
                .trim()
                .replace(/[^a-zA-Z0-9]+/g, "-")
                .replace(/^-+|-+$/g, "") || "REF";
        const nextReferenceNumber =
            normalizeNumber(referenceSequence?.data()?.nextNumber) || 1;
        const reference = needsReference
            ? `${normalizedReferencePrefix}-${String(nextReferenceNumber).padStart(4, "0")}`
            : input.reference;

        transaction.set(sequenceRef, {
            nextNumber: nextNumber + 1,
            updatedAt: serverTimestamp(),
        });
        if (needsReference) {
            transaction.set(referenceSequenceRef, {
                nextNumber: nextReferenceNumber + 1,
                updatedAt: serverTimestamp(),
            });
        }
        transaction.set(documentRef, {
            ...input,
            documentNumber: `${prefix[input.type]}-${String(nextNumber).padStart(4, "0")}`,
            reference,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
        });
    });
}

export async function updateFinancialDocument(
    uid: string,
    companyId: string,
    documentId: string,
    input: Partial<DocumentInput>
) {
    await updateDoc(
        doc(companyCollection(uid, companyId, "documents"), documentId),
        {
            ...input,
            updatedAt: serverTimestamp(),
        }
    );
}

export async function deleteFinancialDocument(
    uid: string,
    companyId: string,
    documentId: string
) {
    const db = getFirebaseDb();
    const documentsCollection = companyCollection(
        uid,
        companyId,
        "documents"
    );
    const receiptsCollection = companyCollection(uid, companyId, "receipts");
    const [documentsSnapshot, receiptsSnapshot] = await Promise.all([
        getDocs(documentsCollection),
        getDocs(receiptsCollection),
    ]);
    const batch = writeBatch(db);
    let operationCount = 1;

    batch.delete(doc(documentsCollection, documentId));

    documentsSnapshot.docs.forEach((documentSnapshot) => {
        if (documentSnapshot.id === documentId) return;

        const linkedSourceIds: string[] = Array.isArray(
            documentSnapshot.data().linkedSourceIds
        )
            ? documentSnapshot.data().linkedSourceIds.map(String)
            : [];
        const nextSourceIds = linkedSourceIds.filter(
            (sourceId) => sourceId !== documentId
        );

        if (nextSourceIds.length !== linkedSourceIds.length) {
            batch.update(documentSnapshot.ref, {
                linkedSourceIds: nextSourceIds,
                updatedAt: serverTimestamp(),
            });
            operationCount += 1;
        }
    });

    receiptsSnapshot.docs.forEach((receiptSnapshot) => {
        const allocations: ReceiptAllocation[] = Array.isArray(
            receiptSnapshot.data().allocations
        )
            ? receiptSnapshot
                .data()
                .allocations.map((allocation: unknown) => {
                    const value =
                        allocation && typeof allocation === "object"
                            ? (allocation as Partial<ReceiptAllocation>)
                            : {};

                    return {
                        documentId: normalizeString(value.documentId),
                        amount: normalizeNumber(value.amount),
                    };
                })
            : [];
        const remainingAllocations = allocations.filter(
            (allocation) => allocation.documentId !== documentId
        );

        if (remainingAllocations.length === allocations.length) return;

        if (remainingAllocations.length === 0) {
            batch.delete(receiptSnapshot.ref);
        } else {
            batch.update(receiptSnapshot.ref, {
                allocations: remainingAllocations,
                amount: roundMoney(
                    remainingAllocations.reduce(
                        (total, allocation) => total + allocation.amount,
                        0
                    )
                ),
                updatedAt: serverTimestamp(),
            });
        }
        operationCount += 1;
    });

    if (operationCount > 500) {
        throw new Error(
            "This document has too many linked records to delete in one operation."
        );
    }

    await batch.commit();
}

export async function createPurchase(
    uid: string,
    companyId: string,
    input: PurchaseInput
) {
    await addDoc(companyCollection(uid, companyId, "purchases"), {
        ...input,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    });
}

export async function createReceipt(
    uid: string,
    companyId: string,
    input: ReceiptInput
) {
    await addDoc(companyCollection(uid, companyId, "receipts"), {
        ...input,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    });
}

export async function createExpenseCategory(
    uid: string,
    companyId: string,
    input: ExpenseCategoryInput
) {
    await addDoc(companyCollection(uid, companyId, "expenseCategories"), {
        ...input,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    });
}

export async function deleteAccountingRecord(
    uid: string,
    companyId: string,
    collectionName: Exclude<CompanyCollectionName, "numberSequences">,
    recordId: string
) {
    await deleteDoc(
        doc(companyCollection(uid, companyId, collectionName), recordId)
    );
}

export async function setNumberSequence(
    uid: string,
    companyId: string,
    sequenceId: string,
    nextNumber: number
) {
    await setDoc(
        doc(companyCollection(uid, companyId, "numberSequences"), sequenceId),
        { nextNumber, updatedAt: serverTimestamp() },
        { merge: true }
    );
}
