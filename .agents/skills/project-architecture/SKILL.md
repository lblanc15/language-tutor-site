---
name: project-architecture
description: Project architecture and feature workflow conventions for language-tutor-site (Next.js App Router, Cloudflare D1/R2, Drizzle, Clerk, Ports & Adapters). Use when adding features, API routes, database changes, emails, or external service integrations in this repository.
---

# Language Tutor Site — Architecture & Feature Workflow

This project is a **pragmatic modular monolith** on Next.js App Router + Cloudflare Workers (D1, R2, OpenNext) with a **Hexagonal (Ports & Adapters)** boundary around external providers.

## 1. Layer Boundaries

- **Delivery (`app/api/`, `app/**/page.tsx`)**
  - Validate request bodies with Zod (`parseJsonBody` / `requireAdminJson` from `@/lib/api/admin`).
  - Protect admin routes with `requireAdmin()` / `requireAdminJson()`.
  - Protect public form `POST` routes with `requireTurnstileVerification` (`@/lib/turnstile`).
  - Keep routes focused on HTTP concerns (parse → authorize → call domain/ports → map status codes). Put non-trivial business logic in `lib/<feature>/`.
- **Domain helpers (`lib/<feature>/`)**
  - Group pure rules, Zod schemas, and feature-specific helpers under `lib/contact/`, `lib/enrollment/`, `lib/enrollment-request/`, `lib/settings/`, etc.
- **Ports & Adapters (`lib/ports/`, `lib/adapters/`)**
  - **Never** import external providers (Plunk, R2, etc.) directly in `app/api/` or domain modules.
  - Define strict TypeScript contracts in `lib/ports/*.ts`.
  - Implement concrete providers in `lib/adapters/*.ts` (`implements <Port>`).
  - Wire active adapters only in the composition root: `lib/ports/index.ts`.
  - Keep API keys, secrets, and provider-specific payload/error wording inside the adapter — never leak provider names into route error messages.
- **Persistence (`lib/db/`)**
  - Use Drizzle ORM over Cloudflare D1 directly (`getDb()`). Do **not** wrap every table in empty repository interfaces unless a real database swap is planned.
  - Use `drizzle-kit generate` for schema changes (`drizzle/migrations/`).

## 2. File & Code Segregation

Keep files small and separated by responsibility rather than mixing everything in one file:

- **Types & Interfaces:** Put shared feature types in `types.ts` (e.g. `app/components/client/forms/enrollment-settings/types.ts`, `lib/settings/enrollment-types.ts`). Keep port interfaces in `lib/ports/*.ts` and concrete implementations in `lib/adapters/*.ts`.
- **Constants & Config Maps:** Group reusable constants, option lists, and action/status lookup maps outside large render functions (or in a sibling `constants.ts` / `helpers.ts` when shared across files).
- **Pure Helpers:** Put formatting, validation, and calculation logic in `helpers.ts` or `lib/<feature>/*.ts` rather than inline in route handlers or JSX.
- **UI Components:** Split complex forms/pages into focused components (`*Dialog.tsx`, `*Section.tsx`, `*Card.tsx`, `*Button.tsx`, `*Lists.tsx`) with Server Components handling data fetching and Client Components (`"use client"`) handling interactivity.
- **React State:** Avoid bloating components with many related `useState` calls (e.g. filters + sort + pagination, or multi-step form/dialog state). Prefer `useReducer` with typed state/actions in `types.ts` and the reducer in `helpers.ts` when multiple state fields transition together.

## 3. Concurrency & Race-Condition Rules

- **Multi-step D1 writes:** Use `db.batch(...)` instead of separate sequential queries when changes must succeed together.
- **Race-sensitive checks (slots, claims, deduplication):** Never do a JS `SELECT COUNT` followed by an `INSERT`. Perform the check atomically in SQL (`INSERT ... SELECT` with `CASE WHEN ...`) or claim the row with `UPDATE ... WHERE <guard> RETURNING id` before triggering side effects (such as sending emails).
- **Admin UI mutations:** When multiple controls on the same admin page mutate related state, wrap the section in `AdminBusyProvider` and use `useAdminBusy(key)` so overlapping requests cannot collide.

## 4. Timezones & Deadlines

- Store timestamps in D1 as UTC epoch milliseconds: `integer("...", { mode: "timestamp_ms" })`.
- Store admin-configured windows as durations (e.g. `paymentWindowHours`), not local clock dates.
- Always compare deadlines on the **server** against `Date.now()`.
- Display deadlines in emails and UI with an explicit timezone (`Asia/Manila` / `PHT (UTC+8)`).

## 5. UI Clarity, Copy & Emails

- **Visual clarity, balance & hierarchy:**
  - Keep sibling inputs, selects, and buttons on the same height, border radius, font weight (`font-normal` inside inputs), and vertical baseline — do not mix incompatible preset classes in the same row.
  - Give primary content (e.g. schedule lists, student details) stronger visual weight than secondary configuration bars.
  - Keep header action buttons in a clean single row on desktop (`lg:flex-nowrap shrink-0`) and only show actions valid for the record's current state (e.g. hide payment/confirm buttons for `WAITLISTED` / `EXPIRED` requests).
  - Avoid repeating long UUIDs or redundant metadata in subtitles when already shown in breadcrumbs or cards.
  - Never use native `window.alert` or `window.confirm` — use `AdminDialog` for confirmations and `sonner` (`toast`) for status feedback.
- **Copy & labels:**
  - Keep all UI labels, descriptions, toasts, error messages, and email copy clear, concise, and professional.
  - **Never expose** internal paths/endpoints (e.g. `/enrollment`, `/api/...`), provider names (Plunk, R2, D1), or HTTP status codes in user- or admin-facing copy.
- **Emails:**
  - Send all outbound emails through `emailPort` (`@/lib/ports`).
  - Reuse the visual layout and styles from existing templates in `app/email-templates/plunk.tsx`.

## 6. Feature Workflow

1. Branch from updated `dev` (`feature/<name>` or `bugfix/<name>`).
2. For multi-file features, document decisions and scope in `plans/<feature>.md` before coding.
3. Implement schema + migration → domain helpers → ports/adapters (if new external service) → API routes → UI.
4. Verify with:
   - `npx tsc --noEmit`
   - `npm run lint`
5. Commit using Conventional Commits (`type(scope): summary`) with **Why** and **How** in the body, without AI attribution.
