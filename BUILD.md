# Build Sequence

This file tells you what to build and in what order. Read CLAUDE.md first for architecture context.

---

## Phase 0 — Shared infrastructure (do this before anything else)

These packages are imported by everything. Scaffold them first.

1. `packages/db` — Drizzle schema + shared Postgres client. Start with the core tables: `businesses`, `business_members`, `accounts`, `ledger_entries`, `inventory_items`, `inventory_movements`. Add the rest as needed per phase. See `packages/db/CLAUDE.md`.

2. `packages/redis` — BullMQ client + queue name constants. Minimal: export a `createQueue(name)` helper and the queue name enum.

3. `packages/integrations/openai` — OpenAI wrapper. Needed by both `apps/agent` and `apps/web` free tools.

4. `packages/integrations/storage` — Hetzner Object Storage wrapper. Needed by API + worker + agent.

5. `packages/integrations/clerk` — Clerk auth wrapper. Needed by `apps/api`.

---

## Phase 1 — Inventory module (build this first — it is the first customer's blocking pain)

### 1a. API routes for inventory

In `apps/api`:

- `GET/POST /api/inventory/items`
- `GET/PATCH /api/inventory/items/:id`
- `POST /api/inventory/movements`
- `GET /api/inventory/movements`
- `GET /api/inventory/what-can-i-make`
- `POST /api/inventory/production` (manufacturer mode)

### 1b. Worker — record_creation job

In `apps/worker`:

- Handle `record_creation` queue jobs for inventory operations (purchase, adjustment, stage transition, production run)
- All writes atomic in a single Postgres transaction
- AVCO recalculation on purchase

### 1c. Inventory UI

In `apps/app`:

- Item list page (`/inventory`)
- Item detail page (`/inventory/[id]`)
- Record movement form
- Movement log
- Production run flow (`/inventory/production/new`) — manufacturer mode only
- What can I make? view — manufacturer mode only
- Onboarding intercept screen

---

## Phase 2 — Agent assistant

### 2a. packages/ui — AgentAssistant component

Build the widget UI: collapsed state, expanded state, message thread, voice button, ConfirmationCard.

### 2b. apps/agent — interpretation worker

- Context assembly
- OpenAI tool call loop
- pending_operations write
- Feedback classification

### 2c. API routes for assistant

- `POST /api/assistant/message`
- `POST /api/assistant/voice`
- `GET /api/assistant/sessions/:id/messages`

### 2d. Wire up in apps/app and apps/web layouts

---

## Phase 3 — Free tools (web lead magnets)

Priority order within this phase:

1. **Production capacity calculator** — primary inventory lead magnet, most complex flow
2. Invoice generator
3. Payslip generator
4. Receipt generator
5. Cash flow snapshot
6. Inventory count sheet
7. Business registration checklist

For each tool: build the UI page, the generate API route, the PDF component, and contact capture.

---

## Phase 4 — Onboarding

- Module intercept screen in `apps/app`
- `POST /api/onboarding/upload` + `POST /api/onboarding/skip`
- `GET /api/imports/:id` polling endpoint
- Import interpretation worker in `apps/agent`
- Wire `packages/integrations/storage` for file upload

---

## Phase 5 — Accounts + Cash Ledger module

- Account CRUD
- Transfer recording
- Dashboard: total balance, per-account breakdown, recent movements

---

## Phase 6 — Payroll module

- Employee list CRUD
- Payroll run initiation + confirmation screen
- `packages/integrations/paystack` wrapper
- Payroll worker (Paystack bulk transfer)
- Paystack webhook handler
- Payroll history

---

## Phase 7 — Exports

- QuickBooks CSV generation
- Export worker
- On-demand trigger + download
- Monthly automated export (cron job in worker)

---

## Phase 8 — Subscriptions + billing

- Subscription status gating in API middleware
- Grace period, expiry, read-only mode
- Renewal flow (manual collection in v1)
- Clerk org metadata sync

---

## What is explicitly out of scope for v1

- Barcode scanning
- RBAC custom roles (v2)
- Twi language support for voice
- Paystack for cash ledger transfers (manual recording only in v1)
- React Native mobile app
- Inbound payment processing (subscriptions collected manually)
