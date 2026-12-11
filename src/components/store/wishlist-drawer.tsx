import { Heart, MessageCircle, Trash2 } from "lucide-react";

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  STORE,
  formatPrice,
  whatsappLink,
  wishlistMessage,
  wishlistSharePath,
  wishlistTotal,
  type Product,
} from "@/lib/catalog";

import { ProductImage, StockBadge } from "./product-bits";

export function WishlistDrawer({
  open,
  onOpenChange,
  items,
  onRemove,
  whatsappBase = STORE.whatsappBase,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: Product[];
  onRemove: (id: string) => void;
  whatsappBase?: string;
}) {
  // The drawer's list only renders in the browser, once the saved items are known.
  const photosLink =
    typeof window === "undefined"
      ? undefined
      : `${window.location.origin}${wishlistSharePath(items.map((p) => p.id))}`;
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
        <SheetHeader className="border-b border-border p-5 text-left">
          <SheetTitle className="font-display text-2xl">Your Wishlist</SheetTitle>
          <SheetDescription>
            Saved on this device. Share it with us on WhatsApp or bring it to the store.
          </SheetDescription>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
            <Heart className="size-10 text-gold" aria-hidden />
            <p className="font-display text-xl font-semibold">Nothing saved yet</p>
            <p className="text-sm text-muted-foreground">
              Tap the heart on any product to keep it here.
            </p>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-border overflow-y-auto">
              {items.map((p) => (
                <li key={p.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-4 p-4">
                  <ProductImage product={p} className="w-20 shrink-0 rounded-md" />
                  <div className="min-w-0">
                    <p className="font-display text-lg font-semibold leading-snug">{p.name}</p>
                    <p className="mt-1 font-bold tabular-nums">{formatPrice(p.price)}</p>
                    <StockBadge inStock={p.in_stock} className="mt-2" />
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemove(p.id)}
                    aria-label={`Remove ${p.name} from wishlist`}
                    className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
            <div className="space-y-4 border-t border-border bg-secondary/60 p-5">
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-muted-foreground">
                  Total estimated value ({items.length} {items.length === 1 ? "item" : "items"})
                </span>
                <span className="text-xl font-bold tabular-nums" data-testid="wishlist-total">
                  {formatPrice(wishlistTotal(items))}
                </span>
              </div>
              <a
                href={whatsappLink(wishlistMessage(items, photosLink), whatsappBase)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                <MessageCircle className="size-4" aria-hidden />
                Share Wishlist on WhatsApp
              </a>
              <p className="text-center text-xs text-muted-foreground">
                The message includes a link that shows us the photos of your saved items.
              </p>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
