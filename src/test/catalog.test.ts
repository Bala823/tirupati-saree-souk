import { describe, expect, it } from "vitest";

import {
  bestSellerIds,
  filterAndSort,
  formatPrice,
  inquiryMessage,
  isNewProduct,
  isStoreOpen,
  parseSharedWishlist,
  productsToCsv,
  relatedProducts,
  whatsappLink,
  wishlistMessage,
  wishlistSharePath,
  wishlistTotal,
  type Product,
} from "@/lib/catalog";

const make = (over: Partial<Product>): Product => ({
  id: "1",
  name: "Item",
  category: "Sarees",
  description: "",
  price: 100,
  in_stock: true,
  featured: false,
  published: true,
  inquiry_count: 0,
  images: [],
  created_at: "2026-01-01T00:00:00Z",
  ...over,
});

describe("catalog rules", () => {
  it("formats prices in Indian Rupees", () => {
    expect(formatPrice(2450)).toBe("₹2,450");
  });

  it("builds the WhatsApp inquiry with the product name and price", () => {
    const msg = inquiryMessage({ name: "Kanchipuram Pure Silk Saree", price: 2450 });
    expect(msg).toBe(
      "Hello Jhansi Lakshmi Vatti, I saw Kanchipuram Pure Silk Saree (₹2,450) on the Srivalli Textiles website and would like to know more.",
    );
    expect(whatsappLink(msg)).toBe(`https://wa.me/919581040640?text=${encodeURIComponent(msg)}`);
  });

  it("adds up the wishlist's estimated value", () => {
    expect(wishlistTotal([{ price: 2450 }, { price: 950 }])).toBe(3400);
  });

  it("shows only the chosen category, in stock only, sorted by price", () => {
    const products = [
      make({ id: "a", category: "Sarees", price: 500 }),
      make({ id: "b", category: "Sarees", price: 200 }),
      make({ id: "c", category: "Sarees", price: 100, in_stock: false }),
      make({ id: "d", category: "Suiting and Shirting", price: 50 }),
    ];
    const result = filterAndSort(products, {
      category: "Sarees",
      sort: "price-asc",
      inStockOnly: true,
    });
    expect(result.map((p) => p.id)).toEqual(["b", "a"]);
  });

  it("searches by name or description, ignoring case and surrounding spaces", () => {
    const products = [
      make({ id: "a", name: "Kanchipuram Pure Silk Saree", description: "zari border" }),
      make({ id: "b", name: "Cotton Kurti", description: "soft silk blend" }),
      make({ id: "c", name: "Poly-Viscose Suiting", description: "charcoal grey" }),
    ];
    // matches the name
    expect(filterAndSort(products, { search: "kanchi" }).map((p) => p.id)).toEqual(["a"]);
    // matches the description too, case-insensitive and trimmed
    expect(filterAndSort(products, { search: "  SILK " }).map((p) => p.id).sort()).toEqual(["a", "b"]);
    // empty search returns everything
    expect(filterAndSort(products, { search: "" })).toHaveLength(3);
    // no match
    expect(filterAndSort(products, { search: "lehenga" })).toHaveLength(0);
  });

  it("filters by price range (inclusive), independently of min/max being set", () => {
    const products = [
      make({ id: "a", price: 300 }),
      make({ id: "b", price: 1000 }),
      make({ id: "c", price: 3000 }),
      make({ id: "d", price: 5000 }),
    ];
    expect(filterAndSort(products, { minPrice: 1000, maxPrice: 3000 }).map((p) => p.id).sort()).toEqual(["b", "c"]);
    expect(filterAndSort(products, { minPrice: 3000 }).map((p) => p.id).sort()).toEqual(["c", "d"]);
    expect(filterAndSort(products, { maxPrice: 1000 }).map((p) => p.id).sort()).toEqual(["a", "b"]);
    expect(filterAndSort(products, {})).toHaveLength(4);
  });

  it("auto-picks best sellers from inquiry counts, needing a minimum and capping the number", () => {
    const products = [
      make({ id: "a", inquiry_count: 20 }),
      make({ id: "b", inquiry_count: 12 }),
      make({ id: "c", inquiry_count: 7 }),
      make({ id: "d", inquiry_count: 4 }),
      make({ id: "e", inquiry_count: 5 }),
      make({ id: "f", inquiry_count: 2 }), // below the minimum of 3
    ];
    // Top 4 by inquiries, each at or above the minimum — "f" (2) is excluded.
    expect([...bestSellerIds(products)].sort()).toEqual(["a", "b", "c", "e"]);
    // A quiet / brand-new store (no inquiries) shows no misleading badge.
    expect(bestSellerIds([make({ id: "x", inquiry_count: 0 }), make({ id: "y", inquiry_count: 1 })]).size).toBe(0);
    // The minimum and cap are configurable.
    expect([...bestSellerIds(products, { min: 1, max: 2 })].sort()).toEqual(["a", "b"]);
  });

  it("suggests related products, same category first, excluding the current one", () => {
    const products = [
      make({ id: "a", category: "Sarees" }),
      make({ id: "b", category: "Sarees" }),
      make({ id: "c", category: "Sarees" }),
      make({ id: "d", category: "Suiting and Shirting" }),
      make({ id: "e", category: "Dress and Others" }),
    ];
    const current = products[0]!; // "a", Sarees
    const related = relatedProducts(products, current, 4);
    expect(related.map((p) => p.id)).not.toContain("a"); // never the current product
    expect(related.slice(0, 2).map((p) => p.id).sort()).toEqual(["b", "c"]); // same category first
    expect(related).toHaveLength(4); // fills from other categories
    // limit is respected
    expect(relatedProducts(products, current, 2).map((p) => p.id).sort()).toEqual(["b", "c"]);
  });

  it("knows whether the store is open, by India time (10:00–21:00)", () => {
    // 2026-06-15 06:00 UTC = 11:30 IST → open
    expect(isStoreOpen(new Date("2026-06-15T06:00:00Z"))).toBe(true);
    // 2026-06-15 03:00 UTC = 08:30 IST → before opening
    expect(isStoreOpen(new Date("2026-06-15T03:00:00Z"))).toBe(false);
    // 2026-06-15 18:00 UTC = 23:30 IST → after closing
    expect(isStoreOpen(new Date("2026-06-15T18:00:00Z"))).toBe(false);
  });

  it("marks a product new only within the recent window", () => {
    const now = new Date("2026-06-15T00:00:00Z");
    expect(isNewProduct("2026-06-10T00:00:00Z", now)).toBe(true); // 5 days ago
    expect(isNewProduct("2026-05-01T00:00:00Z", now)).toBe(false); // ~6 weeks ago
    expect(isNewProduct("not-a-date", now)).toBe(false);
  });

  it("puts a link to the wishlist photos in the shared WhatsApp message", () => {
    const ids = ["11111111-1111-4111-8111-111111111111", "22222222-2222-4222-8222-222222222222"];
    const link = `https://example.com${wishlistSharePath(ids)}`;
    const msg = wishlistMessage(
      [
        { name: "Silk Saree", price: 2450 },
        { name: "Cotton Shirting", price: 950 },
      ],
      link,
    );
    expect(msg).toContain("1. Silk Saree - ₹2,450");
    expect(msg).toContain("Estimated total: ₹3,400");
    expect(msg).toContain(`See the photos of these items here: ${link}`);
  });

  it("reads the saved items back from a shared wishlist link and ignores anything else", () => {
    const ids = ["11111111-1111-4111-8111-111111111111", "22222222-2222-4222-8222-222222222222"];
    const items = new URL(`https://example.com${wishlistSharePath(ids)}`).searchParams.get("items");
    expect(parseSharedWishlist(items ?? undefined)).toEqual(ids);
    expect(parseSharedWishlist(`${ids[0] ?? ""},not-a-product,${ids[0] ?? ""}`)).toEqual([ids[0]]);
    expect(parseSharedWishlist(undefined)).toEqual([]);
  });

  it("adds a link to the product's photo and details to the inquiry", () => {
    const id = "11111111-1111-4111-8111-111111111111";
    const link = `https://example.com${wishlistSharePath([id])}`;
    const msg = inquiryMessage({ name: "Kanchipuram Pure Silk Saree", price: 2450 }, link);
    expect(msg).toBe(
      `Hello Jhansi Lakshmi Vatti, I saw Kanchipuram Pure Silk Saree (₹2,450) on the Srivalli Textiles website and would like to know more.\nSee the photo and details of this item here: ${link}`,
    );
  });

  it("exports products to CSV with a header and escapes commas and quotes", () => {
    const csv = productsToCsv([
      make({
        name: 'Silk, "Gold" Saree',
        category: "Sarees",
        price: 2450,
        in_stock: false,
        published: false,
        inquiry_count: 3,
        images: ["a", "b"],
      }),
    ]);
    const lines = csv.split("\r\n");
    expect(lines[0]).toBe("Name,Category,Price (INR),In stock,Status,Inquiries,Photos");
    expect(lines[1]).toBe('"Silk, ""Gold"" Saree",Sarees,2450,No,Draft,3,2');
  });
});
