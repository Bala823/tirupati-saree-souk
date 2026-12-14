// Deploy-time database migration (runs during the Vercel build, before the app goes live).
//
// It brings the production Postgres (Neon) database to the current schema by running the exact
// same idempotent, ADDITIVE SQL used locally — it only creates missing tables and adds missing
// columns, and never drops anything, so existing products and photos are always preserved.
//
// If DATABASE_URL is not set (e.g. a local build), it simply does nothing and succeeds, because
// local development uses the embedded PGlite database which sets itself up automatically.
import postgres from "postgres";

import { LOCAL_DDL, MIGRATE_DDL } from "./ddl";

async function main() {
  const url = process.env["DATABASE_URL"];
  if (!url) {
    console.log("[db:migrate] No DATABASE_URL set — skipping (local dev uses the built-in database).");
    return;
  }

  // Neon's pooled connection does not support prepared statements.
  const sql = postgres(url, { prepare: false, max: 1 });
  try {
    // .simple() is required because each DDL string contains multiple statements.
    await sql.unsafe(LOCAL_DDL).simple();
    await sql.unsafe(MIGRATE_DDL).simple();
    console.log("[db:migrate] Database schema is up to date (additive only — nothing was dropped).");
  } finally {
    await sql.end({ timeout: 5 });
  }
}

main().catch((err) => {
  console.error("[db:migrate] Migration failed:", err);
  process.exit(1);
});
