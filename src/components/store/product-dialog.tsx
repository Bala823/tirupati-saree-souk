import { useState } from "react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { formatPrice, productImageUrl, productPhotos, type Product } from "@/lib/catalog";
import { cn } from "@/lib/utils";

import { InStoreNotice } from "./site-chrome";
import { ProductImage, StockBadge, WhatsAppInquiry, WishlistButton } from "./product-bits";

function Gallery({ product }: { product: Product }) {
  const photos = productPhotos(product);
  const [index, setIndex] = useState(0);
  const current = photos[index] ?? photos[0] ?? null;
  return (
    <div className="flex flex-col bg-muted">
      <ProductImage
        product={{ name: product.name, image_path: current }}
        eager
        className="sm:aspect-auto sm:min-h-[26rem] sm:flex-1"
      />
      {photos.length > 1 && (
        <div className="flex gap-2 overflow-x-auto p-3" aria-label="More photos">
          {photos.map((path, i) => (
            <button
              key={path}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Show photo ${i + 1} of ${photos.length}`}
              aria-pressed={i === index}
              className={cn(
                "size-16 shrink-0 cursor-pointer overflow-hidden rounded-md border-2 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                i === index ? "border-primary" : "border-transparent opacity-75 hover:opacity-100",
              )}
            >
              <img
                src={productImageUrl(path) ?? undefined}
                alt=""
                width={64}
                height={64}
                loading="lazy"
                className="size-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProductDialog({
  product,
  saved,
  onToggleWishlist,
  onClose,
}: {
  product: Product | null;
  saved: boolean;
  onToggleWishlist: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog open={product !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-4xl gap-0 overflow-y-auto p-0 sm:max-w-4xl">
        {product && (
          <div className="grid sm:grid-cols-2">
            <Gallery key={product.id} product={product} />
            <div className="flex flex-col gap-4 p-6 sm:p-8">
              <span className="text-xs font-semibold uppercase tracking-widest text-gold-foreground/70">
                {product.category}
              </span>
              <DialogTitle className="font-display text-3xl font-semibold leading-tight sm:text-4xl">
                {product.name}
              </DialogTitle>
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-3xl font-bold tabular-nums text-primary">
                  {formatPrice(product.price)}
                </p>
                <StockBadge inStock={product.in_stock} />
              </div>
              <DialogDescription className="whitespace-pre-line text-base leading-relaxed text-muted-foreground">
                {product.description || "Ask us on WhatsApp for fabric and size details."}
              </DialogDescription>
              <InStoreNotice />
              <div className="mt-auto flex items-center gap-3 pt-2">
                <WhatsAppInquiry
                  product={product}
                  label="Inquire / Reserve on WhatsApp"
                  className="h-12 text-base"
                />
                <WishlistButton
                  saved={saved}
                  onToggle={onToggleWishlist}
                  name={product.name}
                  className="size-12 shrink-0"
                />
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
