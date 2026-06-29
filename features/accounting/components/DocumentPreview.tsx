"use client";

import Image from "next/image";
import { forwardRef, useRef, useState } from "react";
import { Download, Printer, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
    formatMoney,
    type CompanyDocumentSnapshot,
    type CompanyProfile,
    type ContactRecord,
    type CustomerDocumentSnapshot,
    type FinancialDocument,
} from "@/features/accounting/lib/accounting";

const documentLabels = {
    quotation: "Quotation",
    sales_order: "Sales Order",
    deposit_invoice: "Deposit Invoice",
    invoice: "Tax Invoice",
};

function formatDate(value: string) {
    if (!value) return "—";
    return new Intl.DateTimeFormat("en-ZA", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    }).format(new Date(`${value}T00:00:00`));
}

function lineTotal(line: FinancialDocument["lines"][number]) {
    return Math.max(
        0,
        line.quantity * line.unitPrice * (1 - line.discount / 100)
    );
}

function getDocumentPreviewLabel(document: FinancialDocument) {
    const prefix = document.reference.trim().split("-")[0] || "786";
    return `${prefix}-${document.documentNumber}`;
}

type CompanyView = CompanyProfile | CompanyDocumentSnapshot;
type CustomerView = ContactRecord | CustomerDocumentSnapshot;

export const DocumentPreview = forwardRef<
    HTMLDivElement,
    {
        company: CompanyView;
        customer: CustomerView;
        document: FinancialDocument;
    }
>(({ company, customer, document }, ref) => {
    const customerDisplayName = customer.companyName || customer.name;
    const addressLines = company.address
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
    const terms = document.termsSnapshot
        .split("\n")
        .map((term) => term.trim())
        .filter(Boolean);
    const showsPaymentDue =
        document.type === "invoice" || document.type === "deposit_invoice";

    return (
        <div className="accounting-document" id="accounting-print-document" ref={ref}>
            <header className="accounting-document__header">
                <div className="accounting-document__company">
                    {company.logoUrl ? (
                        <Image
                            alt={company.name}
                            height={70}
                            className="accounting-document__company-logo"
                            src={company.logoUrl}
                            unoptimized
                            width={180}
                        />
                    ) : null}
                    <strong className="accounting-document__company-name">
                        {company.name}
                    </strong>
                    <div className="accounting-document__address">
                        {addressLines.length > 0 ? (
                            addressLines.map((line) => (
                                <span key={line}>{line}</span>
                            ))
                        ) : (
                            <span>Address not set</span>
                        )}
                    </div>
                </div>
                <dl className="accounting-document__contact">
                    <div>
                        <dt>Telephone</dt><dd>{company.phone || "—"}</dd>
                    </div>
                    <div>
                        <dt>VAT Reg.</dt>
                        <dd>{company.vatNumber || "Not registered"}</dd>
                    </div>
                    <div>
                        <dt>Email</dt>
                        <dd className="accounting-document__contact-value--nowrap">
                            {company.email || "—"}
                        </dd>
                    </div>
                    <div>
                        <dt>Web</dt>
                        <dd className="accounting-document__contact-value--nowrap">
                            {company.website || "—"}
                        </dd>
                    </div>
                </dl>
                <dl className="accounting-document__meta">
                    <div>
                        <dt>Reference</dt>
                        <dd>{document.reference || "—"}</dd>
                    </div>
                    <div>
                        <dt>Date</dt>
                        <dd>{formatDate(document.issueDate)}</dd>
                    </div>
                    <div>
                        <dt>No.</dt><dd>{document.documentNumber}</dd>
                    </div>
                    <div><dt>Page</dt><dd>1</dd></div>
                </dl>
            </header>

            <div className="accounting-document__body">
                <section className="accounting-document__customer-band">
                    <div>
                        <span>Bill To</span>
                        <strong>{customerDisplayName}</strong>
                        <p>{customer.address}</p>
                    </div>
                    <div>
                        <span>Deliver To</span>
                        <strong>{customerDisplayName}</strong>
                        <p>{customer.address}</p>
                    </div>
                </section>

                <section className="accounting-document__title">
                    <h1>{documentLabels[document.type]}</h1>
                    {document.type === "quotation" && document.expiryDate ? (
                        <span>
                            Valid until{" "}
                            <strong>{formatDate(document.expiryDate)}</strong>
                        </span>
                    ) : null}
                    {showsPaymentDue ? (
                        <span>
                            Payment due{" "}
                            <strong>{formatDate(document.dueDate)}</strong>
                        </span>
                    ) : null}
                </section>

                <section className="accounting-document__customer-meta">
                    <div>
                        <span>Customer VAT Reg.</span>
                        <strong>{customer.vatNumber || "—"}</strong>
                    </div>
                    <div>
                        <span>Contact</span>
                        <strong>{customer.name || "—"}</strong>
                    </div>
                    <div>
                        <span>Email</span>
                        <strong>{customer.email || "—"}</strong>
                    </div>
                    {document.linkedSourceIds.length > 0 ? (
                        <div>
                            <span>Linked records</span>
                            <strong>{document.linkedSourceIds.length}</strong>
                        </div>
                    ) : null}
                </section>

                <table className="accounting-document__items">
                    <thead>
                        <tr>
                            <th>Description</th><th>Quantity</th>
                            <th>Unit Price</th><th>Discount</th><th>Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        {document.lines.map((line, index) => (
                            <tr key={`${line.description}-${index}`}>
                                <td>{line.description}</td>
                                <td>{line.quantity}</td>
                                <td>{formatMoney(line.unitPrice)}</td>
                                <td>{line.discount}%</td>
                                <td>{formatMoney(lineTotal(line))}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <section className="accounting-document__summary">
                    <div />
                    <dl>
                        <div>
                            <dt>Subtotal</dt>
                            <dd>{formatMoney(document.subtotal)}</dd>
                        </div>
                        <div>
                            <dt>VAT</dt>
                            <dd>{formatMoney(document.vatTotal)}</dd>
                        </div>
                        <div className="total">
                            <dt>Total</dt>
                            <dd>{formatMoney(document.grandTotal)}</dd>
                        </div>
                        {document.amountPaid > 0 ? (
                            <>
                                <div>
                                    <dt>Paid</dt>
                                    <dd>− {formatMoney(document.amountPaid)}</dd>
                                </div>
                                <div className="balance">
                                    <dt>Balance due</dt>
                                    <dd>
                                        {formatMoney(document.amountOutstanding)}
                                    </dd>
                                </div>
                            </>
                        ) : null}
                    </dl>
                </section>
            </div>

            <footer className="accounting-document__footer">
                <div>
                    <h2>Terms and Conditions</h2>
                    {terms.map((term) => <p key={term}>{term}</p>)}
                </div>
                <div>
                    <h2>Banking Details</h2>
                    {company.bankName || company.accountNumber ? (
                        <>
                            <p>
                                <strong>{company.bankName}</strong>
                                {company.accountType
                                    ? ` · ${company.accountType}`
                                    : ""}
                            </p>
                            <p>Account holder: {company.accountHolder}</p>
                            <p>
                                Account number: {company.accountNumber} · Branch:{" "}
                                {company.branchCode}
                            </p>
                            <p>
                                {company.bankReference ||
                                    "Use the document reference as payment reference"}
                            </p>
                        </>
                    ) : (
                        <p>Complete banking details in the company profile.</p>
                    )}
                </div>
            </footer>
        </div>
    );
});

DocumentPreview.displayName = "DocumentPreview";

export function DocumentPreviewDialog({
    company,
    customer,
    document,
    onClose,
}: {
    company: CompanyView;
    customer: CustomerView;
    document: FinancialDocument;
    onClose: () => void;
}) {
    const previewRef = useRef<HTMLDivElement>(null);
    const [exporting, setExporting] = useState(false);
    const previewLabel = getDocumentPreviewLabel(document);

    async function download() {
        if (!previewRef.current) return;
        setExporting(true);
        try {
            const { downloadDocumentPdf } = await import(
                "@/features/accounting/lib/export-document"
            );
            await downloadDocumentPdf(
                previewRef.current,
                previewLabel
            );
        } finally {
            setExporting(false);
        }
    }

    return (
        <div
            aria-label={`Preview ${previewLabel}`}
            aria-modal="true"
            className={
                "fixed inset-0 z-50 grid place-items-center bg-black/65 " +
                "p-3 backdrop-blur-sm sm:p-6"
            }
            role="dialog"
        >
            <div
                className={
                    "flex max-h-[calc(100vh-1.5rem)] w-full max-w-6xl " +
                    "flex-col overflow-hidden rounded-xl bg-background " +
                    "shadow-2xl sm:max-h-[calc(100vh-3rem)]"
                }
            >
                <header className="flex min-h-16 items-center gap-2 border-b px-4">
                    <strong className="text-sm">
                        Preview {previewLabel}
                    </strong>
                    <span className="flex-1" />
                    <Button
                        onClick={() => window.print()}
                        type="button"
                        variant="outline"
                    >
                        <Printer />Print
                    </Button>
                    <Button
                        disabled={exporting}
                        onClick={download}
                        type="button"
                    >
                        <Download />
                        {exporting ? "Preparing…" : "Download PDF"}
                    </Button>
                    <Button
                        aria-label="Close preview"
                        onClick={onClose}
                        size="icon"
                        type="button"
                        variant="ghost"
                    >
                        <X />
                    </Button>
                </header>
                <div className="overflow-auto bg-neutral-200 p-4 sm:p-8">
                    <DocumentPreview
                        company={company}
                        customer={customer}
                        document={document}
                        ref={previewRef}
                    />
                </div>
            </div>
        </div>
    );
}
