// Seeds sample products into a configured database (DATABASE_URL). Run once after db:push:
//   bun run db:seed   (safe to re-run; it skips if any product exists)
// Local dev with PGlite seeds itself automatically — you don't need this there.
import { db } from "./index";
import { products } from "./schema";
import { SAMPLE_PRODUCTS } from "./sample";

async function main() {
  const existing = await db.select({ id: products.id }).from(products).limit(1);
  if (existing.length > 0) {
    console.log("Products already exist — skipping seed.");
    process.exit(0);
  }
  await db.insert(products).values(SAMPLE_PRODUCTS);
  console.log(`Seeded ${SAMPLE_PRODUCTS.length} sample products.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
