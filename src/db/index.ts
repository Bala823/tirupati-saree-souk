// Server-only database client. Import only from server functions, server route
// handlers, or other server modules — never from client components.
//
// Production (DATABASE_URL set): connects to Postgres (e.g. Neon) via postgres-js.
// Local dev (DATABASE_URL empty): runs an in-process Postgres (PGlite) that needs no
// server or credentials, and auto-creates + seeds the tables on first use.
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";

import { LOCAL_DDL, MIGRATE_DDL } from "./ddl";
import * as schema from "./schema";
import { SAMPLE_PRODUCTS } from "./sample";

type DB = ReturnType<typeof drizzlePostgres<typeof schema>>;

async function initLocal(client: PGlite, d: ReturnType<typeof drizzlePglite<typeof schema>>) {
  await client.exec(LOCAL_DDL);
  await client.exec(MIGRATE_DDL);
  const existing = await d.select({ id: schema.products.id }).from(schema.products).limit(1);
  if (existing.length === 0) await d.insert(schema.products).values(SAMPLE_PRODUCTS);
}

function createDb(): DB {
  const url = process.env["DATABASE_URL"];
  if (url) {
    // Neon's pooled connection (pgBouncer transaction mode) does not support prepared statements.
    const client = postgres(url, { prepare: false });
    return drizzlePostgres(client, { schema });
  }
  // Local dev fallback: embedded Postgres, persisted to ./.pglite (gitignored).
  // PGLITE_DATA_DIR overrides the location (useful if the default dir is ever locked
  // or corrupted); it is throwaway, auto-seeded data either way.
  const client = new PGlite(process.env["PGLITE_DATA_DIR"] ?? ".pglite");
  const d = drizzlePglite(client, { schema });
  // Queue table creation + seed before any query (PGlite runs operations in submission order).
  void initLocal(client, d);
  return d as unknown as DB;
}

let _db: DB | undefined;

export const db = new Proxy({} as DB, {
  get(_target, prop, receiver) {
    if (!_db) _db = createDb();
    return Reflect.get(_db, prop, receiver);
  },
});
