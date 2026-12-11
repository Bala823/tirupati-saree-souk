import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useMemo } from "react";

import { ProductImage, StockBadge } from "@/components/store/product-bits";
import {
  formatPrice,
  parseSharedWishlist,
  resolveStoreInfo,
  wishlistTotal,
} from "@/lib/catalog";
import { productsQueryOptions, storeSettingsQueryOptions } from "@/lib/products.functions";

type SharedSearch = { items?: string };

export const Route = createFileRoute("/wishlist")({
  validateSearch: (s: Record<string, unknown>): SharedSearch => {
    const items = s["items"];
    return typeof items === "string" && items ? { items } : {};
  },
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(productsQueryOptions),
      context.queryClient.ensureQueryData(storeSettingsQueryOptions),
    ]),
  head: () => ({
    meta: [
      { title: "Shared Items | Srivalli Textiles" },
      {
        name: "description",
        content:
          "Items a customer shared from Srivalli Textiles, Tirupati, with photos, prices and stock status.",
      },
      { property: "og:title", content: "Shared Items | Srivalli Textiles" },
      {
        property: "og:description",
        content: "Items shared from Srivalli Textiles, Tirupati, with photos and prices.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SharedWishlist,
  errorComponent: SharedWishlistError,
  notFoundComponent: () => <p className="p-10 text-center">Page not found.</p>,
});

function SharedWishlistError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-3xl font-semibold">We couldn't load these items</h1>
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

function SharedWishlist() {
  const { data: products } = useSuspenseQuery(productsQueryOptions);
  const { data: storeSettings } = useSuspenseQuery(storeSettingsQueryOptions);
  const store = useMemo(() => resolveStoreInfo(storeSettings), [storeSettings]);
  const { items } = Route.useSearch();
  const ids = useMemo(() => parseSharedWishlist(items), [items]);
  const saved = useMemo(
    () => ids.flatMap((id) => products.find((p) => p.id === id) ?? []),
    [ids, products],
  );
  const missing = ids.length - saved.length;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto grid max-w-4xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="truncate font-display text-2xl font-bold text-primary">{store.name}</p>
            <p className="truncate text-xs text-muted-foreground">{store.address}</p>
          </div>
          <Link
            to="/"
            className="inline-flex h-10 shrink-0 items-center rounded-md border border-border bg-card px-4 text-sm font-semibold hover:border-primary hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            View Store
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-foreground/60">
          Shared from the website
        </p>
        <h1 className="mt-2 text-4xl font-bold">
          {saved.length === 1
            ? "Item this customer is interested in"
            : "Items this customer is interested in"}
        </h1>

        {saved.length === 0 ? (
          <p className="mt-10 text-muted-foreground">
            There are no items to show for this link. The products may have been removed from the
            store.
          </p>
        ) : (
          <>
            <ul className="mt-8 grid gap-6 sm:grid-cols-2">
              {saved.map((p, i) => (
                <li
                  key={p.id}
                  className="overflow-hidden rounded-lg border border-border bg-card shadow-xs"
                >
                  <ProductImage product={p} eager={i < 2} />
                  <div className="space-y-2 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {i + 1}. {p.category}
                    </p>
                    <h2 className="font-display text-2xl font-semibold leading-snug">{p.name}</h2>
                    <p className="text-sm text-muted-foreground">{p.description}</p>
                    <div className="flex items-center justify-between gap-3 pt-1">
                      <span className="text-xl font-bold tabular-nums">{formatPrice(p.price)}</span>
                      <StockBadge inStock={p.in_stock} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex items-baseline justify-between rounded-lg border border-border bg-secondary/60 p-5">
              <span className="text-sm text-muted-foreground">
                Total estimated value ({saved.length} {saved.length === 1 ? "item" : "items"})
              </span>
              <span className="text-2xl font-bold tabular-nums" data-testid="shared-wishlist-total">
                {formatPrice(wishlistTotal(saved))}
              </span>
            </div>
            {missing > 0 && (
              <p className="mt-4 text-sm text-muted-foreground">
                {missing} {missing === 1 ? "item is" : "items are"} no longer in the store and not
                shown.
              </p>
            )}
          </>
        )}
      </main>
    </div>
  );
}
