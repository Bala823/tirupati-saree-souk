import { Heart, ImageOff, MessageCircle } from "lucide-react";
import { useSyncExternalStore } from "react";

import { cn } from "@/lib/utils";
import {
  inquiryMessage,
  productImageUrl,
  whatsappLink,
  wishlistSharePath,
  type Product,
} from "@/lib/catalog";

const noSubscription = () => () => {};

/** The site's address, known only in the browser; null while the server renders. */
function useSiteOrigin(): string | null {
  return useSyncExternalStore(
    noSubscription,
    () => window.location.origin,
    () => null,
  );
}

export function StockBadge({ inStock, className }: { inStock: boolean; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
        inStock ? "bg-success-soft text-success" : "bg-soldout-soft text-soldout",
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", inStock ? "bg-success" : "bg-soldout")} />
      {inStock ? "In Stock" : "Out of Stock"}
    </span>
  );
}

export function ProductImage({
  product,
  className,
  eager,
}: {
  product: Pick<Product, "name" | "image_path">;
  className?: string;
  eager?: boolean;
}) {
  const src = productImageUrl(product.image_path);
  if (!src) {
    return (
      <div
        className={cn(
          "flex aspect-[3/4] w-full items-center justify-center bg-muted text-muted-foreground",
          className,
        )}
      >
        <ImageOff className="size-8" aria-hidden />
        <span className="sr-only">No photo for {product.name}</span>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={product.name}
      width={900}
      height={1200}
      loading={eager ? "eager" : "lazy"}
      className={cn("aspect-[3/4] w-full bg-muted object-cover", className)}
    />
  );
}

export function WishlistButton({
  saved,
  onToggle,
  name,
  className,
}: {
  saved: boolean;
  onToggle: () => void;
  name: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`}
      className={cn(
        "inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-border bg-card/95 text-primary shadow-sm transition-colors hover:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      <Heart className={cn("size-5", saved && "fill-primary")} aria-hidden />
    </button>
  );
}

export function WhatsAppInquiry({
  product,
  className,
  label = "Inquire on WhatsApp",
}: {
  product: Pick<Product, "id" | "name" | "price">;
  className?: string;
  label?: string;
}) {
  const origin = useSiteOrigin();
  const photoLink = origin ? `${origin}${wishlistSharePath([product.id])}` : undefined;
  return (
    <a
      href={whatsappLink(inquiryMessage(product, photoLink))}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      <MessageCircle className="size-4" aria-hidden />
      {label}
    </a>
  );
}
