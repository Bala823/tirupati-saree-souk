import { Award, Sparkles } from "lucide-react";

import { formatPrice, isNewProduct, type Product } from "@/lib/catalog";

import { ProductImage, StockBadge, WhatsAppInquiry, WishlistButton } from "./product-bits";

export function ProductCard({
  product,
  saved,
  bestSeller,
  onToggleWishlist,
  onOpen,
}: {
  product: Product;
  saved: boolean;
  bestSeller?: boolean;
  onToggleWishlist: () => void;
  onOpen: () => void;
}) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-border bg-card shadow-soft">
      <div className="relative">
        <button
          type="button"
          onClick={onOpen}
          className="block w-full cursor-pointer overflow-hidden focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={`View details of ${product.name}`}
        >
          <ProductImage
            product={product}
            className="transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </button>
        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          <span className="rounded-full bg-card/95 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-primary">
            {product.category}
          </span>
          {bestSeller && (
            <span className="inline-flex items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-gold-foreground shadow-sm">
              <Award className="size-3" aria-hidden />
              Best Seller
            </span>
          )}
          {product.featured && (
            <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-primary-foreground shadow-sm">
              <Sparkles className="size-3" aria-hidden />
              Featured
            </span>
          )}
          {isNewProduct(product.created_at) && (
            <span className="rounded-full bg-success px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-white shadow-sm">
              New
            </span>
          )}
        </div>
        <WishlistButton
          saved={saved}
          onToggle={onToggleWishlist}
          name={product.name}
          className="absolute right-3 top-3"
        />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="min-w-0">
          <h3 className="text-xl font-semibold leading-snug">
            <button
              type="button"
              onClick={onOpen}
              className="cursor-pointer text-left hover:text-primary focus-visible:outline-hidden focus-visible:underline"
            >
              {product.name}
            </button>
          </h3>
          <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
            {product.description}
          </p>
        </div>
        <div className="mt-auto flex items-center justify-between gap-3">
          <p className="text-lg font-bold tabular-nums text-foreground">
            {formatPrice(product.price)}
          </p>
          <StockBadge inStock={product.in_stock} />
        </div>
        <WhatsAppInquiry product={product} />
      </div>
    </article>
  );
}
