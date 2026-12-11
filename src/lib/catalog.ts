export const STORE = {
  name: "Srivalli Textiles",
  address: "Yadava Street, Varadaraja Nagar, Tirupati",
  contactName: "Jhansi Lakshmi Vatti",
  phoneDisplay: "+91 95810 40640",
  phoneHref: "tel:+919581040640",
  whatsappNumber: "+91 95810 40640",
  whatsappBase: "https://wa.me/919581040640",
  hours: "Monday – Sunday, 9:30 AM – 9:00 PM",
  mapsHref: "https://maps.app.goo.gl/4ezpUJGfuN2zbZACA",
  mapEmbedSrc:
    "https://www.google.com/maps?q=Sri+Valli+Textiles,+1-78,+Yadava+St,+Varadaraja+Nagar,+Tirupati,+Andhra+Pradesh+517501&z=17&output=embed",
  about:
    "The owners of Srivalli Textiles come from Rajahmundry and run this store on Yadava Street, Varadaraja Nagar, Tirupati. We keep sarees, suiting and shirting, dhotis, kurtas and dresses for festivals, weddings and everyday use. Browse the collection here, then visit us to feel the fabric and choose what suits you.",
  uniforms:
    "We also keep school and work uniforms in the store. They are not listed on this website, so message us with the school or workplace and we will tell you what is available.",
} as const;

export type StoreSettings = {
  hours: string;
  address: string;
  phone: string;
  whatsapp: string;
};

export type StoreInfo = {
  name: string;
  address: string;
  contactName: string;
  phoneDisplay: string;
  phoneHref: string;
  whatsappNumber: string;
  whatsappBase: string;
  hours: string;
  mapsHref: string;
  mapEmbedSrc: string;
  about: string;
  uniforms: string;
};

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  hours: STORE.hours,
  address: STORE.address,
  phone: STORE.phoneDisplay,
  whatsapp: STORE.whatsappNumber,
};

/** Normalizes a phone number into a tel: link; falls back to the default store link if empty. */
export function toPhoneHref(phone: string): string {
  const cleaned = phone.trim().replace(/[^\d+]/g, "");
  const digits = cleaned.replace(/\D/g, "");
  if (digits.length === 0) return STORE.phoneHref;
  return `tel:${cleaned.startsWith("+") ? `+${digits}` : digits}`;
}

/** Normalizes a WhatsApp number to country-prefixed digits (assumes +91 for 10-digit numbers). */
export function toWhatsappDigits(whatsapp: string): string {
  const digits = whatsapp.replace(/\D/g, "");
  if (digits.length === 0) return "919581040640";
  return digits.length === 10 ? `91${digits}` : digits;
}

export function toWhatsappBase(whatsapp: string): string {
  return `https://wa.me/${toWhatsappDigits(whatsapp)}`;
}

/** Combines saved StoreSettings with defaults to produce complete StoreInfo for the storefront. */
export function resolveStoreInfo(settings?: Partial<StoreSettings> | null): StoreInfo {
  const hours = settings?.hours?.trim() || STORE.hours;
  const address = settings?.address?.trim() || STORE.address;
  const phoneDisplay = settings?.phone?.trim() || STORE.phoneDisplay;
  const whatsappNumber = settings?.whatsapp?.trim() || STORE.whatsappNumber;
  const mapEmbedSrc =
    address === STORE.address
      ? STORE.mapEmbedSrc
      : `https://www.google.com/maps?q=${encodeURIComponent(`${STORE.name}, ${address}`)}&z=17&output=embed`;

  return {
    name: STORE.name,
    address,
    contactName: STORE.contactName,
    phoneDisplay,
    phoneHref: toPhoneHref(phoneDisplay),
    whatsappNumber,
    whatsappBase: toWhatsappBase(whatsappNumber),
    hours,
    mapsHref: STORE.mapsHref,
    mapEmbedSrc,
    about: STORE.about,
    uniforms: STORE.uniforms,
  };
}

export const CATEGORIES = ["Sarees", "Suiting and Shirting", "Dhotis & Kurtas", "Dresses"] as const;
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
  extra_image_paths: string[];
  created_at: string;
};

/** How many photos a product can have besides its main photo. */
export const MAX_EXTRA_PHOTOS = 4;

/** True when an image path is empty or points to a legacy /samples/ seed placeholder. */
export function isPlaceholderImagePath(imagePath: string | null | undefined): boolean {
  if (!imagePath) return true;
  const trimmed = imagePath.trim().replace(/^\/+/, "");
  return trimmed === "" || trimmed.toLowerCase().startsWith("samples/");
}

/** Every valid uploaded photo of a product, main photo first. */
export function productPhotos(
  product: Pick<Product, "image_path" | "extra_image_paths">,
): string[] {
  return [product.image_path, ...product.extra_image_paths].filter(
    (path): path is string => !isPlaceholderImagePath(path),
  );
}

/** True when every word of the search text appears in the product's name, description or category. */
export function matchesSearch(
  product: Pick<Product, "name" | "description" | "category">,
  query: string | undefined,
): boolean {
  const words = (query ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const text = `${product.name} ${product.description} ${product.category}`.toLowerCase();
  return words.every((w) => text.includes(w));
}

export function uniformsMessage(): string {
  return `Hello ${STORE.contactName}, I would like to ask about uniforms at ${STORE.name}.`;
}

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
  if (isPlaceholderImagePath(imagePath) || !imagePath) return null;
  const normalized = imagePath.trim().replace(/^\/+/, "");
  return `/api/product-image/${normalized.split("/").map(encodeURIComponent).join("/")}`;
}

export function inquiryMessage(
  product: Pick<Product, "name" | "price">,
  photoLink?: string,
): string {
  const text = `Hello ${STORE.contactName}, I saw ${product.name} (${formatPrice(product.price)}) on the ${STORE.name} website and would like to know more.`;
  return photoLink ? `${text}\nSee the photo and details of this item here: ${photoLink}` : text;
}

export function whatsappLink(message?: string, whatsappBase: string = STORE.whatsappBase): string {
  return message ? `${whatsappBase}?text=${encodeURIComponent(message)}` : whatsappBase;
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
    query?: string | undefined;
  },
): Product[] {
  const list = products.filter(
    (p) =>
      (!opts.category || p.category === opts.category) &&
      (!opts.inStockOnly || p.in_stock) &&
      matchesSearch(p, opts.query),
  );
  const sort = opts.sort ?? "newest";
  return [...list].sort((a, b) => {
    if (sort === "price-asc") return a.price - b.price;
    if (sort === "price-desc") return b.price - a.price;
    return b.created_at.localeCompare(a.created_at);
  });
}
