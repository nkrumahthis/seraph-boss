import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}

const here = dirname(fileURLToPath(import.meta.url));
const migrationsDir = join(here, "..", "migrations");

const files = readdirSync(migrationsDir)
  .filter((f) => f.endsWith(".sql"))
  .sort();

if (files.length === 0) {
  console.log("[migrate] no .sql files found in", migrationsDir);
  process.exit(0);
}

const sql = postgres(url, { max: 1 });

try {
  await sql`
    CREATE TABLE IF NOT EXISTS "_migrations" (
      "name" text PRIMARY KEY,
      "applied_at" timestamptz NOT NULL DEFAULT now()
    )
  `;

  for (const file of files) {
    const [{ exists } = { exists: false }] = await sql<{ exists: boolean }[]>`
      SELECT EXISTS (
        SELECT 1 FROM "_migrations" WHERE "name" = ${file}
      ) AS exists
    `;
    if (exists) {
      console.log(`[migrate] skip ${file} (already applied)`);
      continue;
    }

    const contents = readFileSync(join(migrationsDir, file), "utf8");
    console.log(`[migrate] apply ${file}`);
    await sql.begin(async (tx) => {
      await tx.unsafe(contents);
      await tx`INSERT INTO "_migrations" ("name") VALUES (${file})`;
    });
  }

  console.log("[migrate] done");
} finally {
  await sql.end({ timeout: 5 });
}
