# Slot-Based Enrollment & Waitlist Plan

Branch: `feature/slot-enrollment` (branched from `dev` @ `338a3b6`)

## Goal

Enforce a **required per-schedule slot limit** (counted within the active batch). When a schedule is full, new enrollment requests are placed on a **waitlist** (no payment link sent yet). Admin configures a **payment deadline window** (duration in hours) for down payment / full payment; unpaid links that pass their deadline **expire**, free their slot, notify both the student and admin, and block the payment page/QR. Admin can manually **promote** waitlisted students (FIFO) or **re-issue** expired requests.

---

## Key Decisions

- **Slot capacity:** `maxSlots` is **required** (`integer NOT NULL`, `>= 1`) directly on `enrollment_schedules`, edited inside each schedule's settings dialog. Occupied slots are counted per `(batchId, scheduleId)` within the active batch.
- **Timezone-safe deadlines:** Store the admin rule as a **duration in hours** (`paymentWindowHours`, default `48`). Store `expiresAt` as **UTC epoch milliseconds** (`timestamp_ms`). Always check expiry on the **server** (`Date.now() >= expiresAt.getTime()`). Display dates with an explicit timezone (`Asia/Manila` / `PHT (UTC+8)`) plus a relative countdown / browser local time.
- **Waitlist promotion:** Manual promotion by admin (with FIFO order highlighted and an admin email notification when a slot frees up).
- **Expired requests:** Keep `slotStatus = "EXPIRED"` (do not auto-recycle), block `/enrollment/pay/[referenceId]` and its QR endpoint, send student + admin email notifications via `emailPort`, and give admin **"Re-issue Pay Link"** and **"Move to Waitlist"** actions.
- **Concurrency safety (D1 / SQLite):**
  - Determine `'HELD'` vs `'WAITLISTED'` **atomically inside the SQL `INSERT`** statement so two simultaneous submissions for the last slot cannot double-book it.
  - Claim expirations **atomically** (`UPDATE ... SET expired_at = :now WHERE id = :id AND expired_at IS NULL AND is_paid = 0 RETURNING id`) so duplicate emails are never sent.
- **Expiry processing:**
  - **Lazy check (always on):** enrollment submission, pay page load, QR endpoint, and admin views immediately treat overdue unpaid links as expired.
  - **Optional Phase 2 — single Cloudflare Cron Trigger:** one lightweight cron every 15–30 minutes (not per submission) to fire expiry emails promptly even during zero traffic.

---

## 1. Database Schema (`lib/db/schema.ts` + Drizzle migration)

- **`enrollment_schedules`**
  - Add `maxSlots`: `integer("max_slots").notNull().default(10)` (migration default for existing rows; required `>= 1` in validation & UI).
- **`enrollment_requests`**
  - Add `scheduleId`: `integer("schedule_id").references(() => enrollmentSchedules.id)` (nullable for legacy rows).
  - Add `slotStatus`: `text("slot_status", { enum: ["HELD", "WAITLISTED", "CONFIRMED", "EXPIRED", "RELEASED"] }).notNull().default("HELD")`.
  - Add `waitlistedAt`: `integer("waitlisted_at", { mode: "timestamp_ms" })` for FIFO ordering.
  - Add index on `(batchId, scheduleId, slotStatus)`.
- **`enrollment_payment_links`**
  - Add `expiresAt`: `integer("expires_at", { mode: "timestamp_ms" })`.
  - Add `expiredAt`: `integer("expired_at", { mode: "timestamp_ms" })` (atomic claim marker for expiry emails).
- **Payment window setting**
  - Add `enrollment_slot_settings` singleton table (`id = 1`, `paymentWindowHours` default `48`, `updatedAt`).

---

## 2. Domain Logic (`lib/enrollment/slots.ts`)

- Pure helpers:
  - `isPaymentLinkExpired(link, now)`
  - `computeExpiresAt(from, paymentWindowHours)`
  - `formatDeadlineWithTimezone(date, timeZone = "Asia/Manila")`
- Atomic D1 helpers:
  - `insertEnrollmentWithSlot(...)` — atomic `INSERT ... SELECT` assigning `'HELD'` only if occupied (`HELD` + `CONFIRMED`) `< maxSlots` **and** `waitlisted === 0`, else `'WAITLISTED'` (prevents queue-jumping).
  - `expireOverduePaymentLinks(db, emailPort)` — atomically claims overdue unpaid links, updates `enrollment_requests.slotStatus` to `'EXPIRED'`, and sends student + admin emails via `emailPort`.
  - `getScheduleSlotSummary(db, batchId)` — returns `{ scheduleId, maxSlots, held, confirmed, waitlisted, available }` per schedule.
- **Changing `maxSlots` on the fly:**
  - *Lowered below current occupied count:* never kick existing students (overbooking is handled at the client's discretion); show as over capacity and route new submissions to `'WAITLISTED'` until occupied drops below the new `maxSlots`.
  - *Raised while students are waitlisted:* newcomers still join the waitlist (since `waitlisted > 0`), and saving Enrollment Settings sends **one aggregated admin email** summarizing all schedules with newly opened slots and waitlisted students ready to promote (with direct links to the next-in-line students).

---

## 3. Emails (`app/email-templates/plunk.tsx` via `emailPort`)

All new templates reuse the exact visual design system and layout components from the existing payment email in `app/email-templates/plunk.tsx`, with clear, professional copy.

- **Waitlist Confirmation Email** (student): confirms the enrollment request was received, explains that the selected schedule is currently at capacity, states they are on the waitlist (no payment link sent yet), and lets them know they will be notified by email once a slot opens. Includes a contact-admin note for any questions.
- **Payment Link Expired Email** (student): notifies them that the payment window for their slot has ended and the slot has been released, and invites them to **contact the admin if they would like to request reissuing a slot** (subject to availability).
- **Slot Freed Alert Email** (admin): sent **only when a slot frees up and `waitlist > 0`**. Includes the student who expired/released the slot, batch & schedule, current counts (`X / Y filled · N waitlisted`), next-in-line (FIFO) student name & email, and two direct links:
  - `/admin/enrollments/<nextWaitlistedUuid>` (straight to **Promote & Send Pay Link**)
  - `/admin/enrollments/<expiredUuid>` (to inspect or re-issue)
- Update **Enrollment Acknowledgment / Payment Email** to show the payment deadline (`PHT (UTC+8)` + hours window).

---

## 4. API Routes (`app/api/`)

- **`POST /api/enrollment`**
  - Run lazy expiry check for overdue links.
  - Validate selected schedule & insert atomically with `'HELD'` vs `'WAITLISTED'`.
  - `'HELD'` → create initial payment link with `expiresAt` and send pay link email.
  - `'WAITLISTED'` → skip payment link creation/email; send waitlist confirmation email and return `{ success: true, uuid, slotStatus: "WAITLISTED" }`.
- **`GET /enrollment/pay/[referenceId]` & `GET /api/enrollment/pay/[referenceId]/qr`**
  - Check `expiresAt <= now` or `slotStatus === "EXPIRED"`.
  - Trigger lazy expiry claim if overdue; block QR (`410` / `404`) and show a clear expired message on the pay page.
- **Payment verification routes** (`payment-status`, `payment-stages`)
  - When DP (installment) or full payment is marked paid, transition `slotStatus` from `'HELD'` → `'CONFIRMED'` so paid enrollments never expire.
- **Admin routes**
  - `PUT /api/admin/settings/enrollment` — require `maxSlots >= 1` per schedule and persist `paymentWindowHours`.
  - `POST /api/admin/enrollments/[id]/promote` — promote `WAITLISTED` → `HELD` (atomic slot check + optional admin override), create payment link with fresh `expiresAt`, send pay link email.
  - `POST /api/admin/enrollments/[id]/reissue` — re-issue an `EXPIRED` request (atomic slot check + optional override), create/reset payment link with fresh `expiresAt`, send pay link email.
  - `POST /api/admin/enrollments/[id]/release` — manually release a held slot.
  - `POST /api/admin/enrollments/process-expired` — manual admin trigger for overdue expirations.

---

## 5. Admin & Public UI

- **Admin → Enrollment Settings**
  - `app/components/client/forms/enrollment-settings/EnrollmentSettingsEditorDialog.tsx`: required **Max slots** (`>= 1`) input on each schedule.
  - `app/components/client/forms/enrollment-settings/EnrollmentSettingsLists.tsx`: show configured slot limit per schedule.
  - `app/components/client/forms/enrollment-settings/EnrollmentSettingsForm.tsx`: add global **Payment deadline (hours)** input.
- **Admin → Enrollments list & detail**
  - Slot summary per schedule (e.g. `8 / 10 filled · 3 waitlisted`).
  - Waitlist badge + **"Promote & Send Pay Link"** button (FIFO highlighted).
  - Expired badge + **"Re-issue Pay Link"** & **"Move to Waitlist"** buttons.
  - **"Process Expired"** button in the header.
- **Public Enrollment Form**
  - Keep the schedule dropdown clean (do not show slot counts or a "Full" label before submitting).
  - Confirmation screen reflects `HELD` (check email for payment link) vs `WAITLISTED` (added to waitlist; we'll email you if a slot opens).
- **Public Pay Page** (`/enrollment/pay/[referenceId]`)
  - Live countdown + deadline in `PHT (UTC+8)` (and browser local time), or a clear expired notice once past deadline.

---

## 6. Verification Checklist

- Migration applies cleanly on local D1 (`enrollment_schedules.max_slots NOT NULL`).
- Schedule editor rejects missing / `< 1` `maxSlots`.
- Simultaneous enrollment submissions for the last slot produce exactly one `'HELD'` and one `'WAITLISTED'`.
- Expired pay links cannot load the QR image and trigger student + admin notifications exactly once.
- Verifying DP or full payment transitions `'HELD'` → `'CONFIRMED'`.
- `npx tsc --noEmit` and `npm run lint` pass with 0 errors.
