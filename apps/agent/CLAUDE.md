# apps/agent — AI Reasoning Service

Node.js + BullMQ + OpenAI. Deployed on Hetzner CX23 via Docker Compose. Processes interpretation jobs. The only service that calls the OpenAI API. Never writes to core tables directly.

---

## Responsibility

The agent reasons. It reads context, decides what actions to take, and produces `pending_operations` records. It never executes writes to core tables — it hands action plans to the worker via the `record_creation` queue (after user confirmation).

---

## Stack

- **Runtime:** Node.js + TypeScript, tsx for dev
- **Queue:** BullMQ via `packages/redis`
- **AI:** OpenAI gpt-4o via `packages/integrations/openai`
- **DB (reads + pending_operations write):** Drizzle via `packages/db`

---

## Directory layout

```text
src/
  index.ts              # starts the agent worker
  workers/
    interpretation.ts   # main: transcript + context → pending_operation
    import.ts           # file upload → extract structured data → write records (no confirmation gate for onboarding)
  lib/
    context.ts          # assembleContext(businessId) → business context payload
    tools.ts            # OpenAI tool definitions (CRU only)
    confidence.ts       # confidence scoring helpers
```

---

## Context assembly

Before every model call, `assembleContext(businessId)` fetches:

- Business name, `inventory_mode`, active modules
- All active accounts with current balance (sum of ledger_entries per account)
- Active inventory items with `quantity_on_hand` and `unit_cost`
- Last 30 days of ledger entries — **summarised** (total debits/credits per account per week), not raw rows
- Payroll members with payment method
- The transcript or file content being interpreted

Financial context is **intentionally limited**. Do not pass full transaction history to the model — only the 30-day summary. This is a deliberate design choice to control token usage and avoid exposing detailed financial history.

---

## Model call

Provider: `packages/integrations/openai` (never import `openai` directly).

Model: `gpt-4o` (configurable via environment variable `OPENAI_MODEL`, defaults to `gpt-4o`).

System prompt includes:

- Business context payload
- Current date
- Available tools and their purpose
- Confidence scoring instructions
- Safety rules (no deletes, no billing changes, scoped to one business)

The model is called with tool use enabled. The agent runs tool calls in a loop until the model stops calling tools or until a max iteration limit is reached.

---

## Tools (CRU — no deletes)

All tools are defined in `src/lib/tools.ts` as OpenAI tool schemas. The agent calls them; the agent loop in `interpretation.ts` executes them against the DB.

| Tool | Reads | Writes |
|---|---|---|
| `account_tool` | accounts | create/update accounts |
| `ledger_tool` | ledger_entries | create ledger_entry pairs |
| `transfer_tool` | accounts, ledger_entries | create transfer + ledger entries |
| `inventory_item_tool` | inventory_items | create/update items |
| `inventory_movement_tool` | inventory_items, movements | create movement (purchase/adjustment/stage_transition) |
| `payroll_tool` | payroll_runs, line_items | **read only** — agent cannot initiate payroll |

Tool calls are logged to a `agent_tool_calls` table (append-only) for auditability.

---

## Output — pending_operation

After the agent completes its reasoning, it writes one `pending_operations` record:

```ts
await db.insert(pendingOperations).values({
  businessId,
  status: 'pending',
  payload: {
    summary: 'Record purchase of 3 boxes of electrodes for GHS 45',
    actions: [...],          // structured list of writes to execute
    clarification_question:  // optional — if the agent needs more info before user can confirm
  },
  confidence: 0.92,
  sessionId,
})
```

The `payload.actions` array is what the `record_creation` worker reads on confirmation. It must be a deterministic, executable plan — not natural language.

---

## Confidence scoring

Every output includes a `confidence` score (0–1):

- `>= 0.75`: normal confirmation UI
- `< 0.75`: confirmation UI shows a warning flag
- If `clarification_question` is present: the app prompts the user before showing the confirmation card — the user's answer is fed back into the agent as a follow-up message

---

## Import interpretation worker

Handles `import_interpretation` queue jobs (file uploads from onboarding and manual imports).

**Onboarding imports bypass `pending_operations`** — the intercept screen is the confirmation moment. The agent writes directly to core tables via the worker's `record_creation` job on success.

**Manual imports** (triggered later from within a module) produce a `pending_operation` and go through the standard confirmation gate.

The worker:

1. Downloads the file from Hetzner Object Storage using the `file_key` from `data_imports`
2. Sends the file content to the model with extraction instructions
3. Model returns structured data (e.g. list of inventory items with quantities and unit costs)
4. For onboarding: enqueue `record_creation` job directly, set `data_imports.status = completed`
5. For manual: create `pending_operation`, set `data_imports.status = completed`
6. On failure: set `data_imports.status = failed`, write human-readable recovery instructions to `data_imports.agent_response`
7. Update `onboarding_jobs.status` to mirror `data_imports.status` (same transaction)

---

## Feedback classification

When `surface = 'app'` and the message is classified as feedback, write to the `feedback` table regardless of any other action. A message can be both feedback and an action request — handle both.

Feedback categories: `confusion`, `bug_report`, `feature_request`, `complaint`, `praise`.

Always acknowledge feedback in the assistant thread. Do not ask the user to fill in a form.

---

## Safety rules (non-negotiable)

- Agent cannot initiate Paystack transfers — `payroll_tool` is read-only
- Agent cannot delete or void ledger_entries
- Agent cannot modify `businesses.subscription_status` or any billing fields
- `businessId` is always taken from the queue job context — never from model output
- Agent output is always routed through `pending_operations` before any write (except onboarding imports)
- Max tool call iterations per request: 10 (prevent runaway loops)

---

## Environment variables

```text
DATABASE_URL
REDIS_URL
OPENAI_API_KEY
OPENAI_MODEL          # defaults to gpt-4o
HETZNER_STORAGE_ACCESS_KEY
HETZNER_STORAGE_SECRET_KEY
HETZNER_STORAGE_BUCKET
```
