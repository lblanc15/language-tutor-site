# Manual QR Payment & Installment Verification Plan

## Overview

This plan outlines how to support **0% upfront enrollment submissions**, a **configurable minimum deposit** to unlock `ENROLLED` status, and **full-balance or 2–3 installment payments** using manual QR transfers (GCash, Maya, Bank Transfer) without an automated payment gateway.

---

## 1. Core Payment & Enrollment Flow

1. **Enrollment Submission (`0%` upfront)**
   - Learner submits `/enrollment`.
   - `enrollment_requests` is saved with:
     - `status = "NEW"` (enrollment status)
     - `paymentStatus = "UNPAID"` (derived/tracked payment status)
     - Frozen `tuitionPlan` and `tuitionRate` snapshot
     - Configurable `depositRequired` snapshot (input/configured by admin rather than hardcoded)
     - Unique `referenceCode` (e.g., `AER-26-8F4K2`)
     - Cryptographic `paymentToken` (for `/enrollment/pay/[token]`)
   - Leads remain open indefinitely (no strict 48h auto-archive). Seats are reserved **first-paid, first-enrolled** once the verified deposit meets `depositRequired`.

2. **Emailed Payment Portal (`/enrollment/pay/[token]`)**
   - Plunk emails the private tokenized link to the learner's inbox (proving email ownership).
   - The portal displays only non-sensitive payment info: first name / `referenceCode`, batch, schedule, tuition total, required deposit, verified total so far, remaining balance, installment due dates, exact-amount QR codes, and a receipt submission form.
   - **On-page QR control:** Hosting QRs on `/enrollment/pay/[token]` (instead of attaching raw QR images in emails) allows the server to hide QRs and disable receipt uploads if a batch closes or a payment window expires.

3. **Admin Statement Verification & Enrollment Gate**
   - Learner submits a transfer via `/enrollment/pay/[token]` with:
     - `paymentMethod` (`GCash`, `Maya`, `Bank Transfer`)
     - `referenceNumber` (GCash / InstaPay / bank reference #)
     - `amount` (integer PHP) and `paidAt` timestamp
     - Receipt image (uploaded to private Cloudflare R2)
   - Admin verifies the transfer inside `/admin/submissions/enrollment` by matching `referenceNumber + amount + timestamp` directly against the academy's **GCash / Maya / Bank app or statement** (**never from screenshot alone**).
   - **Backend Guard:** Transitioning `enrollment_requests.status` to `"ENROLLED"` is blocked on the server unless:
     $$\sum (\text{verified payments}) \ge \text{depositRequired}$$
   - If a learner's original batch has closed or a promo rate has expired before they pay, the admin can reassign them to the current active batch or updated plan before verifying/enrolling.

4. **Balance Payment Variants**
   - **Full Balance Later:** `[Deposit, Remaining Balance]` with a set due date.
   - **Installments (2–3 payments):** `[Deposit, Installment 2, Installment 3 (, Installment 4)]` with scheduled due dates.
   - Learners use the same `/enrollment/pay/[token]` link and reference tags (`AER-26-8F4K2-DP`, `AER-26-8F4K2-P2`, `AER-26-8F4K2-P3`) for subsequent payments.

---

## 2. Proposed D1 Schema Additions (`lib/db/schema.ts`)

### A. Updates to `enrollment_requests`
- `referenceCode`: `text("reference_code").notNull()` (unique index)
- `paymentToken`: `text("payment_token").notNull()` (unique index; store random token or SHA-256 hash)
- `depositRequired`: `integer("deposit_required").notNull()` (configurable input/setting snapshotted at submission or verification)
- `paymentStatus`: `text("payment_status", { enum: ["UNPAID", "PARTIAL", "DEPOSIT_MET", "PAID_IN_FULL", "OVERDUE"] }).notNull().default("UNPAID")`
- `paymentDeadline`: `integer("payment_deadline", { mode: "timestamp_ms" })` (optional window if admin sets a deadline)

### B. `enrollment_installments` (Expected Schedule)
- `id`: integer PK autoincrement
- `enrollmentRequestId`: integer FK -> `enrollment_requests.id` (`onDelete: "cascade"`)
- `sequence`: integer (`1` = Deposit, `2..4` = Balance / Installments)
- `label`: text (e.g., `"Minimum Deposit"`, `"Installment 1 of 2"`)
- `amountDue`: integer (PHP)
- `dueDate`: integer (`timestamp_ms`)
- `createdAt`: integer (`timestamp_ms`)

### C. `enrollment_payments` (Append-Only Transaction Ledger)
- `id`: integer PK autoincrement
- `enrollmentRequestId`: integer FK -> `enrollment_requests.id` (`onDelete: "cascade"`)
- `paymentMethod`: text (`"GCash" | "Maya" | "Bank Transfer"`)
- `referenceNumber`: text (normalized uppercase/trimmed)
- `amount`: integer (PHP)
- `paidAt`: integer (`timestamp_ms`)
- `receiptR2Key`: text (private Cloudflare R2 object key)
- `status`: text (`"SUBMITTED" | "VERIFIED" | "REJECTED" | "REVERSED"`)
- `rejectionReason`: text (nullable)
- `verifiedBy`: text (Clerk admin user ID, nullable)
- `verifiedAt`: integer (`timestamp_ms`, nullable)
- `createdAt`: integer (`timestamp_ms`)
- **Indexes:**
  - `UNIQUE (payment_method, reference_number)` to prevent duplicate/reused transaction reference numbers across students or installments.
  - Index on `enrollment_request_id` and `status`.

*(Rule: Never hard-delete `VERIFIED` rows; mark disputes/bounces as `REVERSED` so balances and audit trails stay intact.)*

---

## 3. Safeguards & Operational Controls

| Risk | Safeguard |
| :--- | :--- |
| **Fake / edited screenshots** | **Statement-first SOP:** Admin matches `referenceNumber + amount + timestamp` in the academy's bank/e-wallet app before clicking Verify. |
| **Reused reference numbers** | `UNIQUE (payment_method, reference_number)` constraint in D1 rejects duplicate submissions. |
| **Underpayment before enrollment** | Server-side guard blocks `ENROLLED` unless `SUM(verified amount) >= depositRequired`. Partial payments still record in `enrollment_payments` without unlocking enrollment. |
| **Typos & stripped bank notes** | Provide official app-generated **exact-amount QRs** per tier/deposit *(and optionally test unique centavos like `₱1,949.17` across GCash/Maya/BPI/BDO if InstaPay strips remarks)*. |
| **Late payments via saved QR** | Manual/P2P QRs cannot be blocked at the bank level once screenshotted. Hiding QRs on `/enrollment/pay/[token]` prevents new scans; any late transfer received is either **applied to the next active batch** or **refunded manually**. |
| **Installment defaults** | Tie installment due dates to course access checkpoints (e.g., Session 10 / Session 20) and send automated Plunk due-date reminders. |
| **Bot spam & receipt privacy** | Add Cloudflare Turnstile + rate limiting on `POST /api/enrollment`; store receipts in a **private Cloudflare R2 bucket** served only through a Clerk-admin-protected route; omit PII (mobile/address) from `/enrollment/pay/[token]`. |

---

## 4. Implementation Phases

1. **Phase 1 — Deposit Config & Schema Migration**
   - Add configurable deposit input/setting (or per-request admin deposit input) and generate Drizzle migration for `enrollment_requests` payment fields, `enrollment_installments`, and `enrollment_payments`.
2. **Phase 2 — Tokenized Payment Portal (`/enrollment/pay/[token]`)**
   - Generate `referenceCode` + `paymentToken` on `POST /api/enrollment` and email the link via Plunk.
   - Build `/enrollment/pay/[token]` UI + `POST /api/enrollment/pay` endpoint with private R2 receipt upload.
3. **Phase 3 — Admin Verification & Installment Management (`/admin/submissions/enrollment`)**
   - Build enrollment request detail drawer/page showing submitted receipts (proxied via admin-only R2 route), `Verify` / `Reject` / `Reverse` ledger actions, installment schedule editor, and the server-enforced `ENROLLED` status gate.
4. **Phase 4 — Reminders & Hardening**
   - Add Cloudflare Turnstile + rate limiting on public submission/upload endpoints and scheduled Plunk reminders for upcoming/overdue installments.
   - *(Future)* Replace manual QR verification with a **QR Ph P2M payment gateway** (PayMongo, Maya Business, or Xendit) for rail-level amount locking, QR expiry, and automatic webhook verification.
