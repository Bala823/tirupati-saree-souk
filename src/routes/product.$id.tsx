import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";

import {
  ProductGallery,
  RelatedProducts,
  ShareLinkButton,
  StockBadge,
  WhatsAppInquiry,
  WishlistButton,
} from "@/components/store/product-bits";
import { ContactFooter, SiteHeader, StoreInfoBar } from "@/components/store/site-chrome";
import { WishlistDrawer } from "@/components/store/wishlist-drawer";
import { useWishlist } from "@/hooks/use-wishlist";
import { STORE, formatPrice, productImageUrl, relatedProducts } from "@/lib/catalog";
import { getSiteOrigin, productsQueryOptions } from "@/lib/products.functions";

export const Route = createFileRoute("/product/$id")({
  loader: async ({ context, params }) => {
    const products = await context.queryClient.ensureQueryData(productsQueryOptions);
    const product = products.find((p) => p.id === params.id);
    if (!product) throw notFound();
    const origin = await getSiteOrigin();
    return { product, origin };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { product, origin } = loaderData;
    const cover = product.images[0];
    const image = cover ? `${origin}${productImageUrl(cover)}` : undefined;
    const description = product.description || `${product.name} at ${STORE.name}, Tirupati.`;
    return {
      meta: [
        { title: `${product.name} | ${STORE.name}` },
        { name: "description", content: description },
        { property: "og:title", content: product.name },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        ...(image ? [{ property: "og:image", content: image }] : []),
        { name: "twitter:card", content: image ? "summary_large_image" : "summary" },
      ],
    };
  },
  component: ProductPage,
  notFoundComponent: ProductNotFound,
});

function ProductPage() {
  const { product, origin } = Route.useLoaderData();
  const { data: products } = useSuspenseQuery(productsQueryOptions);
  const wishlist = useWishlist();
  const [wishlistOpen, setWishlistOpen] = useState(false);

  // Prefer the live product (fresh price/stock) if it is still in the catalog.
  const current = products.find((p) => p.id === product.id) ?? product;
  const saved = products.filter((p) => wishlist.ids.includes(p.id));
  const isSaved = wishlist.ids.includes(current.id);
  const related = relatedProducts(products, current);

  // Product structured data (JSON-LD) so Google can show the photo, price and availability.
  const productLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: current.name,
    description: current.description || `${current.name} at ${STORE.name}, Tirupati.`,
    category: current.category,
    image: current.images.map((id) => `${origin}${productImageUrl(id)}`),
    brand: { "@type": "Brand", name: STORE.name },
    offers: {
      "@type": "Offer",
      price: current.price,
      priceCurrency: "INR",
      availability: current.in_stock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: `${origin}/product/${current.id}`,
      itemCondition: "https://schema.org/NewCondition",
    },
  };

  return (
    <div className="min-h-screen bg-background">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productLd) }} />
      <SiteHeader wishlistCount={saved.length} onOpenWishlist={() => setWishlistOpen(true)} />
      <StoreInfoBar />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <Link to="/" className="text-sm text-muted-foreground hover:text-primary hover:underline">
          ← Back to the store
        </Link>
        <div className="mt-6 grid gap-8 sm:grid-cols-2">
          <ProductGallery
            product={current}
            className="overflow-hidden rounded-lg border border-border"
          />
          <div className="flex flex-col gap-4">
            <span className="text-xs font-semibold uppercase tracking-widest text-gold-foreground/70">
              {current.category}
            </span>
            <h1 className="font-display text-3xl font-semibold leading-tight">{current.name}</h1>
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-2xl font-bold tabular-nums text-primary">
                {formatPrice(current.price)}
              </p>
              <StockBadge inStock={current.in_stock} />
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {current.description || "Ask us on WhatsApp for fabric and size details."}
            </p>
            <p className="border-l-2 border-gold pl-3 text-sm text-muted-foreground">
              Prices are for reference. Purchases are made at our Tirupati store.
            </p>
            <div className="mt-2 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <WhatsAppInquiry product={current} />
                <WishlistButton
                  saved={isSaved}
                  onToggle={() => wishlist.toggle(current.id)}
                  name={current.name}
                  className="shrink-0"
                />
              </div>
              <ShareLinkButton productId={current.id} className="w-full" />
            </div>
          </div>
        </div>
        <RelatedProducts products={related} />
      </main>
      <ContactFooter />
      <WishlistDrawer
        open={wishlistOpen}
        onOpenChange={setWishlistOpen}
        items={saved}
        onRemove={wishlist.remove}
      />
    </div>
  );
}

function ProductNotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-3xl font-semibold">Product not found</h1>
      <p className="text-sm text-muted-foreground">This item may have been removed from the store.</p>
      <Link
        to="/"
        className="inline-flex h-10 items-center rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground"
      >
        Back to the store
      </Link>
    </div>
  );
}
