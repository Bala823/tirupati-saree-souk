import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { formatPrice, type Product } from "@/lib/catalog";

import { ProductGallery, ShareLinkButton, StockBadge, WhatsAppInquiry, WishlistButton } from "./product-bits";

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
      <DialogContent className="max-h-[92vh] max-w-3xl gap-0 overflow-y-auto p-0">
        {product && (
          <div className="grid sm:grid-cols-2">
            <ProductGallery product={product} className="sm:h-full" />
            <div className="flex flex-col gap-4 p-6">
              <span className="text-xs font-semibold uppercase tracking-widest text-gold-foreground/70">
                {product.category}
              </span>
              <DialogTitle className="font-display text-3xl font-semibold leading-tight">
                {product.name}
              </DialogTitle>
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-2xl font-bold tabular-nums text-primary">
                  {formatPrice(product.price)}
                </p>
                <StockBadge inStock={product.in_stock} />
              </div>
              <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
                {product.description || "Ask us on WhatsApp for fabric and size details."}
              </DialogDescription>
              <p className="border-l-2 border-gold pl-3 text-sm text-muted-foreground">
                Prices are for reference. Purchases are made at our Tirupati store.
              </p>
              <div className="mt-auto flex flex-col gap-3 pt-2">
                <div className="flex items-center gap-3">
                  <WhatsAppInquiry product={product} />
                  <WishlistButton
                    saved={saved}
                    onToggle={onToggleWishlist}
                    name={product.name}
                    className="shrink-0"
                  />
                </div>
                <ShareLinkButton productId={product.id} className="w-full" />
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
