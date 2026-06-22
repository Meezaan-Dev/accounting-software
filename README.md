# Accounting Workspace

A Next.js App Router and Firebase accounting MVP for South African small
business bookkeeping workflows.

The product identity is independent from the companies managed inside it. Set
`NEXT_PUBLIC_APP_NAME` and `NEXT_PUBLIC_APP_TAGLINE` to configure the app-level
branding for a deployment. Each company keeps its own name, logo, registration,
tax, contact, banking, and document settings.

## Included Flow

1. Sign in with an existing Firebase email/password admin account.
2. Exchange the Firebase ID token for a five-day `httpOnly` session cookie.
3. Verify the session on protected server-rendered dashboard routes.
4. Manage multiple companies and company-scoped accounting records in Firestore.

## MVP Features

- Company profiles with registration/CK number, VAT number, address, contact,
  banking details, and default document terms.
- Customers, suppliers, and jobs.
- Full document CRUD for quotations, sales orders, deposit invoices, and
  invoices, including preview, editing, confirmed deletion, custom terms, line
  removal, ZAR totals, and VAT-inclusive, VAT-exclusive, or no-VAT handling.
- Quotation to sales order, and sales order to deposit/final invoice conversion.
- Separate sequential document numbers (`QUO-0001`, `SO-0001`, `DEP-0001`, and
  `INV-0001`) plus a company-wide reference such as `786-0001`. Converted
  documents retain the source reference. Deleted numbers are never reused.
- Finalized documents keep their assigned number and original company/customer
  snapshots when edited. Deleting a document also removes stale conversion
  links and its receipt allocations.
- Purchases and expenses with supplier, job, category, month, and paid status.
- Manual receipt allocation against open invoices with outstanding-balance
  updates.
- Reports for customer ageing, invoice/payment status, cash received, expenses
  by month, supplier outstanding, and job profitability.

Firestore data is stored under the signed-in admin:

```text
users/{uid}/companies/{companyId}
users/{uid}/companies/{companyId}/customers/{customerId}
users/{uid}/companies/{companyId}/suppliers/{supplierId}
users/{uid}/companies/{companyId}/jobs/{jobId}
users/{uid}/companies/{companyId}/documents/{documentId}
users/{uid}/companies/{companyId}/purchases/{purchaseId}
users/{uid}/companies/{companyId}/receipts/{receiptId}
users/{uid}/companies/{companyId}/expenseCategories/{categoryId}
users/{uid}/companies/{companyId}/numberSequences/{sequenceId}
```

## Firebase Project Setup

1. Create a Firebase project and Web app.
2. Enable **Authentication > Sign-in method > Email/Password**.
3. Create the single admin user in Firebase Authentication.
4. Create a Cloud Firestore database.
5. In **Project settings > Service accounts**, generate a private key for local
   server-side session management.
6. Copy `.env.example` to `.env.local` and replace the example values.

Keep `FIREBASE_ADMIN_PRIVATE_KEY` quoted and preserve its `\n` sequences. Never
commit `.env.local` or a service-account JSON file.

## Run

```bash
npm install
npm run dev
```

Deploy rules for the selected Firebase project with:

```bash
npx firebase-tools use your-project-id
npx firebase-tools deploy --only firestore:rules
```

Add each deployed app domain to **Authentication > Settings > Authorized
domains**.

## Local Emulators

For local Firebase emulators, keep these values in `.env.local`:

```env
NEXT_PUBLIC_APP_NAME=Accounting Workspace
NEXT_PUBLIC_APP_TAGLINE=Multi-company accounting
NEXT_PUBLIC_FIREBASE_PROJECT_ID=demo-accounting-workspace
FIREBASE_ADMIN_PROJECT_ID=demo-accounting-workspace
NEXT_PUBLIC_USE_FIREBASE_EMULATORS=true
FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
GCLOUD_PROJECT=demo-accounting-workspace
```

Use two terminals:

```bash
npm run emulators
npm run dev
```

Open the app at `http://localhost:3000` and the Emulator UI at
`http://127.0.0.1:4000`.

## Verification

```bash
npm run test:rules
npm run typecheck
npm run lint
npm run build
```

The application targets the current stable Next.js release rather than a
canary build so production deployments receive supported security patches.

The rules tests verify unauthenticated denial, owner access, cross-user denial,
company isolation, representative valid writes, and malformed write rejection.

## Notes

- This MVP is not a double-entry ledger and does not include bank feeds.
- PDF generation and company-logo upload are included. Logos are compressed in
  the browser and stored in the company Firestore document, so Firebase Storage
  is not required.
- Email sending and CSV exports remain extension points for a future pass.
- Firebase Admin is used only for session management. Browser Firestore calls
  remain subject to Security Rules.

## Document Lifecycle

Documents can be created, previewed, edited, converted, and deleted from the
Documents screen. Editing never changes a document's type or assigned number.
The available statuses depend on the document type; invoices additionally
support part-paid, paid, and overdue states. Deletion requires typing the exact
document number and does not roll back its sequence.
