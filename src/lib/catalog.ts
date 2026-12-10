export const STORE = {
  name: "Srivalli Textiles",
  address: "Yadava Street, Varadaraja Nagar, Tirupati",
  contactName: "Jhansi Lakshmi Vatti",
  phoneDisplay: "+91 95810 40640",
  phoneHref: "tel:+919581040640",
  whatsappBase: "https://wa.me/919581040640",
  mapsHref:
    "https://www.google.com/maps/search/?api=1&query=Yadava+Street+Varadaraja+Nagar+Tirupati",
} as const;

export const CATEGORIES = ["Sarees", "Shirting", "Clothing"] as const;
export type Category = (typeof CATEGORIES)[number];

export const SORTS = ["newest", "price-asc", "price-desc"] as const;
export type SortKey = (typeof SORTS)[number];

export type Product = {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  in_stock: boolean;
  image_path: string | null;
  created_at: string;
};

export function isCategory(value: unknown): value is Category {
  return typeof value === "string" && (CATEGORIES as readonly string[]).includes(value);
}

export function isSortKey(value: unknown): value is SortKey {
  return typeof value === "string" && (SORTS as readonly string[]).includes(value);
}

/** ₹2,450 — Indian digit grouping, no decimals. */
export function formatPrice(price: number): string {
  return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(price)}`;
}

export function productImageUrl(imagePath: string | null): string | null {
  if (!imagePath) return null;
  return `/api/product-image/${imagePath.split("/").map(encodeURIComponent).join("/")}`;
}

export function inquiryMessage(product: Pick<Product, "name" | "price">): string {
  return `Hello ${STORE.contactName}, I saw ${product.name} (${formatPrice(product.price)}) on the ${STORE.name} website and would like to know more.`;
}

export function whatsappLink(message?: string): string {
  return message ? `${STORE.whatsappBase}?text=${encodeURIComponent(message)}` : STORE.whatsappBase;
}

export function wishlistTotal(products: Pick<Product, "price">[]): number {
  return products.reduce((sum, p) => sum + p.price, 0);
}

export function wishlistMessage(products: Pick<Product, "name" | "price">[]): string {
  const lines = products.map((p, i) => `${i + 1}. ${p.name} - ${formatPrice(p.price)}`);
  return [
    `Hello ${STORE.contactName}, here is my wishlist from the ${STORE.name} website:`,
    ...lines,
    `Estimated total: ${formatPrice(wishlistTotal(products))}`,
    "Please let me know about availability.",
  ].join("\n");
}

export function filterAndSort(
  products: Product[],
  opts: { category?: Category | undefined; sort?: SortKey | undefined; inStockOnly?: boolean },
): Product[] {
  const list = products.filter(
    (p) => (!opts.category || p.category === opts.category) && (!opts.inStockOnly || p.in_stock),
  );
  const sort = opts.sort ?? "newest";
  return [...list].sort((a, b) => {
    if (sort === "price-asc") return a.price - b.price;
    if (sort === "price-desc") return b.price - a.price;
    return b.created_at.localeCompare(a.created_at);
  });
}
