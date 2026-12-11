import { describe, expect, it } from "vitest";

import {
  filterAndSort,
  formatPrice,
  inquiryMessage,
  parseSharedWishlist,
  whatsappLink,
  wishlistMessage,
  wishlistSharePath,
  matchesSearch,
  productPhotos,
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
  image_path: null,
  extra_image_paths: [],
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

  it("finds products by words in the name, description or category", () => {
    const products = [
      make({ id: "a", name: "Kanchipuram Silk Saree", description: "Zari border", price: 900 }),
      make({ id: "b", name: "Cotton Dhoti", category: "Dhotis & Kurtas", price: 300 }),
      make({ id: "c", name: "Cotton Saree", description: "Handloom", price: 500 }),
    ];
    expect(filterAndSort(products, { query: "  SAREE cotton " }).map((p) => p.id)).toEqual(["c"]);
    expect(filterAndSort(products, { query: "kurtas" }).map((p) => p.id)).toEqual(["b"]);
    expect(filterAndSort(products, { query: "zari" }).map((p) => p.id)).toEqual(["a"]);
    expect(matchesSearch(make({ name: "Silk" }), "")).toBe(true);
  });

  it("sorts search results by price, low to high and high to low", () => {
    const products = [
      make({ id: "a", name: "Saree A", price: 900 }),
      make({ id: "b", name: "Saree B", price: 300 }),
      make({ id: "c", name: "Shirt", category: "Suiting and Shirting", price: 100 }),
    ];
    expect(filterAndSort(products, { query: "saree", sort: "price-asc" }).map((p) => p.id)).toEqual(["b", "a"]);
    expect(filterAndSort(products, { query: "saree", sort: "price-desc" }).map((p) => p.id)).toEqual(["a", "b"]);
  });

  it("lists a product's photos with the main photo first", () => {
    expect(
      productPhotos({ image_path: "products/main.jpg", extra_image_paths: ["products/x.jpg"] }),
    ).toEqual(["products/main.jpg", "products/x.jpg"]);
    expect(productPhotos({ image_path: null, extra_image_paths: [] })).toEqual([]);
  });
});
