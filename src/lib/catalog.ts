export const STORE = {
  name: "Srivalli Textiles",
  address: "Yadava Street, Varadaraja Nagar, Tirupati",
  streetAddress: "Yadava Street, Varadaraja Nagar",
  city: "Tirupati",
  region: "Andhra Pradesh",
  postalCode: "517501",
  contactName: "Jhansi Lakshmi Vatti",
  phoneDisplay: "+91 95810 40640",
  phoneHref: "tel:+919581040640",
  phoneE164: "+919581040640",
  whatsappBase: "https://wa.me/919581040640",
  mapsHref:
    "https://maps.app.goo.gl/4ezpUJGfuN2zbZACA",
  // Shop opening hours (local Tirupati / IST time), same every day. ADJUST to the real hours.
  openHour: 10, // 10:00 AM
  closeHour: 21, // 9:00 PM
  hoursText: "Open every day, 10:00 AM – 9:00 PM",
} as const;

// The categories a brand-new store starts with. The admin can add/rename/remove categories
// (stored in the database), so a category is any non-empty string — this is only the seed list
// and the fallback used before the live list has loaded.
export const CATEGORIES = ["Sarees", "Suiting and Shirting", "Dress and Others"] as const;
export type Category = string;

export const SORTS = ["newest", "price-asc", "price-desc"] as const;
export type SortKey = (typeof SORTS)[number];

export type Product = {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  in_stock: boolean;
  featured: boolean;
  published: boolean; // false = draft, hidden from the public store (admin only)
  inquiry_count: number; // times customers tapped "Inquire on WhatsApp"
  images: string[]; // ordered image ids (first = cover); empty if the product has no photo yet
  created_at: string;
};

/** How many days a product is considered "new" after it was added. */
export const NEW_FOR_DAYS = 14;

/** Fewest WhatsApp inquiries a product needs before it can be called a "Best Seller". */
export const BESTSELLER_MIN_INQUIRIES = 3;
/** At most this many products across the catalog carry the Best Seller badge at once. */
export const BESTSELLER_MAX = 4;

/**
 * The ids of the current best sellers — chosen automatically from real customer interest
 * (the WhatsApp inquiry counter), not hand-picked. A product qualifies only if it has at least
 * `min` inquiries; the highest `max` of those get the badge. Returns an empty set when no product
 * has enough inquiries yet (so a quiet/new store shows no misleading badge).
 */
export function bestSellerIds(
  products: Pick<Product, "id" | "inquiry_count">[],
  opts: { min?: number; max?: number } = {},
): Set<string> {
  const min = opts.min ?? BESTSELLER_MIN_INQUIRIES;
  const max = opts.max ?? BESTSELLER_MAX;
  const ranked = products
    .filter((p) => p.inquiry_count >= min)
    .sort((a, b) => b.inquiry_count - a.inquiry_count)
    .slice(0, Math.max(0, max));
  return new Set(ranked.map((p) => p.id));
}

/** True if the product was added within the last NEW_FOR_DAYS days. */
export function isNewProduct(createdAt: string, now: Date = new Date()): boolean {
  const added = new Date(createdAt).getTime();
  if (Number.isNaN(added)) return false;
  return now.getTime() - added <= NEW_FOR_DAYS * 24 * 60 * 60 * 1000;
}

/** Minutes since midnight in India (Asia/Kolkata), regardless of the viewer's own timezone. */
export function istMinutesOfDay(now: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(now);
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? "0") % 24;
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
  return hour * 60 + minute;
}

/** True if the store is currently open, by its daily opening hours in India time. */
export function isStoreOpen(now: Date = new Date()): boolean {
  const mins = istMinutesOfDay(now);
  return mins >= STORE.openHour * 60 && mins < STORE.closeHour * 60;
}

/**
 * Other products to suggest on a product page ("You may also like"). Prefers the same category,
 * then fills from the rest of the catalog, never including the product being viewed.
 */
export function relatedProducts(all: Product[], current: Pick<Product, "id" | "category">, limit = 4): Product[] {
  const others = all.filter((p) => p.id !== current.id);
  const sameCategory = others.filter((p) => p.category === current.category);
  const rest = others.filter((p) => p.category !== current.category);
  return [...sameCategory, ...rest].slice(0, Math.max(0, limit));
}

/** A usable category value: any non-empty string (categories are admin-managed data now). */
export function isCategory(value: unknown): value is Category {
  return typeof value === "string" && value.trim().length > 0;
}

/** True if `name` is a safe new category name (non-empty, not too long). */
export function isValidCategoryName(name: string): boolean {
  const n = name.trim();
  return n.length > 0 && n.length <= 40;
}

export function isSortKey(value: unknown): value is SortKey {
  return typeof value === "string" && (SORTS as readonly string[]).includes(value);
}

/** ₹2,450 — Indian digit grouping, no decimals. */
export function formatPrice(price: number): string {
  return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(price)}`;
}

/** A spreadsheet-ready CSV price list of products. Values are quoted/escaped so commas,
 * quotes and line breaks in names/categories never corrupt the file. */
export function productsToCsv(products: Product[]): string {
  const esc = (v: string | number) => {
    const s = String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = ["Name", "Category", "Price (INR)", "In stock", "Status", "Inquiries", "Photos"];
  const rows = products.map((p) =>
    [
      p.name,
      p.category,
      p.price,
      p.in_stock ? "Yes" : "No",
      p.published ? "Published" : "Draft",
      p.inquiry_count,
      p.images.length,
    ]
      .map(esc)
      .join(","),
  );
  return [header.join(","), ...rows].join("\r\n");
}

export function productImageUrl(imageId: string | null | undefined): string | null {
  if (!imageId) return null;
  return `/api/product-image/${encodeURIComponent(imageId)}`;
}

/** The product's cover photo id (first one), or null if it has no photos. */
export function coverImage(product: Pick<Product, "images">): string | null {
  return product.images[0] ?? null;
}

export function inquiryMessage(
  product: Pick<Product, "name" | "price">,
  photoLink?: string,
): string {
  const text = `Hello ${STORE.contactName}, I saw ${product.name} (${formatPrice(product.price)}) on the ${STORE.name} website and would like to know more.`;
  return photoLink ? `${text}\nSee the photo and details of this item here: ${photoLink}` : text;
}

export function whatsappLink(message?: string): string {
  return message ? `${STORE.whatsappBase}?text=${encodeURIComponent(message)}` : STORE.whatsappBase;
}

export function wishlistTotal(products: Pick<Product, "price">[]): number {
  return products.reduce((sum, p) => sum + p.price, 0);
}

const ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_SHARED_ITEMS = 50;

/** Path of the page that shows shared items (a wishlist or one product) with their photos. */
export function wishlistSharePath(ids: string[]): string {
  return `/wishlist?items=${ids.join(",")}`;
}

/** Product ids from a shared wishlist link; anything that is not a product id is dropped. */
export function parseSharedWishlist(items: string | undefined): string[] {
  if (!items) return [];
  const ids = items.split(",").filter((id) => ID_PATTERN.test(id));
  return [...new Set(ids)].slice(0, MAX_SHARED_ITEMS);
}

export function wishlistMessage(
  products: Pick<Product, "name" | "price">[],
  photosLink?: string,
): string {
  const lines = products.map((p, i) => `${i + 1}. ${p.name} - ${formatPrice(p.price)}`);
  return [
    `Hello ${STORE.contactName}, here is my wishlist from the ${STORE.name} website:`,
    ...lines,
    `Estimated total: ${formatPrice(wishlistTotal(products))}`,
    ...(photosLink ? [`See the photos of these items here: ${photosLink}`] : []),
    "Please let me know about availability.",
  ].join("\n");
}

export function filterAndSort(
  products: Product[],
  opts: {
    category?: Category | undefined;
    sort?: SortKey | undefined;
    inStockOnly?: boolean;
    search?: string | undefined;
    minPrice?: number | undefined;
    maxPrice?: number | undefined;
  },
): Product[] {
  const q = opts.search?.trim().toLowerCase() ?? "";
  const min = opts.minPrice ?? null;
  const max = opts.maxPrice ?? null;
  const list = products.filter(
    (p) =>
      (!opts.category || p.category === opts.category) &&
      (!opts.inStockOnly || p.in_stock) &&
      (!q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)) &&
      (min === null || p.price >= min) &&
      (max === null || p.price <= max),
  );
  const sort = opts.sort ?? "newest";
  return [...list].sort((a, b) => {
    if (sort === "price-asc") return a.price - b.price;
    if (sort === "price-desc") return b.price - a.price;
    return b.created_at.localeCompare(a.created_at);
  });
}
