# packages/db — Database Schema + Client

Drizzle ORM with Neon (serverless Postgres). This package is the single source of truth for the database schema. Every app that needs DB access imports from here — never instantiates its own client.

---

## Stack

- **ORM:** Drizzle ORM (`drizzle-orm`, `drizzle-kit`)
- **Driver:** `@neondatabase/serverless` (HTTP-based, works in serverless + Docker)
- **Migrations:** `drizzle-kit push` for development, `drizzle-kit migrate` for production
- **Neon branches:** always branch on Neon first, validate migrations, then apply to prod

---

## Directory layout

```text
src/
  index.ts          # exports: db client, all schema tables, all types
  schema/
    businesses.ts
    members.ts
    accounts.ts
    ledger.ts
    transfers.ts
    inventory.ts    # items + movements
    manufacturer.ts # suppliers, bom, production runs
    payroll.ts
    onboarding.ts   # data_imports, onboarding_jobs
    operations.ts   # pending_operations
    assistant.ts    # assistant_sessions, feedback
    leads.ts        # free tools lead capture
drizzle.config.ts
```

---

## Multi-tenancy rule

Every table (except `leads`, `assistant_sessions` on web surface) has a `business_id` column with a foreign key to `businesses.id`. No query is valid without scoping to `business_id`. This is enforced in the API middleware — the DB package does not enforce it.

---

## Schema — core tables

### businesses

```ts
export const businesses = pgTable('businesses', {
  id: uuid('id').primaryKey().defaultRandom(),
  clerkOrgId: text('clerk_org_id').unique(),
  name: text('name').notNull(),
  ownerName: text('owner_name').notNull(),
  whatsappNumber: text('whatsapp_number').notNull(),
  subscriptionStatus: text('subscription_status', {
    enum: ['grace', 'active', 'expired', 'cancelled'],
  }).notNull().default('grace'),
  subscriptionExpiresAt: timestamp('subscription_expires_at'),
  inventoryMode: text('inventory_mode', { enum: ['shop', 'manufacturer'] })
    .notNull().default('shop'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})
```

### business_members

```ts
export const businessMembers = pgTable('business_members', {
  id: uuid('id').primaryKey().defaultRandom(),
  businessId: uuid('business_id').notNull().references(() => businesses.id),
  clerkUserId: text('clerk_user_id').notNull(),
  role: text('role', { enum: ['owner', 'member'] }).notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (t) => [uniqueIndex().on(t.businessId, t.clerkUserId)])
```

### accounts

```ts
export const accounts = pgTable('accounts', {
  id: uuid('id').primaryKey().defaultRandom(),
  businessId: uuid('business_id').notNull().references(() => businesses.id),
  name: text('name').notNull(),
  type: text('type', { enum: ['bank', 'momo', 'cash'] }).notNull(),
  holderName: text('holder_name'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})
```

### ledger_entries

Immutable. No UPDATE or DELETE permitted. Corrections via reversal entries only.

```ts
export const ledgerEntries = pgTable('ledger_entries', {
  id: uuid('id').primaryKey().defaultRandom(),
  businessId: uuid('business_id').notNull().references(() => businesses.id),
  accountId: uuid('account_id').notNull().references(() => accounts.id),
  type: text('type', { enum: ['debit', 'credit'] }).notNull(),
  amount: numeric('amount', { precision: 18, scale: 2 }).notNull(),
  description: text('description').notNull(),
  sourceType: text('source_type', {
    enum: ['manual', 'voice', 'payroll', 'transfer', 'inventory', 'opening_balance'],
  }).notNull(),
  sourceId: uuid('source_id'),   // references the originating record
  createdAt: timestamp('created_at').notNull().defaultNow(),
})
```

### inventory_items

```ts
export const inventoryItems = pgTable('inventory_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  businessId: uuid('business_id').notNull().references(() => businesses.id),
  name: text('name').notNull(),
  sku: text('sku'),
  unit: text('unit').notNull(),
  stage: text('stage', { enum: ['raw_material', 'wip', 'finished_good'] })
    .notNull().default('raw_material'),
  unitCost: numeric('unit_cost', { precision: 18, scale: 2 }).notNull().default('0'),
  quantityOnHand: numeric('quantity_on_hand', { precision: 18, scale: 4 }).notNull().default('0'),
  lowStockThreshold: numeric('low_stock_threshold', { precision: 18, scale: 4 }),
  defaultSupplierId: uuid('default_supplier_id'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})
```

### inventory_movements

Immutable. The log of every stock change.

```ts
export const inventoryMovements = pgTable('inventory_movements', {
  id: uuid('id').primaryKey().defaultRandom(),
  businessId: uuid('business_id').notNull().references(() => businesses.id),
  itemId: uuid('item_id').notNull().references(() => inventoryItems.id),
  movementType: text('movement_type', {
    enum: ['purchase', 'consumption', 'stage_transition', 'adjustment'],
  }).notNull(),
  sourceType: text('source_type', {
    enum: ['manual', 'voice', 'production', 'opening_balance'],
  }).notNull(),
  quantity: numeric('quantity', { precision: 18, scale: 4 }).notNull(),
  unitCostAtTime: numeric('unit_cost_at_time', { precision: 18, scale: 2 }),
  valuationAmount: numeric('valuation_amount', { precision: 18, scale: 2 }),
  reason: text('reason'),       // required for adjustment type
  supplierId: uuid('supplier_id'),
  productionRunId: uuid('production_run_id'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})
```

### pending_operations

```ts
export const pendingOperations = pgTable('pending_operations', {
  id: uuid('id').primaryKey().defaultRandom(),
  businessId: uuid('business_id').notNull().references(() => businesses.id),
  status: text('status', { enum: ['pending', 'confirmed', 'rejected'] })
    .notNull().default('pending'),
  payload: jsonb('payload').notNull(),  // agent action plan
  confidence: numeric('confidence', { precision: 3, scale: 2 }),
  sessionId: uuid('session_id'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  resolvedAt: timestamp('resolved_at'),
})
```

### data_imports

```ts
export const dataImports = pgTable('data_imports', {
  id: uuid('id').primaryKey().defaultRandom(),
  businessId: uuid('business_id').notNull().references(() => businesses.id),
  module: text('module', {
    enum: ['inventory', 'accounts', 'payroll'],
  }).notNull(),
  sourceType: text('source_type', { enum: ['onboarding', 'manual'] }).notNull(),
  status: text('status', {
    enum: ['pending', 'processing', 'completed', 'failed'],
  }).notNull().default('pending'),
  fileKey: text('file_key'),           // Hetzner Object Storage key
  agentResponse: jsonb('agent_response'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})
```

### onboarding_jobs

```ts
export const onboardingJobs = pgTable('onboarding_jobs', {
  id: uuid('id').primaryKey().defaultRandom(),
  businessId: uuid('business_id').notNull().references(() => businesses.id),
  module: text('module', {
    enum: ['inventory', 'accounts', 'payroll'],
  }).notNull(),
  status: text('status', {
    enum: ['pending', 'processing', 'completed', 'skipped', 'failed'],
  }).notNull().default('pending'),
  dataImportId: uuid('data_import_id').references(() => dataImports.id),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (t) => [uniqueIndex().on(t.businessId, t.module)])
```

### assistant_sessions

```ts
export const assistantSessions = pgTable('assistant_sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  businessId: uuid('business_id').references(() => businesses.id), // null for web surface
  sessionCookie: text('session_cookie').notNull(),
  surface: text('surface', { enum: ['app', 'web'] }).notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const assistantMessages = pgTable('assistant_messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  sessionId: uuid('session_id').notNull().references(() => assistantSessions.id),
  role: text('role', { enum: ['user', 'assistant'] }).notNull(),
  content: text('content').notNull(),
  pendingOperationId: uuid('pending_operation_id').references(() => pendingOperations.id),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})
```

### feedback

```ts
export const feedback = pgTable('feedback', {
  id: uuid('id').primaryKey().defaultRandom(),
  businessId: uuid('business_id').references(() => businesses.id),
  sessionId: uuid('session_id').references(() => assistantSessions.id),
  surface: text('surface', { enum: ['app', 'web'] }).notNull(),
  rawMessage: text('raw_message').notNull(),
  categories: text('categories').array().notNull().default([]),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})
```

### leads (free tools)

```ts
export const leads = pgTable('leads', {
  id: uuid('id').primaryKey().defaultRandom(),
  whatsappNumber: text('whatsapp_number').notNull(),
  name: text('name'),
  email: text('email'),
  toolUsed: text('tool_used', {
    enum: ['invoice', 'receipt', 'payslip', 'cash_snapshot', 'production_calculator', 'inventory_sheet', 'checklist'],
  }).notNull(),
  payload: jsonb('payload'),           // tool-specific stored data
  convertedBusinessId: uuid('converted_business_id').references(() => businesses.id),
  convertedAt: timestamp('converted_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})
```

---

## Manufacturer-mode tables

Only needed if `businesses.inventory_mode = 'manufacturer'`. Schema lives in `src/schema/manufacturer.ts`.

```text
suppliers                    name, whatsapp_number, notes, business_id
bills_of_materials           product_item_id (finished_good), business_id
bom_line_items               bom_id, material_item_id, quantity_required
production_runs              business_id, product_item_id, quantity_produced, status, created_at
production_run_consumptions  production_run_id, item_id, quantity_consumed
```

---

## AVCO update pattern

On every purchase movement, recalculate and write `unit_cost` back to `inventory_items`:

```ts
const newUnitCost =
  (currentQty * currentUnitCost + newQty * purchasePrice) / (currentQty + newQty)
```

This happens inside the worker's `record_creation` job — not in the API route.

---

## Immutability rules

- `ledger_entries`: no UPDATE, no DELETE routes anywhere in the codebase
- `inventory_movements`: same
- `payroll_line_items`: same
- `production_runs` (once `status = confirmed`): immutable

Soft delete via `is_active = false` on non-financial records (items, accounts, employees).

---

## Exports from index.ts

```ts
export { db } from './client'
export * from './schema/businesses'
export * from './schema/members'
export * from './schema/accounts'
export * from './schema/ledger'
export * from './schema/inventory'
export * from './schema/manufacturer'
export * from './schema/payroll'
export * from './schema/onboarding'
export * from './schema/operations'
export * from './schema/assistant'
export * from './schema/leads'
// also export inferred types
export type { Business, BusinessMember, Account, InventoryItem, ... }
```

---

## Environment variables

```text
DATABASE_URL    # Neon connection string — injected by Infisical
```

---

## Migration workflow

```text
1. Create a Neon branch: neon branches create --name feat/my-migration
2. Point DATABASE_URL at the branch
3. pnpm drizzle-kit push       # applies schema changes to branch
4. Test against the branch
5. pnpm drizzle-kit migrate    # generate migration file
6. Merge branch → apply to prod Neon database
```

Never run `drizzle-kit push` directly on the production database.
