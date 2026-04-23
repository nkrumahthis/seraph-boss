CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS "waitlist" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "whatsapp_number" text NOT NULL,
  "first_name" text,
  "business_name" text,
  "email" text,
  "source" text,
  "created_at" timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS "waitlist_whatsapp_unique"
  ON "waitlist" ("whatsapp_number");

CREATE TABLE IF NOT EXISTS "feedback" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "business_id" uuid,
  "session_id" uuid,
  "surface" text NOT NULL,
  "raw_message" text NOT NULL,
  "categories" text[] NOT NULL DEFAULT ARRAY[]::text[],
  "contact_email" text,
  "contact_whatsapp" text,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "feedback_surface_check" CHECK ("surface" IN ('app', 'web'))
);

CREATE INDEX IF NOT EXISTS "feedback_created_at_idx"
  ON "feedback" ("created_at" DESC);
