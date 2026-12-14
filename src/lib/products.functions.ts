import { createServerFn } from "@tanstack/react-start";
import { getRequestHeaders } from "@tanstack/react-start/server";
import { queryOptions } from "@tanstack/react-query";
import { asc, desc, eq, sql } from "drizzle-orm";

import type { Product } from "./catalog";
import { CATEGORIES } from "./catalog";
import { db } from "@/db";
import { products, productImages, categories } from "@/db/schema";

// Memoizes the one-time seeding of default categories (see getCategories). This holds no
// server-only value, so it is safe to keep at module scope in a file the client also imports.
let categoriesReady: Promise<void> | undefined;

export const getProducts = createServerFn({ method: "GET" }).handler(async (): Promise<Product[]> => {
  // Public catalog: only PUBLISHED products (drafts stay hidden until the owner is ready).
  // Image bytes are never selected here — only ids. Photos are attached per product, in order.
  const rows = await db
    .select({
      id: products.id,
      name: products.name,
      category: products.category,
      description: products.description,
      price: products.price,
      in_stock: products.in_stock,
      featured: products.featured,
      published: products.published,
      inquiry_count: products.inquiry_count,
      created_at: products.created_at,
    })
    .from(products)
    .where(eq(products.published, true))
    .orderBy(desc(products.created_at));

  const imgs = await db
    .select({ id: productImages.id, product_id: productImages.product_id, position: productImages.position })
    .from(productImages)
    .orderBy(asc(productImages.position), asc(productImages.createdAt));

  const byProduct = new Map<string, string[]>();
  for (const img of imgs) {
    if (!img.product_id) continue;
    const list = byProduct.get(img.product_id) ?? [];
    list.push(img.id);
    byProduct.set(img.product_id, list);
  }

  return rows.map((r) => ({ ...r, images: byProduct.get(r.id) ?? [] }));
});

/** Public, best-effort: record one WhatsApp inquiry click for a product (popularity counter). */
export const recordInquiry = createServerFn({ method: "POST" })
  .validator((input: { id: string }) => input)
  .handler(async ({ data }): Promise<void> => {
    await db
      .update(products)
      .set({ inquiry_count: sql`${products.inquiry_count} + 1` })
      .where(eq(products.id, data.id));
  });

/** The site's public origin (e.g. https://yourstore.vercel.app), from the request headers.
 * Used to build absolute links/preview-image URLs for shareable product pages. */
export const getSiteOrigin = createServerFn({ method: "GET" }).handler(async (): Promise<string> => {
  const h = new Headers(getRequestHeaders() as HeadersInit);
  const proto = h.get("x-forwarded-proto") ?? "http";
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  return `${proto}://${host}`;
});

/** The store's category names, in display order. Public (used for storefront + admin tabs). */
export const getCategories = createServerFn({ method: "GET" }).handler(async (): Promise<string[]> => {
  // Insert the default categories once, only if none exist yet (brand-new store). Idempotent and
  // race-safe (ON CONFLICT DO NOTHING); never overwrites categories the admin has since changed.
  // Kept inside the handler so this file's only `db` use is server-side and the client bundle
  // never pulls in the Postgres driver.
  if (!categoriesReady) {
    categoriesReady = (async () => {
      const existing = await db.select({ id: categories.id }).from(categories).limit(1);
      if (existing.length > 0) return;
      await db
        .insert(categories)
        .values(CATEGORIES.map((name, i) => ({ name, position: i })))
        .onConflictDoNothing();
    })().catch((err) => {
      categoriesReady = undefined; // allow a later retry if the first attempt failed
      throw err;
    });
  }
  await categoriesReady;
  const rows = await db
    .select({ name: categories.name, position: categories.position })
    .from(categories)
    .orderBy(asc(categories.position), asc(categories.name));
  return rows.map((r) => r.name);
});

export const productsQueryOptions = queryOptions({
  queryKey: ["products"],
  queryFn: () => getProducts(),
});

export const categoriesQueryOptions = queryOptions({
  queryKey: ["categories"],
  queryFn: () => getCategories(),
});
