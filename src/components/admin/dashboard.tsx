import { Boxes, MessageCircle, PackageX, PencilRuler } from "lucide-react";

import { formatPrice, type Product } from "@/lib/catalog";
import { cn } from "@/lib/utils";

/** Which subset of products the list below is showing. "all" = everything. */
export type StatusFilter = "all" | "out_of_stock" | "drafts" | "inquiries";

function Tile({
  icon,
  label,
  value,
  tone,
  active,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  tone?: "default" | "warn";
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      title={`Show ${label.toLowerCase()}`}
      className={cn(
        "cursor-pointer rounded-lg border bg-card p-4 text-left transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
        active ? "border-primary ring-1 ring-primary" : "border-border hover:border-primary/60",
      )}
    >
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        <span className={tone === "warn" ? "text-soldout" : "text-primary"}>{icon}</span>
        {label}
      </div>
      <p className="mt-2 text-3xl font-bold tabular-nums">{value}</p>
    </button>
  );
}

/** One-glance overview of the catalog for the admin. Tiles filter the list below. */
export function AdminDashboard({
  products,
  status,
  onSelectStatus,
}: {
  products: Product[];
  status: StatusFilter;
  onSelectStatus: (s: StatusFilter) => void;
}) {
  const total = products.length;
  const outOfStock = products.filter((p) => !p.in_stock).length;
  const drafts = products.filter((p) => !p.published).length;
  const totalInquiries = products.reduce((sum, p) => sum + p.inquiry_count, 0);
  const topInquired = [...products]
    .filter((p) => p.inquiry_count > 0)
    .sort((a, b) => b.inquiry_count - a.inquiry_count)
    .slice(0, 5);

  return (
    <section aria-label="Overview" className="mt-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile
          icon={<Boxes className="size-4" aria-hidden />}
          label="Products"
          value={total}
          active={status === "all"}
          onClick={() => onSelectStatus("all")}
        />
        <Tile
          icon={<PackageX className="size-4" aria-hidden />}
          label="Out of stock"
          value={outOfStock}
          tone={outOfStock > 0 ? "warn" : "default"}
          active={status === "out_of_stock"}
          onClick={() => onSelectStatus("out_of_stock")}
        />
        <Tile
          icon={<PencilRuler className="size-4" aria-hidden />}
          label="Drafts"
          value={drafts}
          active={status === "drafts"}
          onClick={() => onSelectStatus("drafts")}
        />
        <Tile
          icon={<MessageCircle className="size-4" aria-hidden />}
          label="WhatsApp inquiries"
          value={totalInquiries}
          active={status === "inquiries"}
          onClick={() => onSelectStatus("inquiries")}
        />
      </div>

      <div className="mt-3 rounded-lg border border-border bg-card p-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <MessageCircle className="size-4 text-primary" aria-hidden />
          Most-inquired products
        </h2>
        {topInquired.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            No inquiries yet. Counts grow each time a customer taps “Inquire on WhatsApp”.
          </p>
        ) : (
          <ol className="mt-3 space-y-1.5">
            {topInquired.map((p, i) => (
              <li key={p.id} className="flex items-center justify-between gap-3 text-sm">
                <span className="min-w-0 truncate">
                  <span className="mr-2 font-semibold tabular-nums text-muted-foreground">{i + 1}.</span>
                  {p.name}
                  <span className="ml-2 text-xs text-muted-foreground">
                    {p.category} · {formatPrice(p.price)}
                  </span>
                </span>
                <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary tabular-nums">
                  {p.inquiry_count}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
