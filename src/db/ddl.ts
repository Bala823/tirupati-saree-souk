// Single source of truth for the database schema as raw, idempotent SQL.
// Used two ways, so local dev and production always get the SAME schema:
//   - src/db/index.ts runs it on the local PGlite database on first use.
//   - src/db/migrate.ts runs it against the production (Neon) database at deploy time.
// Everything here is additive and safe to run repeatedly: it never drops a column or table,
// so existing products and photos are always preserved.

// Create every table if it does not already exist (mirrors src/db/schema.ts + auth-schema.ts).
export const LOCAL_DDL = `
CREATE TABLE IF NOT EXISTS "user" (
  "id" text PRIMARY KEY,
  "name" text NOT NULL,
  "email" text NOT NULL UNIQUE,
  "email_verified" boolean NOT NULL DEFAULT false,
  "image" text,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS "session" (
  "id" text PRIMARY KEY,
  "expires_at" timestamptz NOT NULL,
  "token" text NOT NULL UNIQUE,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now(),
  "ip_address" text,
  "user_agent" text,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS "account" (
  "id" text PRIMARY KEY,
  "account_id" text NOT NULL,
  "provider_id" text NOT NULL,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "access_token" text,
  "refresh_token" text,
  "id_token" text,
  "access_token_expires_at" timestamptz,
  "refresh_token_expires_at" timestamptz,
  "scope" text,
  "password" text,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS "verification" (
  "id" text PRIMARY KEY,
  "identifier" text NOT NULL,
  "value" text NOT NULL,
  "expires_at" timestamptz NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS "products" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "name" text NOT NULL,
  "category" text NOT NULL,
  "description" text NOT NULL DEFAULT '',
  "price" integer NOT NULL,
  "in_stock" boolean NOT NULL DEFAULT true,
  "featured" boolean NOT NULL DEFAULT false,
  "published" boolean NOT NULL DEFAULT true,
  "inquiry_count" integer NOT NULL DEFAULT 0,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS "categories" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "name" text NOT NULL UNIQUE,
  "position" integer NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS "product_images" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "product_id" uuid REFERENCES "products"("id") ON DELETE CASCADE,
  "position" integer NOT NULL DEFAULT 0,
  "data" bytea NOT NULL,
  "mime" text NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
`;

// Bring an older database up to the current shape without losing anything: add any missing
// columns, and (for very old databases that still used a single image_path per product) link
// each existing photo to its product. Safe on a brand-new database (the UPDATE is skipped).
export const MIGRATE_DDL = `
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "featured" boolean NOT NULL DEFAULT false;
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "published" boolean NOT NULL DEFAULT true;
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "inquiry_count" integer NOT NULL DEFAULT 0;
ALTER TABLE "product_images" ADD COLUMN IF NOT EXISTS "product_id" uuid;
ALTER TABLE "product_images" ADD COLUMN IF NOT EXISTS "position" integer NOT NULL DEFAULT 0;
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'products' AND column_name = 'image_path'
  ) THEN
    UPDATE "product_images" pi SET "product_id" = p."id"
      FROM "products" p
      WHERE p."image_path" = pi."id" AND pi."product_id" IS NULL;
  END IF;
END $$;
`;
