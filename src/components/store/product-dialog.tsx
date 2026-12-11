import { ImageOff } from "lucide-react";
import { useState } from "react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  STORE,
  formatPrice,
  productImageUrl,
  productPhotos,
  type Product,
  type StoreInfo,
} from "@/lib/catalog";
import { cn } from "@/lib/utils";

import { InStoreNotice } from "./site-chrome";
import { ProductImage, StockBadge, WhatsAppInquiry, WishlistButton } from "./product-bits";

function GalleryThumbnail({
  path,
  index,
  total,
  active,
  onSelect,
}: {
  path: string;
  index: number;
  total: number;
  active: boolean;
  onSelect: () => void;
}) {
  const url = productImageUrl(path);
  const [failed, setFailed] = useState(false);

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={`Show photo ${index + 1} of ${total}`}
      aria-pressed={active}
      className={cn(
        "flex size-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-md border-2 bg-card focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
        active ? "border-primary" : "border-transparent opacity-75 hover:opacity-100",
      )}
    >
      {url && !failed ? (
        <img
          src={url}
          alt=""
          width={64}
          height={64}
          loading="lazy"
          onError={() => setFailed(true)}
          className="size-full object-cover"
        />
      ) : (
        <ImageOff className="size-4 text-muted-foreground" aria-hidden />
      )}
    </button>
  );
}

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
            <GalleryThumbnail
              key={path}
              path={path}
              index={i}
              total={photos.length}
              active={i === index}
              onSelect={() => setIndex(i)}
            />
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
  store = STORE,
}: {
  product: Product | null;
  saved: boolean;
  onToggleWishlist: () => void;
  onClose: () => void;
  store?: StoreInfo;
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
              <InStoreNotice store={store} />
              <div className="mt-auto flex items-center gap-3 pt-2">
                <WhatsAppInquiry
                  product={product}
                  label="Inquire / Reserve on WhatsApp"
                  whatsappBase={store.whatsappBase}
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
