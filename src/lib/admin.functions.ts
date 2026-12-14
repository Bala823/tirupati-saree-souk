// Server-only admin API: the ONLY write path for products. Every mutation verifies
// a Better Auth session whose email is in the ADMIN_EMAILS allowlist, then runs the
// Drizzle write. This replaces Supabase RLS as the write gate.
import { createServerFn } from "@tanstack/react-start";
import { getRequestHeaders } from "@tanstack/react-start/server";
import { and, asc, desc, eq, inArray } from "drizzle-orm";

import { db } from "@/db";
import { products, productImages, categories } from "@/db/schema";
import { auth, isAdminEmail } from "@/lib/auth.server";
import { CATEGORIES, isValidCategoryName, type Product } from "@/lib/catalog";

async function requireAdmin(): Promise<{ id: string; email: string }> {
  const result = await auth.api.getSession({ headers: getRequestHeaders() });
  const u = result?.user;
  if (!u) throw new Error("Please sign in again.");
  if (!isAdminEmail(u.email)) throw new Error("This account cannot manage products.");
  return { id: u.id, email: u.email };
}

type UploadedBlob = { size: number; type: string; arrayBuffer: () => Promise<ArrayBuffer> };

/** A multipart file part arrives as a Blob/File; a text field arrives as a string. */
function isUploadedBlob(value: unknown): value is UploadedBlob {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { arrayBuffer?: unknown }).arrayBuffer === "function" &&
    typeof (value as { size?: unknown }).size === "number"
  );
}

function parsePrice(value: unknown): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0) throw new Error("Please enter the price in whole rupees.");
  return n;
}

export const getAdminStatus = createServerFn({ method: "GET" }).handler(async (): Promise<boolean> => {
  try {
    await requireAdmin();
    return true;
  } catch {
    return false;
  }
});

/**
 * Admin-only catalog read: EVERY product, including drafts (published = false), with their
 * photo ids in order. The public `getProducts` hides drafts; this is the admin's full view.
 */
export const getAllProducts = createServerFn({ method: "GET" }).handler(async (): Promise<Product[]> => {
  await requireAdmin();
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

/**
 * Create (no id) or update (id present) a product. Photos: every "image" part in the form is
 * appended as a new photo (a product can have many — different views); any id listed in
 * "remove_image_ids" is deleted. Existing photos are kept unless removed.
 */
export const saveProduct = createServerFn({ method: "POST" })
  .validator((fd: FormData) => fd)
  .handler(async ({ data }): Promise<void> => {
    await requireAdmin();

    const id = (data.get("id") as string | null) || null;
    const name = String(data.get("name") ?? "").trim();
    const category = String(data.get("category") ?? "");
    const description = String(data.get("description") ?? "").trim();
    const price = parsePrice(data.get("price"));
    const in_stock = data.get("in_stock") === "true";
    const featured = data.get("featured") === "true";
    // Default to published when the field is absent (older callers), draft only when told.
    const publishedRaw = data.get("published");
    const published = publishedRaw === null ? true : publishedRaw === "true";

    if (!name) throw new Error("Please enter a product name.");
    // Category must be one the admin has defined (or a built-in default as a safety fallback).
    const knownCategory =
      (await db.select({ id: categories.id }).from(categories).where(eq(categories.name, category))).length > 0 ||
      (CATEGORIES as readonly string[]).includes(category);
    if (!knownCategory) throw new Error("Please choose a valid category.");

    // Duck-type uploads instead of `instanceof File`: in the Nitro runtime the File that parses
    // the multipart body can be a different class from this module's File global, so `instanceof`
    // gives a false negative and the photo is silently dropped. Any Blob-like with bytes counts.
    const newPhotos: UploadedBlob[] = [];
    for (const part of data.getAll("image")) {
      if (!isUploadedBlob(part) || part.size === 0) continue;
      if (part.size > 5 * 1024 * 1024) throw new Error("Each photo must be under 5 MB.");
      newPhotos.push(part);
    }
    const removeIds = String(data.get("remove_image_ids") ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    // Desired display order of the EXISTING photos (first = cover). From drag/choose-cover edits.
    const imageOrder = String(data.get("image_order") ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s && !removeIds.includes(s));

    let productId = id;
    if (id) {
      await db
        .update(products)
        .set({ name, category, price, description, in_stock, featured, published })
        .where(eq(products.id, id));
      if (removeIds.length > 0) {
        await db
          .delete(productImages)
          .where(and(eq(productImages.product_id, id), inArray(productImages.id, removeIds)));
      }
      // Re-number the kept photos to the order the admin set (0 = cover). New uploads append after.
      for (let i = 0; i < imageOrder.length; i++) {
        await db
          .update(productImages)
          .set({ position: i })
          .where(and(eq(productImages.product_id, id), eq(productImages.id, imageOrder[i] as string)));
      }
    } else {
      const inserted = await db
        .insert(products)
        .values({ name, category, price, description, in_stock, featured, published })
        .returning({ id: products.id });
      productId = inserted[0]?.id ?? null;
    }

    if (productId && newPhotos.length > 0) {
      const current = await db
        .select({ position: productImages.position })
        .from(productImages)
        .where(eq(productImages.product_id, productId));
      let position = current.reduce((max, r) => Math.max(max, r.position), -1) + 1;
      for (const photo of newPhotos) {
        const bytes = new Uint8Array(await photo.arrayBuffer());
        await db.insert(productImages).values({
          product_id: productId,
          position: position++,
          data: bytes,
          mime: photo.type || "image/jpeg",
        });
      }
    }
  });

/** Quick inline price / stock / publish edits. */
export const updateProductFields = createServerFn({ method: "POST" })
  .validator((input: { id: string; price?: number; in_stock?: boolean; published?: boolean }) => input)
  .handler(async ({ data }): Promise<void> => {
    await requireAdmin();
    const patch: { price?: number; in_stock?: boolean; published?: boolean } = {};
    if (data.price !== undefined) patch.price = parsePrice(data.price);
    if (data.in_stock !== undefined) patch.in_stock = data.in_stock;
    if (data.published !== undefined) patch.published = data.published;
    if (Object.keys(patch).length === 0) throw new Error("Nothing to update.");
    await db.update(products).set(patch).where(eq(products.id, data.id));
  });

/**
 * Duplicate a product ("add similar") to quickly list a variant. The copy is created as a DRAFT
 * (hidden from the store) and not featured, so the owner can tweak it before publishing. Photos
 * are copied too, in the same order.
 */
export const duplicateProduct = createServerFn({ method: "POST" })
  .validator((input: { id: string }) => input)
  .handler(async ({ data }): Promise<void> => {
    await requireAdmin();
    const original = (
      await db.select().from(products).where(eq(products.id, data.id)).limit(1)
    )[0];
    if (!original) throw new Error("That product no longer exists.");

    const inserted = await db
      .insert(products)
      .values({
        name: `${original.name} (copy)`,
        category: original.category,
        description: original.description,
        price: original.price,
        in_stock: original.in_stock,
        featured: false,
        published: false,
      })
      .returning({ id: products.id });
    const newId = inserted[0]?.id;
    if (!newId) return;

    const photos = await db
      .select({ data: productImages.data, mime: productImages.mime, position: productImages.position })
      .from(productImages)
      .where(eq(productImages.product_id, data.id))
      .orderBy(asc(productImages.position));
    for (const photo of photos) {
      await db
        .insert(productImages)
        .values({ product_id: newId, position: photo.position, data: photo.data, mime: photo.mime });
    }
  });

export const deleteProduct = createServerFn({ method: "POST" })
  .validator((input: { id: string }) => input)
  .handler(async ({ data }): Promise<void> => {
    await requireAdmin();
    // Remove the product's photos first, then the product (explicit, so it works even on an
    // older local database where the cascade constraint was added later).
    await db.delete(productImages).where(eq(productImages.product_id, data.id));
    await db.delete(products).where(eq(products.id, data.id));
  });

/** Apply one action to several products at once (select-and-act in the admin list). */
export type BulkAction = "in_stock" | "out_of_stock" | "publish" | "unpublish" | "delete";
export const bulkAction = createServerFn({ method: "POST" })
  .validator((input: { ids: string[]; action: BulkAction }) => input)
  .handler(async ({ data }): Promise<void> => {
    await requireAdmin();
    const ids = [...new Set(data.ids.filter(Boolean))];
    if (ids.length === 0) return;
    if (data.action === "delete") {
      await db.delete(productImages).where(inArray(productImages.product_id, ids));
      await db.delete(products).where(inArray(products.id, ids));
      return;
    }
    const patch =
      data.action === "in_stock"
        ? { in_stock: true }
        : data.action === "out_of_stock"
          ? { in_stock: false }
          : data.action === "publish"
            ? { published: true }
            : { published: false };
    await db.update(products).set(patch).where(inArray(products.id, ids));
  });

// --- Category management -----------------------------------------------------------------

export const addCategory = createServerFn({ method: "POST" })
  .validator((input: { name: string }) => input)
  .handler(async ({ data }): Promise<void> => {
    await requireAdmin();
    const name = data.name.trim();
    if (!isValidCategoryName(name)) throw new Error("Please enter a category name (up to 40 characters).");
    const exists = (await db.select({ id: categories.id }).from(categories).where(eq(categories.name, name))).length > 0;
    if (exists) throw new Error("That category already exists.");
    const rows = await db.select({ position: categories.position }).from(categories);
    const nextPos = rows.reduce((m, r) => Math.max(m, r.position), -1) + 1;
    await db.insert(categories).values({ name, position: nextPos });
  });

/** Rename a category and move every product in it to the new name (kept in sync). */
export const renameCategory = createServerFn({ method: "POST" })
  .validator((input: { oldName: string; newName: string }) => input)
  .handler(async ({ data }): Promise<void> => {
    await requireAdmin();
    const oldName = data.oldName.trim();
    const newName = data.newName.trim();
    if (!isValidCategoryName(newName)) throw new Error("Please enter a category name (up to 40 characters).");
    if (oldName === newName) return;
    const target = await db.select({ id: categories.id }).from(categories).where(eq(categories.name, oldName));
    if (target.length === 0) throw new Error("That category no longer exists.");
    const dup = (await db.select({ id: categories.id }).from(categories).where(eq(categories.name, newName))).length > 0;
    if (dup) throw new Error("Another category already has that name.");
    await db.update(categories).set({ name: newName }).where(eq(categories.name, oldName));
    await db.update(products).set({ category: newName }).where(eq(products.category, oldName));
  });

/** Remove a category. Blocked while any product still uses it (so nothing is orphaned). */
export const deleteCategory = createServerFn({ method: "POST" })
  .validator((input: { name: string }) => input)
  .handler(async ({ data }): Promise<void> => {
    await requireAdmin();
    const name = data.name.trim();
    const inUse =
      (await db.select({ id: products.id }).from(products).where(eq(products.category, name)).limit(1)).length > 0;
    if (inUse) throw new Error("This category still has products. Move or delete them first.");
    await db.delete(categories).where(eq(categories.name, name));
  });
