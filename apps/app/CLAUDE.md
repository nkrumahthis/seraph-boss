@AGENTS.md

# apps/app — Customer Dashboard

Next.js 16.2.4 app, deployed to Vercel. The authenticated product — everything behind Clerk sign-in.

---

## Stack

- **Framework:** Next.js 16 App Router, React 19, TypeScript
- **Auth:** `@clerk/nextjs` — session verification via middleware
- **Styling:** Tailwind CSS v4 + shadcn/ui (same config as apps/web)
- **Icons:** lucide-react
- **Font:** Geist Sans + Geist Mono
- **API calls:** fetch to `apps/api` (never call Postgres directly from this app)
- **No vendor SDKs** imported here — Clerk is the only exception because it must wrap the Next.js middleware

---

## Directory layout

```text
app/
  layout.tsx                 # root layout — ClerkProvider + AgentAssistant (surface="app")
  middleware.ts              # Clerk auth middleware — protects all routes under /dashboard
  (auth)/
    sign-in/page.tsx
    sign-up/page.tsx
  (dashboard)/
    layout.tsx               # sidebar nav + top bar
    page.tsx                 # → redirect to /inventory
    inventory/
      layout.tsx
      page.tsx               # item list (grouped by stage, search, low-stock badge)
      [id]/page.tsx          # item detail — AVCO cost, movement log, edit threshold
      new/page.tsx           # create item form
      movements/page.tsx     # full movement log (filterable)
      production/
        page.tsx             # production runs list
        new/page.tsx         # new production run — BOM breakdown + confirm
      what-can-i-make/
        page.tsx             # max producible units per product, bottleneck callout
    accounts/
      layout.tsx
      page.tsx               # total balance + per-account breakdown + recent movements
      [id]/page.tsx          # account detail + movement log
      new/page.tsx
      transfer/page.tsx      # transfer between accounts
    payroll/
      layout.tsx
      page.tsx               # employee list + initiate payroll run
      history/page.tsx       # past payroll runs with Paystack refs
    exports/
      page.tsx               # trigger on-demand export + download past exports
    settings/
      page.tsx               # business settings (inventory_mode toggle, notification prefs)
      team/page.tsx          # invite members
components/
  inventory/
  accounts/
  payroll/
  shared/
    ConfirmationCard.tsx     # used in agent assistant thread for pending_operation confirmation
    PendingOperationBanner.tsx
lib/
  api.ts                    # typed fetch wrapper — all API calls go through here
  auth.ts                   # getBusinessContext() — reads Clerk session for client components
```

---

## Auth pattern

Clerk middleware protects all routes under `/(dashboard)`. Every page that fetches data does so by calling `apps/api` with the Clerk session token in the `Authorization` header. The API is the authority on business context and permissions — never replicate business logic in this app.

```ts
// lib/api.ts pattern
async function apiFetch(path: string, options?: RequestInit) {
  const token = await getToken()   // from Clerk
  return fetch(`${process.env.NEXT_PUBLIC_API_URL}${path}`, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, ...options?.headers },
  })
}
```

Never call the database directly from this app.

---

## Mobile-first UI rules

- Large tap targets — minimum 44px touch height on interactive elements
- No horizontal scroll tables — use cards or stacked layouts on mobile
- Forms completable in under 30 seconds for common actions (receive stock, record transfer)
- Bottom-sheet or slide-over for secondary actions on mobile (not nested nav)
- Test all screens at 375px width before considering done

---

## Module entry + onboarding intercept

When a user navigates to a module for the first time, the module layout checks `onboarding_jobs.status` for that module via `GET /api/onboarding/status?module=inventory`. If `status = pending`, render the **module intercept screen** instead of the module UI.

Module intercept screen:
1. "Upload existing data" — file input → `POST /api/onboarding/upload` → enter polling state
2. "Start fresh" → `POST /api/onboarding/skip` → load module with empty data

During polling: call `GET /api/imports/{dataImportId}` every 3 seconds. Show progress indicator. On `status = completed` → reload module. On `status = failed` → display `agent_response` as human-readable instructions (not a generic error).

---

## Agent assistant (app surface)

`AgentAssistant` from `packages/ui` is mounted in the root dashboard layout with `surface="app"`. It renders as a fixed bottom-right floating widget.

Every page passes `page_context` to the widget:

```ts
{ surface: 'app', module: 'inventory', page: 'item_detail', entity_id: item.id }
```

The widget sends text or transcribed voice to `POST /api/assistant/message`. The API returns either:
- a plain text reply (for questions/feedback)
- a `pending_operation` object → widget renders a `ConfirmationCard` in the thread

The user confirms or rejects inline in the thread. On confirm: `POST /api/operations/{id}/confirm`. On reject: `POST /api/operations/{id}/reject`.

---

## Pending operations

Pending operations appear in the assistant thread as `ConfirmationCard` components. Each card shows:
- What the agent proposes to do (human-readable summary from `payload.summary`)
- Confidence warning if `confidence < 0.75`
- Clarification prompt if `payload.clarification_question` is present (shown before the confirm button)
- Confirm / Reject buttons

---

## Inventory module screens

| Screen | Notes |
|--------|-------|
| Item list | Group by stage (raw/WIP/finished). Low-stock badge. Search by name or SKU. |
| Item detail | Name, SKU, unit, AVCO unit cost (read-only), quantity, low stock threshold, default supplier, movement log. Edit threshold inline. |
| Record movement | Single form: type (purchase/adjustment/stage transition), quantity, optional supplier, optional notes. Completable in <30 seconds. |
| Production run | Pick product → see BOM breakdown + stock sufficiency check → confirm. Block if insufficient stock (show shortage detail). |
| What can I make? | List products with max producible units. Tappable row expands to show limiting material and shortfall. |
| Movement log | Immutable. Filterable by item, date range, movement type. |

**Manufacturer mode** (`inventory_mode = 'manufacturer'` on the business): show stage tracking, BOM, production runs, what-can-I-make. Hidden in shop mode. Read `inventory_mode` from the business context fetched at layout level — do not re-fetch per page.

---

## Adjustment movements

`movement_type = adjustment` requires a reason. Dropdown options:

- Damaged
- Lost or Stolen
- Stock-take correction
- Other

Always creates a ledger entry to "Inventory Loss" expense account. Restricted to `role = owner`.

---

## Environment variables

```
NEXT_PUBLIC_API_URL          # URL of apps/api (e.g. https://api.boss.seraph.com)
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
CLERK_SECRET_KEY
```

---

## Do not build yet

- Barcode scanning — deferred
- RBAC custom roles — deferred to v2
- React Native mobile — separate app, later
