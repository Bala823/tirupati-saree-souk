import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";

import { ProductCard } from "@/components/store/product-card";
import { ProductDialog } from "@/components/store/product-dialog";
import { ContactFooter, Hero, SiteHeader, StoreInfoBar } from "@/components/store/site-chrome";
import { WishlistDrawer } from "@/components/store/wishlist-drawer";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useWishlist } from "@/hooks/use-wishlist";
import {
  bestSellerIds,
  CATEGORIES,
  filterAndSort,
  isCategory,
  isSortKey,
  STORE,
  type Category,
  type SortKey,
} from "@/lib/catalog";
import {
  categoriesQueryOptions,
  getSiteOrigin,
  productsQueryOptions,
} from "@/lib/products.functions";
import { cn } from "@/lib/utils";

type StoreSearch = { category?: Category; sort?: SortKey; inStock?: boolean };

const SORT_LABELS: Record<SortKey, string> = {
  newest: "Newest",
  "price-asc": "Price: Low to High",
  "price-desc": "Price: High to Low",
};

export const Route = createFileRoute("/")({
  validateSearch: (s: Record<string, unknown>): StoreSearch => {
    const out: StoreSearch = {};
    const category = s["category"];
    const sort = s["sort"];
    if (isCategory(category)) out.category = category;
    if (isSortKey(sort) && sort !== "newest") out.sort = sort;
    if (s["inStock"] === true || s["inStock"] === "true") out.inStock = true;
    return out;
  },
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(productsQueryOptions),
      context.queryClient.ensureQueryData(categoriesQueryOptions),
    ]);
    const origin = await getSiteOrigin();
    return { origin };
  },
  head: () => ({
    meta: [
      { title: "Srivalli Textiles | Sarees, Suiting, Shirting & Dresses in Tirupati" },
      {
        name: "description",
        content:
          "Browse sarees, suiting, shirting and dresses from Srivalli Textiles, Tirupati. Save favourites, inquire on WhatsApp and visit our store on Yadava Street, Varadaraja Nagar. All uniforms available in store.",
      },
      { property: "og:title", content: "Srivalli Textiles | Sarees, Suiting, Shirting & Dresses in Tirupati" },
      {
        property: "og:description",
        content:
          "Traditional weaves, festive sarees, suiting, shirting and dresses. Inquire on WhatsApp or visit our Tirupati store. All uniforms available in store.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
  errorComponent: StoreError,
  notFoundComponent: () => <p className="p-10 text-center">Page not found.</p>,
});

function StoreError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-3xl font-semibold">We couldn't load the collection</h1>
      <p className="text-sm text-muted-foreground">Please try again in a moment.</p>
      <button
        type="button"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
        className="inline-flex h-10 cursor-pointer items-center rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground"
      >
        Try again
      </button>
    </div>
  );
}

function Index() {
  const { data: products } = useSuspenseQuery(productsQueryOptions);
  const { data: categories } = useSuspenseQuery(categoriesQueryOptions);
  const { origin } = Route.useLoaderData();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const wishlist = useWishlist();
  const [openId, setOpenId] = useState<string | null>(null);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  const visible = useMemo(
    () =>
      filterAndSort(products, {
        category: search.category,
        sort: search.sort,
        inStockOnly: search.inStock === true,
        search: query,
        minPrice: minPrice.trim() === "" ? undefined : Number(minPrice),
        maxPrice: maxPrice.trim() === "" ? undefined : Number(maxPrice),
      }),
    [products, search.category, search.sort, search.inStock, query, minPrice, maxPrice],
  );
  const saved = useMemo(
    () => products.filter((p) => wishlist.ids.includes(p.id)),
    [products, wishlist.ids],
  );
  // Best sellers are picked from the whole catalog (by inquiry count), not the filtered view,
  // so the badge is stable no matter which category/search is active.
  const bestSellers = useMemo(() => bestSellerIds(products), [products]);
  const openProduct = products.find((p) => p.id === openId) ?? null;

  const setSearch = (patch: { category?: Category | null; sort?: SortKey; inStock?: boolean }) => {
    const category = patch.category === undefined ? search.category : patch.category;
    const sort = patch.sort ?? search.sort;
    const inStock = patch.inStock ?? search.inStock;
    const next: StoreSearch = {};
    if (category) next.category = category;
    if (sort && sort !== "newest") next.sort = sort;
    if (inStock) next.inStock = true;
    void navigate({ to: ".", search: next, resetScroll: false, replace: true });
  };

  // Tabs follow the admin-managed category list, plus any category still used by a
  // product but missing from the list, so no product is left without a tab.
  const tabCategories = useMemo(() => {
    const base = categories.length > 0 ? categories : [...CATEGORIES];
    const extras = products.map((p) => p.category).filter((c) => !base.includes(c));
    return [...base, ...new Set(extras)];
  }, [categories, products]);
  const tabs: { label: string; value: Category | null }[] = [
    { label: "All", value: null },
    ...tabCategories.map((c) => ({ label: c, value: c })),
  ];

  // Local-business structured data so the shop can appear in Google with address, phone and hours.
  const storeLd = {
    "@context": "https://schema.org",
    "@type": "ClothingStore",
    "@id": origin,
    name: STORE.name,
    url: origin,
    telephone: STORE.phoneE164,
    address: {
      "@type": "PostalAddress",
      streetAddress: STORE.streetAddress,
      addressLocality: STORE.city,
      addressRegion: STORE.region,
      postalCode: STORE.postalCode,
      addressCountry: "IN",
    },
    openingHours: `Mo-Su ${String(STORE.openHour).padStart(2, "0")}:00-${String(STORE.closeHour).padStart(2, "0")}:00`,
    hasMap: STORE.mapsHref,
    areaServed: STORE.city,
  };

  return (
    <div className="min-h-screen bg-background">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(storeLd) }} />
      <SiteHeader wishlistCount={saved.length} onOpenWishlist={() => setWishlistOpen(true)} />
      <StoreInfoBar />
      <main>
        <Hero />
        <section id="collections" className="mx-auto max-w-6xl scroll-mt-28 px-4 py-14 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-foreground/60">
            Our collections
          </p>
          <h2 className="mt-2 text-4xl font-bold sm:text-5xl">Browse our collection</h2>

          <div className="relative mt-8 max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products by name…"
              aria-label="Search products"
              className="h-11 w-full rounded-full border border-border bg-card pl-11 pr-11 text-sm shadow-sm focus-visible:border-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 inline-flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <X className="size-4" aria-hidden />
              </button>
            )}
          </div>

          <div className="mt-6 flex flex-col gap-4 border-y border-border py-4 lg:flex-row lg:items-center lg:justify-between">
            <div role="tablist" aria-label="Categories" className="flex flex-wrap gap-2">
              {tabs.map((t) => {
                const active = (search.category ?? null) === t.value;
                return (
                  <button
                    key={t.label}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSearch({ category: t.value })}
                    className={cn(
                      "h-10 cursor-pointer rounded-full border px-5 text-sm font-semibold transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-foreground hover:border-primary hover:text-primary",
                    )}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-medium text-muted-foreground">Price ₹</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  placeholder="Min"
                  aria-label="Minimum price"
                  className="h-10 w-20 rounded-md border border-border bg-card px-2 tabular-nums focus-visible:border-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                />
                <span className="text-muted-foreground">–</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder="Max"
                  aria-label="Maximum price"
                  className="h-10 w-20 rounded-md border border-border bg-card px-2 tabular-nums focus-visible:border-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                <Switch
                  checked={search.inStock === true}
                  onCheckedChange={(v) => setSearch({ inStock: v })}
                />
                In Stock Only
              </label>
              <Select
                value={search.sort ?? "newest"}
                onValueChange={(v) => isSortKey(v) && setSearch({ sort: v })}
              >
                <SelectTrigger aria-label="Sort products" className="w-52 bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(SORT_LABELS) as SortKey[]).map((k) => (
                    <SelectItem key={k} value={k}>
                      {SORT_LABELS[k]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {visible.length === 0 ? (
            <div className="py-20 text-center">
              <p className="font-display text-2xl font-semibold">
                {query ? `No products match "${query}"` : "No products to show here yet"}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                {query
                  ? "Try a different spelling or fewer words, or clear the search."
                  : "Try another category, or message us on WhatsApp to ask what's new in store."}
              </p>
            </div>
          ) : (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {visible.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  saved={wishlist.ids.includes(p.id)}
                  bestSeller={bestSellers.has(p.id)}
                  onToggleWishlist={() => wishlist.toggle(p.id)}
                  onOpen={() => setOpenId(p.id)}
                />
              ))}
            </div>
          )}
        </section>
      </main>
      <ContactFooter />

      <ProductDialog
        product={openProduct}
        saved={openProduct ? wishlist.ids.includes(openProduct.id) : false}
        onToggleWishlist={() => openProduct && wishlist.toggle(openProduct.id)}
        onClose={() => setOpenId(null)}
      />
      <WishlistDrawer
        open={wishlistOpen}
        onOpenChange={setWishlistOpen}
        items={saved}
        onRemove={wishlist.remove}
      />
    </div>
  );
}
