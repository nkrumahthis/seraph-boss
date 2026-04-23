# apps/api — Backend API

Node.js + Express 5 + TypeScript. Deployed on Hetzner CX23 via Docker Compose. This is the only service that writes to Postgres (except via worker jobs). Port 4000 in dev, proxied by Nginx in production.

---

## Stack

- **Runtime:** Node.js + Express 5, TypeScript, tsx for dev
- **ORM:** Drizzle — use `packages/db` for all schema and query access
- **Auth:** `packages/integrations/clerk` — session token verification
- **Validation:** Zod on every request body, every query param
- **Queue:** `packages/redis` — BullMQ producer only (enqueues jobs, never processes them)
- **Error shape:** all errors return `{ error: string, code: string }` — no exceptions

No vendor SDK is imported directly. Use the integration packages.

---

## Middleware chain (every authenticated request)

```ts
// Order matters
app.use(express.json())
app.use(clerkAuth)        // verifies session token, attaches req.auth = { userId }
app.use(businessContext)  // queries business_members → attaches req.business = { businessId, role }
```

`clerkAuth` rejects with 401 if token is missing or invalid.

`businessContext` rejects with 403 if the userId has no membership in any business. It sets `req.business.businessId` and `req.business.role` (`owner` | `member`). All downstream handlers read from `req.business` — they never re-query `business_members`.

Public routes (no auth middleware): `GET /health`, `POST /api/webhooks/clerk`, `POST /api/webhooks/paystack`.

---

## Route structure

```text
src/
  index.ts                    # app setup, middleware, route mounting
  middleware/
    clerk-auth.ts
    business-context.ts
    require-owner.ts          # 403 if role !== 'owner'
  routes/
    accounts.ts               # /api/accounts/*
    ledger.ts                 # /api/ledger/*
    transfers.ts              # /api/transfers/*
    inventory.ts              # /api/inventory/*
    payroll.ts                # /api/payroll/*
    exports.ts                # /api/exports/*
    operations.ts             # /api/operations/* (confirm / reject pending_operations)
    onboarding.ts             # /api/onboarding/*
    imports.ts                # /api/imports/*
    assistant.ts              # /api/assistant/*
    webhooks/
      clerk.ts                # POST /api/webhooks/clerk
      paystack.ts             # POST /api/webhooks/paystack
  lib/
    errors.ts                 # AppError class, errorHandler middleware
    validate.ts               # validateBody(schema), validateQuery(schema) helpers
```

---

## Route conventions

Every route handler follows this pattern:

```ts
router.post('/', requireOwner, async (req, res, next) => {
  try {
    const body = validateBody(CreateAccountSchema, req)
    const result = await db.insert(accounts).values({
      ...body,
      businessId: req.business.businessId,
    }).returning()
    res.status(201).json(result[0])
  } catch (err) {
    next(err)
  }
})
```

Rules:

- Always scope queries with `businessId: req.business.businessId` — never trust a businessId from the request body
- Always validate with Zod before touching the DB
- Never return raw Drizzle errors to the client — catch and rethrow as `AppError`
- Financial records (ledger_entries, inventory_movements): no DELETE routes. Corrections via reversal entries only.

---

## Key routes

### Inventory

```text
GET    /api/inventory/items              list items (scoped to business)
POST   /api/inventory/items              create item [owner only]
GET    /api/inventory/items/:id          item detail + recent movements
PATCH  /api/inventory/items/:id          update threshold, supplier, name [owner only]
POST   /api/inventory/movements          record movement (purchase/adjustment/stage_transition)
GET    /api/inventory/movements          movement log (filterable: item_id, type, date range)
GET    /api/inventory/production         list production runs
POST   /api/inventory/production         initiate production run [owner only]
GET    /api/inventory/what-can-i-make    capacity view — reads BOM + current stock
```

### Assistant

```text
POST   /api/assistant/message            text input → agent interpretation → response or pending_operation
POST   /api/assistant/voice              audio upload → Whisper transcription → same as /message
```

`/api/assistant/message` handler:

1. Insert user message into `assistant_sessions`
2. Load session history (last N messages) from `assistant_sessions`
3. Enqueue `interpretation` job with `{ transcript, businessId, pageContext, sessionId }`
4. Return `{ sessionId, messageId, status: 'processing' }` immediately (non-blocking)
5. Client polls or uses SSE for the response (TBD — see open question below)

The agent response is written to `assistant_sessions` by the worker when the job completes. The client fetches new messages by polling `GET /api/assistant/sessions/:sessionId/messages?after={lastMessageId}`.

### Onboarding

```text
GET    /api/onboarding/status            ?module=inventory → { status, dataImportId? }
POST   /api/onboarding/upload            file upload → enqueue import_interpretation job → { dataImportId }
POST   /api/onboarding/skip              mark onboarding_job as skipped
GET    /api/imports/:id                  poll import status → { status, agentResponse? }
POST   /api/imports/upload               manual import (post-onboarding) — goes through pending_operations
```

### Operations

```text
POST   /api/operations/:id/confirm       execute pending_operation → enqueue record_creation job
POST   /api/operations/:id/reject        mark rejected, no write
GET    /api/operations/:id              fetch pending_operation detail
```

### Webhooks

`POST /api/webhooks/clerk` — Svix signature verified. On `user.created` or `organizationMembership.created`: create or update `businesses` and `business_members` rows.

`POST /api/webhooks/paystack` — Paystack signature verified. On `transfer.success` / `transfer.failed`: update `payroll_line_items`, create `ledger_entries`, notify via notification queue.

---

## ACID and queue rules

The API is a **producer only**. It enqueues jobs — it never processes them.

All writes to core tables (ledger_entries, inventory_movements, payroll_line_items) happen in single Postgres transactions inside worker jobs. The one exception: simple single-table writes that don't touch financial records (e.g. updating a threshold on an inventory_item) can be done directly in the route handler.

Deterministic job IDs: derive from source record IDs to prevent duplicate processing.

```ts
// Example
await queue.add('transcription', payload, { jobId: `transcription_${voiceNoteId}` })
```

---

## Subscription gating

The `businessContext` middleware also reads `subscription_status` from `businesses`. If `status = expired` and the route is not read-only, reject with 402.

Read-only routes are allowed in expired state: all GET routes, `/api/exports/*`.

Write routes return `{ error: 'Subscription expired', code: 'SUBSCRIPTION_EXPIRED' }` with status 402.

---

## Error handling

```ts
// src/lib/errors.ts
class AppError extends Error {
  constructor(public message: string, public code: string, public status: number) {
    super(message)
  }
}

// Global error handler (last middleware in index.ts)
app.use((err, req, res, next) => {
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: err.message, code: err.code })
  }
  console.error(err)
  res.status(500).json({ error: 'Internal server error', code: 'INTERNAL_ERROR' })
})
```

---

## Environment variables (from Infisical)

```text
DATABASE_URL
REDIS_URL
CLERK_SECRET_KEY
CLERK_WEBHOOK_SECRET
OPENAI_API_KEY
PAYSTACK_SECRET_KEY
PAYSTACK_WEBHOOK_SECRET
RESEND_API_KEY
HETZNER_STORAGE_ACCESS_KEY
HETZNER_STORAGE_SECRET_KEY
HETZNER_STORAGE_BUCKET
PORT                        # defaults to 4000
```

---

## Packages to add

These are not yet in package.json — add them when building:

```text
packages/db                 # Drizzle + shared Postgres client
packages/redis              # BullMQ + Redis client
packages/integrations/clerk # Clerk SDK wrapper
zod
@clerk/express              # or clerk/backend SDK
```
