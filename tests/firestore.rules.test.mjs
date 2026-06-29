import { after, before, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import {
    assertFails,
    assertSucceeds,
    initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
    deleteDoc,
    doc,
    getDoc,
    setDoc,
    Timestamp,
    updateDoc,
} from "firebase/firestore";

const projectId = "demo-accounting-workspace";
const companyPath = "users/alice/companies/company-a";
let testEnvironment;

function audit() {
    const now = Timestamp.now();
    return { createdAt: now, updatedAt: now };
}

function validCompany(overrides = {}) {
    return {
        name: "Amandla Kitchens",
        registrationNumber: "2024/123456/07",
        vatNumber: "4123456789",
        address: "Cape Town",
        email: "accounts@example.com",
        phone: "+27 21 000 0000",
        website: "https://example.com",
        logoUrl: "",
        bankName: "FNB",
        accountHolder: "Amandla Kitchens",
        accountNumber: "123456789",
        branchCode: "250655",
        accountType: "Cheque",
        bankReference: "Use the document reference",
        documentReferencePrefix: "786",
        defaultQuotationTerms: "Valid for 14 days.",
        defaultInvoiceTerms: "Payment due in 7 days.",
        ...audit(),
        ...overrides,
    };
}

function validContact(overrides = {}) {
    return {
        name: "Naledi Mokoena",
        companyName: "Naledi Projects",
        email: "naledi@example.com",
        phone: "+27 82 000 0000",
        vatNumber: "",
        address: "Johannesburg",
        notes: "",
        balance: 0,
        ...audit(),
        ...overrides,
    };
}

function validJob(overrides = {}) {
    return {
        name: "Restaurant fit-out",
        customerId: "customer-a",
        status: "active",
        description: "Kitchen installation",
        ...audit(),
        ...overrides,
    };
}

function validDocument(overrides = {}) {
    return {
        type: "invoice",
        customerId: "customer-a",
        jobId: "job-a",
        documentNumber: "786-0001",
        reference: "786-0001",
        issueDate: "2026-06-17",
        dueDate: "2026-06-24",
        expiryDate: "",
        status: "draft",
        vatMode: "exclusive",
        lines: [
            {
                description: "Labour",
                quantity: 1,
                unitPrice: 1000,
                discount: 0,
                vatRate: 15,
            },
        ],
        subtotal: 1000,
        vatTotal: 150,
        grandTotal: 1150,
        amountPaid: 0,
        amountOutstanding: 1150,
        termsSnapshot: "Payment due in 7 days.",
        companySnapshot: null,
        customerSnapshot: null,
        finalizedAt: "",
        linkedSourceIds: [],
        pdfStoragePath: "",
        ...audit(),
        ...overrides,
    };
}

function validCompanySnapshot(overrides = {}) {
    return {
        name: "Amandla Kitchens",
        registrationNumber: "2024/123456/07",
        vatNumber: "4123456789",
        address: "Cape Town",
        email: "accounts@example.com",
        phone: "+27 21 000 0000",
        website: "https://example.com",
        logoUrl: "",
        bankName: "FNB",
        accountHolder: "Amandla Kitchens",
        accountNumber: "123456789",
        branchCode: "250655",
        accountType: "Cheque",
        bankReference: "Use the document reference",
        ...overrides,
    };
}

function validCustomerSnapshot(overrides = {}) {
    return {
        name: "Naledi Mokoena",
        companyName: "Naledi Projects",
        email: "naledi@example.com",
        phone: "+27 82 000 0000",
        vatNumber: "",
        address: "Johannesburg",
        ...overrides,
    };
}

function validNumberSequence(overrides = {}) {
    return {
        nextNumber: 2,
        updatedAt: Timestamp.now(),
        ...overrides,
    };
}

function validPurchase(overrides = {}) {
    return {
        supplierId: "supplier-a",
        jobId: "job-a",
        category: "Materials",
        description: "Board and fittings",
        purchaseDate: "2026-06-17",
        month: "2026-06",
        amount: 450,
        vatAmount: 58.7,
        paid: false,
        attachmentPath: "",
        ...audit(),
        ...overrides,
    };
}

function validReceipt(overrides = {}) {
    return {
        receiptDate: "2026-06-17",
        reference: "BANK-001",
        customerId: "customer-a",
        amount: 500,
        allocations: [{ documentId: "invoice-a", amount: 500 }],
        notes: "",
        ...audit(),
        ...overrides,
    };
}

before(async () => {
    testEnvironment = await initializeTestEnvironment({
        projectId,
        firestore: {
            rules: await readFile("firestore.rules", "utf8"),
        },
    });
});

beforeEach(async () => {
    await testEnvironment.clearFirestore();
});

after(async () => {
    await testEnvironment.cleanup();
});

describe("accounting Firestore rules", () => {
    test("denies unauthenticated company reads and writes", async () => {
        const db = testEnvironment.unauthenticatedContext().firestore();

        await assertFails(getDoc(doc(db, companyPath)));
        await assertFails(setDoc(doc(db, companyPath), validCompany()));
    });

    test("allows the owner to manage their own company", async () => {
        const db = testEnvironment.authenticatedContext("alice").firestore();
        const company = doc(db, companyPath);

        await assertSucceeds(setDoc(company, validCompany()));
        const snapshot = await assertSucceeds(getDoc(company));
        assert.equal(snapshot.data().name, "Amandla Kitchens");
        await assertSucceeds(
            updateDoc(company, {
                name: "Amandla Kitchens Pty Ltd",
                updatedAt: Timestamp.now(),
            })
        );
        await assertSucceeds(deleteDoc(company));
    });

    test("allows the owner to update website and banking profile fields", async () => {
        const db = testEnvironment.authenticatedContext("alice").firestore();
        const company = doc(db, companyPath);

        await assertSucceeds(setDoc(company, validCompany()));
        await assertSucceeds(
            updateDoc(company, {
                website: "https://amandla.example",
                accountHolder: "Amandla Kitchens Pty Ltd",
                accountType: "Business Cheque",
                updatedAt: Timestamp.now(),
            })
        );

        const snapshot = await assertSucceeds(getDoc(company));
        assert.equal(snapshot.data().website, "https://amandla.example");
        assert.equal(
            snapshot.data().accountHolder,
            "Amandla Kitchens Pty Ltd"
        );
        assert.equal(snapshot.data().accountType, "Business Cheque");
    });

    test("denies access to another user's company", async () => {
        await testEnvironment.withSecurityRulesDisabled(async (context) => {
            await setDoc(doc(context.firestore(), companyPath), validCompany());
        });

        const bobDb = testEnvironment.authenticatedContext("bob").firestore();

        await assertFails(getDoc(doc(bobDb, companyPath)));
        await assertFails(
            setDoc(
                doc(bobDb, "users/alice/companies/company-b"),
                validCompany({ name: "Wrong owner" })
            )
        );
    });

    test("allows representative company subcollection writes", async () => {
        const db = testEnvironment.authenticatedContext("alice").firestore();

        await assertSucceeds(setDoc(doc(db, companyPath), validCompany()));
        await assertSucceeds(
            setDoc(
                doc(db, `${companyPath}/customers/customer-a`),
                validContact()
            )
        );
        await assertSucceeds(
            setDoc(
                doc(db, `${companyPath}/suppliers/supplier-a`),
                validContact()
            )
        );
        await assertSucceeds(
            setDoc(doc(db, `${companyPath}/jobs/job-a`), validJob())
        );
        await assertSucceeds(
            setDoc(
                doc(db, `${companyPath}/documents/invoice-a`),
                validDocument()
            )
        );
        await assertSucceeds(
            setDoc(
                doc(db, `${companyPath}/purchases/purchase-a`),
                validPurchase()
            )
        );
        await assertSucceeds(
            setDoc(doc(db, `${companyPath}/receipts/receipt-a`), validReceipt())
        );
        await assertSucceeds(
            setDoc(doc(db, `${companyPath}/expenseCategories/category-a`), {
                name: "Materials",
                ...audit(),
            })
        );
    });

    test("allows the owner full document CRUD", async () => {
        const db = testEnvironment.authenticatedContext("alice").firestore();
        const documentReference = doc(
            db,
            `${companyPath}/documents/invoice-a`
        );

        await assertSucceeds(setDoc(documentReference, validDocument()));
        await assertSucceeds(getDoc(documentReference));
        await assertSucceeds(
            updateDoc(documentReference, {
                status: "sent",
                updatedAt: Timestamp.now(),
            })
        );
        await assertSucceeds(deleteDoc(documentReference));
    });

    test("allows owner document creation flow with number sequences and finalized snapshots", async () => {
        const db = testEnvironment.authenticatedContext("alice").firestore();

        await assertSucceeds(setDoc(doc(db, companyPath), validCompany()));
        await assertSucceeds(
            setDoc(
                doc(db, `${companyPath}/numberSequences/invoice`),
                validNumberSequence()
            )
        );
        await assertSucceeds(
            setDoc(
                doc(db, `${companyPath}/numberSequences/document_reference`),
                validNumberSequence({ nextNumber: 8 })
            )
        );
        await assertSucceeds(
            setDoc(
                doc(db, `${companyPath}/documents/invoice-finalized`),
                validDocument({
                    documentNumber: "INV-0002",
                    reference: "786-0008",
                    status: "sent",
                    companySnapshot: validCompanySnapshot(),
                    customerSnapshot: validCustomerSnapshot(),
                    finalizedAt: "2026-06-29T10:00:00.000Z",
                })
            )
        );
    });

    test("denies another user number sequence and finalized document writes", async () => {
        const bobDb = testEnvironment.authenticatedContext("bob").firestore();

        await assertFails(
            setDoc(
                doc(bobDb, `${companyPath}/numberSequences/invoice`),
                validNumberSequence()
            )
        );
        await assertFails(
            setDoc(
                doc(bobDb, `${companyPath}/numberSequences/document_reference`),
                validNumberSequence({ nextNumber: 8 })
            )
        );
        await assertFails(
            setDoc(
                doc(bobDb, `${companyPath}/documents/invoice-finalized`),
                validDocument({
                    documentNumber: "INV-0002",
                    reference: "786-0008",
                    status: "sent",
                    companySnapshot: validCompanySnapshot(),
                    customerSnapshot: validCustomerSnapshot(),
                    finalizedAt: "2026-06-29T10:00:00.000Z",
                })
            )
        );
    });

    test("rejects malformed accounting records and unexpected fields", async () => {
        const db = testEnvironment.authenticatedContext("alice").firestore();

        await assertFails(
            setDoc(doc(db, companyPath), validCompany({ name: "" }))
        );
        await assertFails(
            setDoc(
                doc(db, companyPath),
                validCompany({ logoUrl: "x".repeat(300_000) })
            )
        );
        await assertFails(
            setDoc(
                doc(db, `${companyPath}/customers/customer-a`),
                validContact({ ownerId: "alice" })
            )
        );
        await assertFails(
            setDoc(
                doc(db, `${companyPath}/documents/invoice-a`),
                validDocument({ type: "credit_note" })
            )
        );
        await assertFails(
            setDoc(
                doc(db, `${companyPath}/documents/invoice-finalized`),
                validDocument({
                    companySnapshot: { name: "Amandla Kitchens" },
                    customerSnapshot: validCustomerSnapshot(),
                    finalizedAt: "2026-06-29T10:00:00.000Z",
                })
            )
        );
        await assertFails(
            setDoc(
                doc(db, `${companyPath}/receipts/receipt-a`),
                validReceipt({ amount: 0 })
            )
        );
    });
});
