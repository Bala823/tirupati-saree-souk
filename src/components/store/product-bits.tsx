import { Link } from "@tanstack/react-router";
import { Heart, ImageOff, Link2, MessageCircle, X, ZoomIn } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import {
  coverImage,
  formatPrice,
  inquiryMessage,
  productImageUrl,
  whatsappLink,
  wishlistSharePath,
  type Product,
} from "@/lib/catalog";
import { recordInquiry } from "@/lib/products.functions";

function NoPhoto({ name, className }: { name: string; className?: string | undefined }) {
  return (
    <div
      className={cn(
        "flex aspect-[3/4] w-full items-center justify-center bg-muted text-muted-foreground",
        className,
      )}
    >
      <ImageOff className="size-8" aria-hidden />
      <span className="sr-only">No photo for {name}</span>
    </div>
  );
}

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

/** A single cover thumbnail (product cards, lists, wishlist). */
export function ProductImage({
  product,
  className,
  eager,
}: {
  product: Pick<Product, "name" | "images">;
  className?: string;
  eager?: boolean;
}) {
  const src = productImageUrl(coverImage(product));
  if (!src) return <NoPhoto name={product.name} className={className} />;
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

/** Fullscreen photo viewer: tap/click to toggle zoom; pinch-zoom works on touch; Esc/✕ to close. */
function Lightbox({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) {
  const [zoomed, setZoomed] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${alt} — full size`}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="absolute right-4 top-4 z-10 inline-flex size-10 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-white"
      >
        <X className="size-5" aria-hidden />
      </button>
      <div
        className="flex max-h-full max-w-full overflow-auto p-3"
        style={{ touchAction: "pinch-zoom" }}
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={src}
          alt={alt}
          onClick={() => setZoomed((z) => !z)}
          className={cn(
            "mx-auto my-auto select-none",
            zoomed
              ? "h-auto w-[180%] max-w-none cursor-zoom-out"
              : "max-h-[92vh] max-w-[96vw] cursor-zoom-in object-contain",
          )}
        />
      </div>
    </div>
  );
}

/** Full photo gallery for the product detail view: big image + thumbnails to switch views. */
export function ProductGallery({
  product,
  className,
}: {
  product: Pick<Product, "name" | "images">;
  className?: string;
}) {
  const [active, setActive] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const images = product.images;
  if (images.length === 0) return <NoPhoto name={product.name} className={className} />;

  const activeId = images[Math.min(active, images.length - 1)];
  const activeSrc = productImageUrl(activeId) ?? undefined;
  return (
    <div className={cn("flex flex-col bg-muted", className)}>
      <button
        type="button"
        onClick={() => setZoomOpen(true)}
        aria-label="Tap to zoom the photo"
        className="group relative block w-full flex-1 cursor-zoom-in overflow-hidden focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
      >
        <img
          src={activeSrc}
          alt={product.name}
          width={900}
          height={1200}
          className="aspect-[3/4] w-full bg-muted object-cover"
        />
        <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-1 text-[11px] font-medium text-white opacity-90">
          <ZoomIn className="size-3.5" aria-hidden />
          Zoom
        </span>
      </button>
      {zoomOpen && activeSrc && (
        <Lightbox src={activeSrc} alt={product.name} onClose={() => setZoomOpen(false)} />
      )}
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto p-2">
          {images.map((id, i) => (
            <button
              key={id}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`View photo ${i + 1} of ${images.length}`}
              aria-current={i === active}
              className={cn(
                "size-14 shrink-0 cursor-pointer overflow-hidden rounded-md border-2 transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                i === active ? "border-primary" : "border-transparent opacity-70 hover:opacity-100",
              )}
            >
              <img
                src={productImageUrl(id) ?? undefined}
                alt=""
                className="size-full object-cover"
                loading="lazy"
              />
            </button>
          ))}
        </div>
      )}
    </div>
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

/** Copies a direct link to the product's page, to paste into WhatsApp/anywhere. */
export function ShareLinkButton({ productId, className }: { productId: string; className?: string }) {
  const origin = useSiteOrigin();
  const copy = async () => {
    const url = `${origin ?? ""}/product/${productId}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied — paste it into WhatsApp");
    } catch {
      toast.error("Couldn't copy the link. Please copy it from the address bar.");
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      aria-label="Copy a link to this product"
      className={cn(
        "inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      <Link2 className="size-4" aria-hidden />
      Copy link
    </button>
  );
}

/** "You may also like" — a compact grid of other products, each linking to its own page. */
export function RelatedProducts({
  products,
  title = "You may also like",
}: {
  products: Product[];
  title?: string;
}) {
  if (products.length === 0) return null;
  return (
    <section className="mt-14 border-t border-border pt-10">
      <h2 className="font-display text-2xl font-semibold sm:text-3xl">{title}</h2>
      <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
        {products.map((p) => (
          <Link
            key={p.id}
            to="/product/$id"
            params={{ id: p.id }}
            className="group flex flex-col overflow-hidden rounded-lg border border-border bg-card shadow-soft transition-shadow hover:shadow-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ProductImage
              product={p}
              className="transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <div className="flex flex-1 flex-col gap-1 p-3">
              <h3 className="line-clamp-2 text-sm font-semibold leading-snug group-hover:text-primary">
                {p.name}
              </h3>
              <p className="mt-auto pt-1 text-sm font-bold tabular-nums text-foreground">
                {formatPrice(p.price)}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function WhatsAppInquiry({
  product,
  className,
}: {
  product: Pick<Product, "id" | "name" | "price">;
  className?: string;
}) {
  const origin = useSiteOrigin();
  const photoLink = origin ? `${origin}${wishlistSharePath([product.id])}` : undefined;
  return (
    <a
      href={whatsappLink(inquiryMessage(product, photoLink))}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => {
        // Popularity counter — best effort, never block opening WhatsApp.
        void recordInquiry({ data: { id: product.id } }).catch(() => {});
      }}
      className={cn(
        "inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      <MessageCircle className="size-4" aria-hidden />
      Inquire on WhatsApp
    </a>
  );
}
