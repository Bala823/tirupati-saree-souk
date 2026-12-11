import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { Search, X } from "lucide-react";
import { useMemo, useState } from "react";

import { ProductCard } from "@/components/store/product-card";
import { ProductDialog } from "@/components/store/product-dialog";
import {
  ContactFooter,
  Hero,
  InStoreNotice,
  MobileContactBar,
  SiteHeader,
  UniformsInfo,
} from "@/components/store/site-chrome";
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
  CATEGORIES,
  filterAndSort,
  isCategory,
  isSortKey,
  resolveStoreInfo,
  type Category,
  type SortKey,
} from "@/lib/catalog";
import { productsQueryOptions, storeSettingsQueryOptions } from "@/lib/products.functions";
import { cn } from "@/lib/utils";

type StoreSearch = { category?: Category; sort?: SortKey; inStock?: boolean; q?: string };

const MAX_SEARCH_LENGTH = 60;

const SORT_LABELS: Record<SortKey, string> = {
  newest: "Featured",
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
    const q = s["q"];
    if (typeof q === "string" && q.trim()) out.q = q.slice(0, MAX_SEARCH_LENGTH);
    return out;
  },
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(productsQueryOptions),
      context.queryClient.ensureQueryData(storeSettingsQueryOptions),
    ]),
  head: () => ({
    meta: [
      { title: "Srivalli Textiles | Sarees, Shirting, Dhotis, Kurtas & Dresses in Tirupati" },
      {
        name: "description",
        content:
          "Browse sarees, suiting, shirting, dhotis, kurtas and dresses from Srivalli Textiles, Tirupati. Save favourites, inquire on WhatsApp and visit our store on Yadava Street, Varadaraja Nagar.",
      },
      {
        property: "og:title",
        content: "Srivalli Textiles | Sarees, Shirting, Dhotis, Kurtas & Dresses in Tirupati",
      },
      {
        property: "og:description",
        content:
          "Traditional weaves, festive sarees, suiting, shirting, dhotis, kurtas and dresses. Inquire on WhatsApp or visit our Tirupati store.",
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
  const { data: storeSettings } = useSuspenseQuery(storeSettingsQueryOptions);
  const store = useMemo(() => resolveStoreInfo(storeSettings), [storeSettings]);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const wishlist = useWishlist();
  const [openId, setOpenId] = useState<string | null>(null);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [query, setQuery] = useState(search.q ?? "");

  const visible = useMemo(
    () =>
      filterAndSort(products, {
        category: search.category,
        sort: search.sort,
        inStockOnly: search.inStock === true,
        query,
      }),
    [products, search.category, search.sort, search.inStock, query],
  );
  const saved = useMemo(
    () => products.filter((p) => wishlist.ids.includes(p.id)),
    [products, wishlist.ids],
  );
  const openProduct = products.find((p) => p.id === openId) ?? null;

  const setSearch = (patch: {
    category?: Category | null;
    sort?: SortKey;
    inStock?: boolean;
    q?: string;
  }) => {
    const category = patch.category === undefined ? search.category : patch.category;
    const sort = patch.sort ?? search.sort;
    const inStock = patch.inStock ?? search.inStock;
    const next: StoreSearch = {};
    if (category) next.category = category;
    if (sort && sort !== "newest") next.sort = sort;
    if (inStock) next.inStock = true;
    const q = patch.q ?? query;
    if (q.trim()) next.q = q;
    void navigate({ to: ".", search: next, resetScroll: false, replace: true });
  };

  const changeQuery = (value: string) => {
    const q = value.slice(0, MAX_SEARCH_LENGTH);
    setQuery(q);
    setSearch({ q });
  };

  const tabs: { label: string; value: Category | null }[] = [
    { label: "All", value: null },
    ...CATEGORIES.map((c) => ({ label: c, value: c })),
  ];

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader
        wishlistCount={saved.length}
        onOpenWishlist={() => setWishlistOpen(true)}
        store={store}
      />
      <main>
        <Hero />
        <section id="collections" className="mx-auto max-w-6xl scroll-mt-28 px-4 py-14 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-foreground/60">
            Our collections
          </p>
          <h2 className="mt-2 text-4xl font-bold sm:text-5xl">Browse our collection</h2>
          <InStoreNotice className="mt-6" store={store} />

          <div className="mt-8 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <input
                type="search"
                value={query}
                onChange={(e) => changeQuery(e.target.value)}
                aria-label="Search products"
                placeholder="Search sarees, shirting, dhotis…"
                className="h-12 w-full rounded-md border border-border bg-card pl-10 pr-11 text-base placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-search-cancel-button]:hidden"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => changeQuery("")}
                  aria-label="Clear search"
                  className="absolute right-1.5 top-1/2 inline-flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="size-4" aria-hidden />
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="shrink-0 text-sm font-medium text-muted-foreground" aria-hidden>
                Sort by:
              </span>
              <Select
                value={search.sort ?? "newest"}
                onValueChange={(v) => isSortKey(v) && setSearch({ sort: v })}
              >
                <SelectTrigger aria-label="Sort by" className="h-12 w-full bg-card sm:w-52">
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

          <div className="mt-4 flex flex-col gap-4 border-y border-border py-4 lg:flex-row lg:items-center lg:justify-between">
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
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                <Switch
                  checked={search.inStock === true}
                  onCheckedChange={(v) => setSearch({ inStock: v })}
                />
                In Stock Only
              </label>
            </div>
          </div>

          {visible.length === 0 ? (
            <div className="py-20 text-center">
              <p className="font-display text-2xl font-semibold">
                {query.trim() ? `No products match "${query.trim()}"` : "No products to show here yet"}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                Try another {query.trim() ? "word or " : ""}category, or message us on WhatsApp to
                ask what's new in store.
              </p>
            </div>
          ) : (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {visible.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  saved={wishlist.ids.includes(p.id)}
                  onToggleWishlist={() => wishlist.toggle(p.id)}
                  onOpen={() => setOpenId(p.id)}
                  whatsappBase={store.whatsappBase}
                />
              ))}
            </div>
          )}
          <UniformsInfo className="mt-14" store={store} />
        </section>
      </main>
      <ContactFooter store={store} />
      <MobileContactBar store={store} />

      <ProductDialog
        product={openProduct}
        saved={openProduct ? wishlist.ids.includes(openProduct.id) : false}
        onToggleWishlist={() => openProduct && wishlist.toggle(openProduct.id)}
        onClose={() => setOpenId(null)}
        store={store}
      />
      <WishlistDrawer
        open={wishlistOpen}
        onOpenChange={setWishlistOpen}
        items={saved}
        onRemove={wishlist.remove}
        whatsappBase={store.whatsappBase}
      />
    </div>
  );
}
