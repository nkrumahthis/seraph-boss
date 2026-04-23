import { boolean, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const businesses = pgTable("businesses", {
  id: uuid("id").primaryKey().defaultRandom(),
  clerkOrgId: text("clerk_org_id").unique(),
  name: text("name").notNull(),
  ownerName: text("owner_name").notNull(),
  whatsappNumber: text("whatsapp_number").notNull(),
  subscriptionStatus: text("subscription_status", {
    enum: ["grace", "active", "expired", "cancelled"],
  })
    .notNull()
    .default("grace"),
  subscriptionExpiresAt: timestamp("subscription_expires_at", { withTimezone: true }),
  inventoryMode: text("inventory_mode", { enum: ["shop", "manufacturer"] })
    .notNull()
    .default("shop"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Business = typeof businesses.$inferSelect;
export type NewBusiness = typeof businesses.$inferInsert;
