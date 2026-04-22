# apps/worker — Async Job Processor

Node.js + BullMQ. Deployed on Hetzner CX23 via Docker Compose alongside the API. Processes jobs enqueued by `apps/api`. Never reasons — only executes reliably.

---

## Responsibility

The worker is dumb and reliable. It executes deterministic tasks: transcription, record creation, payroll disbursement, export generation, notifications. It retries on failure. It never makes judgment calls — that is the agent's job.

The worker is the **only** service that writes to core tables (ledger_entries, inventory_movements, payroll_line_items, production_runs). All such writes happen in a single Postgres transaction per job.

---

## Stack

- **Runtime:** Node.js + TypeScript, tsx for dev
- **Queue:** BullMQ (`packages/redis`)
- **DB:** Drizzle via `packages/db`
- **Transcription:** OpenAI Whisper via `packages/integrations/openai`
- **Payments:** Paystack via `packages/integrations/paystack`
- **Email:** Resend via `packages/integrations/resend`
- **Storage:** Hetzner Object Storage via S3-compatible SDK (`packages/integrations/storage`)

No vendor SDK is imported directly. Use the integration packages.

---

## Directory layout

```text
src/
  index.ts              # starts all workers
  workers/
    transcription.ts    # audio → Whisper → transcript → enqueue interpretation
    record-creation.ts  # confirmed pending_operation → single Postgres transaction
    payroll.ts          # payroll_run → Paystack bulk transfer → ledger entries
    export.ts           # generate QuickBooks CSV → upload to storage → notify
    notification.ts     # WhatsApp (via Resend or future provider) + in-app
    import.ts           # re-enqueues agent interpretation for file imports
  lib/
    db-writes.ts        # all multi-step transaction helpers used by record-creation
```

---

## Queue definitions (from packages/redis)

| Queue | Processed by | Enqueued by |
|---|---|---|
| `transcription` | worker | api (assistant voice route) |
| `interpretation` | agent | worker (after transcription) |
| `record_creation` | worker | agent (after pending_operation confirmed) |
| `payroll` | worker | api (payroll confirm route) |
| `export` | worker | api (export trigger route) |
| `notification` | worker | worker (after payroll, low stock, etc.) |
| `import_interpretation` | agent | api (onboarding upload route) |

---

## Idempotency rules

Every job handler checks for existing output before writing:

```ts
// Example: transcription worker
const existing = await db.query.assistantMessages.findFirst({
  where: eq(assistantMessages.jobId, job.id),
})
if (existing) return  // already processed
```

Use `INSERT ... ON CONFLICT DO NOTHING` for all core table writes where idempotency is required.

BullMQ job IDs are deterministic — derived from source record IDs:

```text
transcription_{voiceNoteId}
record_creation_{pendingOperationId}
payroll_{payrollRunId}
import_{dataImportId}
```

---

## record_creation worker — the critical path

This is the most important worker. It runs after a user confirms a `pending_operation`. It receives the full action plan from `payload` and executes it in a single Postgres transaction.

```ts
// Pseudocode for an inventory purchase operation
await db.transaction(async (tx) => {
  // 1. Create inventory_movement
  const [movement] = await tx.insert(inventoryMovements).values({...}).returning()

  // 2. Recalculate AVCO and update inventory_items.unit_cost
  const newUnitCost = calcAVCO(currentQty, currentCost, newQty, purchasePrice)
  await tx.update(inventoryItems).set({ unitCost: newUnitCost, quantityOnHand: newQty })
    .where(eq(inventoryItems.id, itemId))

  // 3. Create ledger_entries (debit + credit)
  await tx.insert(ledgerEntries).values([debit, credit])

  // 4. Update pending_operation status
  await tx.update(pendingOperations).set({ status: 'confirmed', resolvedAt: new Date() })
    .where(eq(pendingOperations.id, operationId))
})
```

If any step throws, the entire transaction rolls back. The pending_operation remains in `pending` state and the job retries.

---

## Production run transaction

The production run is the most complex write. All steps are atomic:

1. Create `production_run` record (`status = confirmed`)
2. For each material in the BOM: create `production_run_consumptions` row
3. For each material consumed: create `inventory_movements` (type = `consumption`)
4. Update `quantity_on_hand` on each consumed material item
5. Create `inventory_movement` for the finished good (type = `stage_transition`)
6. Update `quantity_on_hand` on the finished good item
7. Create `ledger_entries` for each valuation event
8. Update AVCO on all affected items

If stock is insufficient for any material: throw before the transaction starts (checked pre-transaction). The worker does not confirm production runs that were already blocked by the API.

---

## Payroll worker

1. Receives `payroll_run_id`
2. Fetches all `payroll_line_items` for the run (status = `pending`)
3. Calls `packages/integrations/paystack` bulk transfer
4. On Paystack success webhook (separate flow): update `payroll_line_item.status = paid`, create `ledger_entry`
5. Enqueue notification job when run completes

The worker does not wait for Paystack webhooks — it fires the bulk transfer and the webhook handler updates records asynchronously.

---

## Notification worker

Handles all outbound notifications. In v1:

- **WhatsApp:** via Resend (or direct WhatsApp Business API — TBD)
- **Low stock alerts:** max one alert per item per 24 hours (check `last_alerted_at` before sending)
- **Export ready:** send download link via WhatsApp + email if provided
- **Payroll complete:** notify owner

---

## Error handling

BullMQ retries: up to 3 attempts with exponential backoff. After max retries, job moves to the failed queue. Failed jobs are logged and a notification is sent to the owner if the failure affects a user-initiated action (payroll, export).

On `record_creation` failure: the `pending_operation` is not marked `confirmed`. The API returns an error to the client on the next poll. The user can retry the confirmation.

---

## Environment variables

```text
DATABASE_URL
REDIS_URL
OPENAI_API_KEY
PAYSTACK_SECRET_KEY
RESEND_API_KEY
HETZNER_STORAGE_ACCESS_KEY
HETZNER_STORAGE_SECRET_KEY
HETZNER_STORAGE_BUCKET
```
