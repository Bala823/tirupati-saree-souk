import { describe, expect, it } from "vitest";

import {
  filterAndSort,
  formatPrice,
  inquiryMessage,
  whatsappLink,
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
});
