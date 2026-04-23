import {
  boolean,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { businesses } from "./businesses.js";

export const inventoryItems = pgTable("inventory_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  businessId: uuid("business_id")
    .notNull()
    .references(() => businesses.id),
  name: text("name").notNull(),
  sku: text("sku"),
  unit: text("unit").notNull(),
  stage: text("stage", { enum: ["raw_material", "wip", "finished_good"] })
    .notNull()
    .default("raw_material"),
  unitCost: numeric("unit_cost", { precision: 18, scale: 2 }).notNull().default("0"),
  quantityOnHand: numeric("quantity_on_hand", { precision: 18, scale: 4 })
    .notNull()
    .default("0"),
  lowStockThreshold: numeric("low_stock_threshold", { precision: 18, scale: 4 }),
  defaultSupplierId: uuid("default_supplier_id"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const inventoryMovements = pgTable("inventory_movements", {
  id: uuid("id").primaryKey().defaultRandom(),
  businessId: uuid("business_id")
    .notNull()
    .references(() => businesses.id),
  itemId: uuid("item_id")
    .notNull()
    .references(() => inventoryItems.id),
  movementType: text("movement_type", {
    enum: ["purchase", "consumption", "stage_transition", "adjustment"],
  }).notNull(),
  sourceType: text("source_type", {
    enum: ["manual", "voice", "production", "opening_balance"],
  }).notNull(),
  quantity: numeric("quantity", { precision: 18, scale: 4 }).notNull(),
  unitCostAtTime: numeric("unit_cost_at_time", { precision: 18, scale: 2 }),
  valuationAmount: numeric("valuation_amount", { precision: 18, scale: 2 }),
  reason: text("reason"),
  supplierId: uuid("supplier_id"),
  productionRunId: uuid("production_run_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type InventoryItem = typeof inventoryItems.$inferSelect;
export type NewInventoryItem = typeof inventoryItems.$inferInsert;
export type InventoryMovement = typeof inventoryMovements.$inferSelect;
export type NewInventoryMovement = typeof inventoryMovements.$inferInsert;
