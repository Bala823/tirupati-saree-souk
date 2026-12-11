import { formatPrice, type Product } from "@/lib/catalog";

import { ProductImage, StockBadge, WhatsAppInquiry, WishlistButton } from "./product-bits";

/** The whole card opens the product's details; the heart and WhatsApp button sit above that click area. */
export function ProductCard({
  product,
  saved,
  onToggleWishlist,
  onOpen,
  whatsappBase,
}: {
  product: Product;
  saved: boolean;
  onToggleWishlist: () => void;
  onOpen: () => void;
  whatsappBase?: string;
}) {
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-lg border border-border bg-card shadow-soft transition-shadow hover:shadow-md focus-within:ring-2 focus-within:ring-ring">
      <div className="relative overflow-hidden">
        <ProductImage
          product={product}
          className="transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <span className="absolute left-3 top-3 max-w-[calc(100%-5rem)] truncate rounded-full bg-card/95 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-primary">
          {product.category}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="min-w-0">
          <h3 className="text-xl font-semibold leading-snug">
            <button
              type="button"
              onClick={onOpen}
              aria-label={`View details of ${product.name}`}
              className="cursor-pointer text-left after:absolute after:inset-0 after:content-[''] group-hover:text-primary focus-visible:outline-hidden"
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
        <WhatsAppInquiry
          product={product}
          className="relative z-10"
          {...(whatsappBase ? { whatsappBase } : {})}
        />
      </div>
      <WishlistButton
        saved={saved}
        onToggle={onToggleWishlist}
        name={product.name}
        className="absolute right-3 top-3 z-10"
      />
    </article>
  );
}
