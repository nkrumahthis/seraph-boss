CREATE TABLE IF NOT EXISTS "businesses" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "clerk_org_id" text UNIQUE,
  "name" text NOT NULL,
  "owner_name" text NOT NULL,
  "whatsapp_number" text NOT NULL,
  "subscription_status" text NOT NULL DEFAULT 'grace',
  "subscription_expires_at" timestamptz,
  "inventory_mode" text NOT NULL DEFAULT 'shop',
  "is_active" boolean NOT NULL DEFAULT true,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "businesses_subscription_status_check"
    CHECK ("subscription_status" IN ('grace', 'active', 'expired', 'cancelled')),
  CONSTRAINT "businesses_inventory_mode_check"
    CHECK ("inventory_mode" IN ('shop', 'manufacturer'))
);

CREATE TABLE IF NOT EXISTS "business_members" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "business_id" uuid NOT NULL REFERENCES "businesses"("id"),
  "clerk_user_id" text NOT NULL,
  "role" text NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "business_members_role_check" CHECK ("role" IN ('owner', 'member'))
);

CREATE UNIQUE INDEX IF NOT EXISTS "business_members_business_user_unique"
  ON "business_members" ("business_id", "clerk_user_id");

CREATE TABLE IF NOT EXISTS "accounts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "business_id" uuid NOT NULL REFERENCES "businesses"("id"),
  "name" text NOT NULL,
  "type" text NOT NULL,
  "holder_name" text,
  "is_active" boolean NOT NULL DEFAULT true,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "accounts_type_check" CHECK ("type" IN ('bank', 'momo', 'cash'))
);

CREATE INDEX IF NOT EXISTS "accounts_business_idx" ON "accounts" ("business_id");

CREATE TABLE IF NOT EXISTS "ledger_entries" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "business_id" uuid NOT NULL REFERENCES "businesses"("id"),
  "account_id" uuid NOT NULL REFERENCES "accounts"("id"),
  "type" text NOT NULL,
  "amount" numeric(18, 2) NOT NULL,
  "description" text NOT NULL,
  "source_type" text NOT NULL,
  "source_id" uuid,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "ledger_entries_type_check" CHECK ("type" IN ('debit', 'credit')),
  CONSTRAINT "ledger_entries_source_type_check"
    CHECK ("source_type" IN ('manual', 'voice', 'payroll', 'transfer', 'inventory', 'opening_balance'))
);

CREATE INDEX IF NOT EXISTS "ledger_entries_business_created_idx"
  ON "ledger_entries" ("business_id", "created_at" DESC);
CREATE INDEX IF NOT EXISTS "ledger_entries_account_idx"
  ON "ledger_entries" ("account_id");

CREATE TABLE IF NOT EXISTS "inventory_items" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "business_id" uuid NOT NULL REFERENCES "businesses"("id"),
  "name" text NOT NULL,
  "sku" text,
  "unit" text NOT NULL,
  "stage" text NOT NULL DEFAULT 'raw_material',
  "unit_cost" numeric(18, 2) NOT NULL DEFAULT 0,
  "quantity_on_hand" numeric(18, 4) NOT NULL DEFAULT 0,
  "low_stock_threshold" numeric(18, 4),
  "default_supplier_id" uuid,
  "is_active" boolean NOT NULL DEFAULT true,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "inventory_items_stage_check"
    CHECK ("stage" IN ('raw_material', 'wip', 'finished_good'))
);

CREATE INDEX IF NOT EXISTS "inventory_items_business_idx"
  ON "inventory_items" ("business_id");

CREATE TABLE IF NOT EXISTS "inventory_movements" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "business_id" uuid NOT NULL REFERENCES "businesses"("id"),
  "item_id" uuid NOT NULL REFERENCES "inventory_items"("id"),
  "movement_type" text NOT NULL,
  "source_type" text NOT NULL,
  "quantity" numeric(18, 4) NOT NULL,
  "unit_cost_at_time" numeric(18, 2),
  "valuation_amount" numeric(18, 2),
  "reason" text,
  "supplier_id" uuid,
  "production_run_id" uuid,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "inventory_movements_movement_type_check"
    CHECK ("movement_type" IN ('purchase', 'consumption', 'stage_transition', 'adjustment')),
  CONSTRAINT "inventory_movements_source_type_check"
    CHECK ("source_type" IN ('manual', 'voice', 'production', 'opening_balance'))
);

CREATE INDEX IF NOT EXISTS "inventory_movements_item_created_idx"
  ON "inventory_movements" ("item_id", "created_at" DESC);
CREATE INDEX IF NOT EXISTS "inventory_movements_business_created_idx"
  ON "inventory_movements" ("business_id", "created_at" DESC);
