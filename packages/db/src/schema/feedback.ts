import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const feedback = pgTable("feedback", {
  id: uuid("id").primaryKey().defaultRandom(),
  businessId: uuid("business_id"),
  sessionId: uuid("session_id"),
  surface: text("surface", { enum: ["app", "web"] }).notNull(),
  rawMessage: text("raw_message").notNull(),
  categories: text("categories").array().notNull().default([]),
  contactEmail: text("contact_email"),
  contactWhatsapp: text("contact_whatsapp"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Feedback = typeof feedback.$inferSelect;
export type NewFeedback = typeof feedback.$inferInsert;
