import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  MessageCircle,
  Pencil,
  Plus,
  Printer,
  Search,
  Star,
  Tags,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AdminDashboard, type StatusFilter } from "@/components/admin/dashboard";
import { ChangePasswordDialog } from "@/components/admin/change-password-dialog";
import { ManageCategoriesDialog } from "@/components/admin/manage-categories-dialog";
import { ProductImage } from "@/components/store/product-bits";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { authClient } from "@/lib/auth-client";
import { compressImage } from "@/lib/compress-image";
import {
  getAdminStatus,
  getAllProducts,
  saveProduct,
  updateProductFields,
  duplicateProduct as duplicateProductFn,
  deleteProduct as deleteProductFn,
  bulkAction as bulkActionFn,
  type BulkAction,
} from "@/lib/admin.functions";
import { downloadProductsCsv, printPriceList } from "@/lib/admin-export";
import {
  CATEGORIES,
  STORE,
  formatPrice,
  productImageUrl,
  type Product,
} from "@/lib/catalog";
import { categoriesQueryOptions } from "@/lib/products.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Admin | Srivalli Textiles" },
      { name: "description", content: "Manage Srivalli Textiles products, prices and stock." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Admin | Srivalli Textiles" },
      { property: "og:description", content: "Manage Srivalli Textiles products, prices and stock." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminPage,
});

function errorText(err: unknown) {
  return err instanceof Error ? err.message : "Something went wrong. Please try again.";
}

const STATUS_LABEL: Record<Exclude<StatusFilter, "all">, string> = {
  out_of_stock: "Out of stock",
  drafts: "Drafts",
  inquiries: "With WhatsApp inquiries",
};

function AdminPage() {
  const { userId, userEmail } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<string | null>(null);
  const [status, setStatus] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [manageCatsOpen, setManageCatsOpen] = useState(false);
  const [changePwOpen, setChangePwOpen] = useState(false);

  const adminQuery = useQuery({
    queryKey: ["is-admin", userId],
    queryFn: () => getAdminStatus(),
  });

  const productsQuery = useQuery({
    queryKey: ["admin-products"],
    queryFn: () => getAllProducts(),
    enabled: adminQuery.data === true,
  });

  const categoriesQuery = useQuery({
    ...categoriesQueryOptions,
    enabled: adminQuery.data === true,
  });
  const categoryList = categoriesQuery.data ?? [...CATEGORIES];

  const refresh = async () => {
    // Refresh the admin view (incl. drafts), the public catalog cache, and the category list.
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin-products"] }),
      queryClient.invalidateQueries({ queryKey: ["products"] }),
      queryClient.invalidateQueries({ queryKey: ["categories"] }),
    ]);
  };

  // Dashboard tiles pick a status view. Tiles show global counts, so clear the category tab
  // and search first; clicking the active tile again (except "Products") goes back to all.
  const selectStatus = (s: StatusFilter) => {
    setFilter(null);
    setSearch("");
    setStatus((cur) => (s !== "all" && cur === s ? "all" : s));
  };

  const clearSelection = () => setSelected(new Set());
  const toggleSelect = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const bulk = useMutation({
    mutationFn: (action: BulkAction) => bulkActionFn({ data: { ids: [...selected], action } }),
    onSuccess: async (_d, action) => {
      toast.success(
        action === "delete"
          ? "Selected products deleted"
          : action === "out_of_stock"
            ? "Marked Out of Stock"
            : action === "in_stock"
              ? "Marked In Stock"
              : action === "unpublish"
                ? "Hidden from the store"
                : "Published to the store",
      );
      clearSelection();
      await refresh();
    },
    onError: (err) => toast.error(errorText(err)),
  });

  const duplicateMutation = useMutation({
    mutationFn: (product: Product) => duplicateProductFn({ data: { id: product.id } }),
    onSuccess: async () => {
      toast.success("Copy created as a draft — edit and publish when ready");
      await refresh();
    },
    onError: (err) => toast.error(errorText(err)),
  });

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await authClient.signOut();
    await navigate({ to: "/auth", replace: true });
  };

  const deleteMutation = useMutation({
    mutationFn: (product: Product) => deleteProductFn({ data: { id: product.id } }),
    onSuccess: async () => {
      toast.success("Product removed");
      setDeleting(null);
      await refresh();
    },
    onError: (err) => toast.error(errorText(err)),
  });

  // All hooks must run on every render — keep this useMemo above the early returns below,
  // otherwise the first render (while access is loading) calls fewer hooks than later ones
  // and React throws "Rendered more hooks than during the previous render".
  const products = productsQuery.data ?? [];
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter(
      (p) =>
        (!filter || p.category === filter) &&
        (status === "all" ||
          (status === "out_of_stock" && !p.in_stock) ||
          (status === "drafts" && !p.published) ||
          (status === "inquiries" && p.inquiry_count > 0)) &&
        (!q ||
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)),
    );
    // When viewing inquiries, show the most-inquired first.
    return status === "inquiries"
      ? [...list].sort((a, b) => b.inquiry_count - a.inquiry_count)
      : list;
  }, [products, filter, status, search]);

  const header = (
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="min-w-0">
          <p className="font-display text-3xl font-bold leading-none text-primary">
            Srivalli Textiles
          </p>
          <p className="mt-1 truncate text-xs text-muted-foreground">Admin · {userEmail}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline">
            <Link to="/">
              <ExternalLink aria-hidden />
              View Live Store
            </Link>
          </Button>
          <Button variant="ghost" onClick={() => void signOut()}>
            <LogOut aria-hidden />
            Logout
          </Button>
        </div>
      </div>
    </header>
  );

  if (adminQuery.isPending) {
    return (
      <div className="min-h-screen bg-background">
        {header}
        <p className="p-10 text-center text-sm text-muted-foreground">Checking access…</p>
      </div>
    );
  }

  if (adminQuery.data !== true) {
    return (
      <div className="min-h-screen bg-background">
        {header}
        <div className="mx-auto max-w-md px-4 py-20 text-center">
          <h1 className="text-3xl font-semibold">No admin access</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            This account cannot manage products. Sign in with the store's admin email instead.
          </p>
        </div>
      </div>
    );
  }

  const tabs: { label: string; value: string | null }[] = [
    { label: "All", value: null },
    ...categoryList.map((c) => ({ label: c, value: c })),
  ];
  const shownIds = shown.map((p) => p.id);
  const allShownSelected = shownIds.length > 0 && shownIds.every((id) => selected.has(id));
  const toggleSelectAll = () =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (allShownSelected) shownIds.forEach((id) => next.delete(id));
      else shownIds.forEach((id) => next.add(id));
      return next;
    });

  return (
    <div className="min-h-screen bg-background">
      {header}
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-4xl font-semibold">Products</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Change prices and stock here; customers see updates on the store straight away.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              className="h-10"
              onClick={() => setManageCatsOpen(true)}
              title="Add, rename or remove categories"
            >
              <Tags aria-hidden />
              Categories
            </Button>
            <Button
              variant="outline"
              className="h-10"
              onClick={() => downloadProductsCsv(shown)}
              title="Download the list as a CSV (opens in Excel / Sheets)"
            >
              <Download aria-hidden />
              Export CSV
            </Button>
            <Button
              variant="outline"
              className="h-10"
              onClick={() => {
                if (!printPriceList(shown)) toast.error("Please allow pop-ups to print the price list.");
              }}
              title="Open a printable price list (Save as PDF)"
            >
              <Printer aria-hidden />
              Print
            </Button>
            <Button
              variant="outline"
              className="h-10"
              onClick={() => setChangePwOpen(true)}
              title="Change the admin password"
            >
              <KeyRound aria-hidden />
              Password
            </Button>
            <Button
              className="h-10"
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus aria-hidden />
              Add New Product
            </Button>
          </div>
        </div>

        {productsQuery.data && (
          <AdminDashboard products={products} status={status} onSelectStatus={selectStatus} />
        )}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div role="tablist" aria-label="Filter by category" className="flex flex-wrap gap-2">
            {tabs.map((t) => (
              <button
                key={t.label}
                type="button"
                role="tab"
                aria-selected={filter === t.value}
                onClick={() => {
                  setFilter(t.value);
                  setStatus("all");
                }}
                className={cn(
                  "h-9 cursor-pointer rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                  filter === t.value
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card hover:border-primary hover:text-primary",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products…"
              aria-label="Search products"
              className="h-9 pl-9 pr-9"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 inline-flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <X className="size-4" aria-hidden />
              </button>
            )}
          </div>
        </div>

        {status !== "all" && (
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted-foreground">Showing</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 font-semibold text-primary">
              {STATUS_LABEL[status]} ({shown.length})
            </span>
            <button
              type="button"
              onClick={() => selectStatus("all")}
              className="cursor-pointer text-muted-foreground underline underline-offset-2 hover:text-foreground"
            >
              Show all products
            </button>
          </div>
        )}

        {shown.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-border bg-card px-3 py-2 text-sm">
            <label className="inline-flex cursor-pointer items-center gap-2 font-medium">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={allShownSelected}
                onChange={toggleSelectAll}
                aria-label="Select all shown products"
              />
              {selected.size > 0 ? `${selected.size} selected` : "Select all"}
            </label>
            {selected.size > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-muted-foreground" aria-hidden>·</span>
                <Button size="sm" variant="outline" className="h-8" disabled={bulk.isPending} onClick={() => bulk.mutate("in_stock")}>
                  In Stock
                </Button>
                <Button size="sm" variant="outline" className="h-8" disabled={bulk.isPending} onClick={() => bulk.mutate("out_of_stock")}>
                  Out of Stock
                </Button>
                <Button size="sm" variant="outline" className="h-8" disabled={bulk.isPending} onClick={() => bulk.mutate("publish")}>
                  Publish
                </Button>
                <Button size="sm" variant="outline" className="h-8" disabled={bulk.isPending} onClick={() => bulk.mutate("unpublish")}>
                  Hide
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 text-destructive hover:text-destructive"
                  disabled={bulk.isPending}
                  onClick={() => setBulkDeleteOpen(true)}
                >
                  Delete
                </Button>
                <button
                  type="button"
                  onClick={clearSelection}
                  className="cursor-pointer text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
                >
                  Clear
                </button>
              </div>
            )}
          </div>
        )}

        {productsQuery.isPending ? (
          <p className="py-16 text-center text-sm text-muted-foreground">Loading products…</p>
        ) : productsQuery.isError ? (
          <p className="py-16 text-center text-sm text-destructive">
            Could not load products. Please refresh the page.
          </p>
        ) : shown.length === 0 ? (
          <p className="py-16 text-center text-sm text-muted-foreground">
            {search.trim()
              ? `No products match "${search.trim()}".`
              : status !== "all"
                ? `No products in “${STATUS_LABEL[status]}” right now.`
                : 'No products here yet. Use "Add New Product" to create one.'}
          </p>
        ) : (
          <ul className="mt-6 space-y-3">
            {shown.map((p) => (
              <ProductRow
                key={p.id}
                product={p}
                selected={selected.has(p.id)}
                onToggleSelect={() => toggleSelect(p.id)}
                onChanged={refresh}
                onEdit={() => {
                  setEditing(p);
                  setFormOpen(true);
                }}
                onDuplicate={() => duplicateMutation.mutate(p)}
                duplicating={duplicateMutation.isPending}
                onDelete={() => setDeleting(p)}
              />
            ))}
          </ul>
        )}
      </main>

      <ProductFormDialog
        open={formOpen}
        product={editing}
        categories={categoryList}
        onOpenChange={setFormOpen}
        onSaved={refresh}
      />

      <AlertDialog open={deleting !== null} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              It will disappear from the store and from customers' wishlists. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteMutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (deleting) deleteMutation.mutate(deleting);
              }}
            >
              {deleteMutation.isPending ? "Deleting…" : "Delete product"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {selected.size} selected {selected.size === 1 ? "product" : "products"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              They will disappear from the store and from customers' wishlists. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={bulk.isPending}
              onClick={(e) => {
                e.preventDefault();
                bulk.mutate("delete", { onSuccess: () => setBulkDeleteOpen(false) });
              }}
            >
              {bulk.isPending ? "Deleting…" : "Delete products"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ManageCategoriesDialog
        open={manageCatsOpen}
        onOpenChange={setManageCatsOpen}
        categories={categoryList}
        onChanged={refresh}
      />

      <ChangePasswordDialog open={changePwOpen} onOpenChange={setChangePwOpen} />
    </div>
  );
}

function ProductRow({
  product,
  selected,
  onToggleSelect,
  onChanged,
  onEdit,
  onDuplicate,
  duplicating,
  onDelete,
}: {
  product: Product;
  selected: boolean;
  onToggleSelect: () => void;
  onChanged: () => Promise<void>;
  onEdit: () => void;
  onDuplicate: () => void;
  duplicating: boolean;
  onDelete: () => void;
}) {
  const [price, setPrice] = useState(String(product.price));
  useEffect(() => setPrice(String(product.price)), [product.price]);

  const update = useMutation({
    mutationFn: async (patch: { price?: number; in_stock?: boolean; published?: boolean }) => {
      await updateProductFields({ data: { id: product.id, ...patch } });
      return patch;
    },
    onSuccess: async (patch) => {
      toast.success(
        patch.price !== undefined
          ? `Price updated to ${formatPrice(patch.price)}`
          : patch.published !== undefined
            ? patch.published
              ? "Product is now live on the store"
              : "Hidden from the store (draft)"
            : patch.in_stock
              ? "Marked In Stock"
              : "Marked Out of Stock",
      );
      await onChanged();
    },
    onError: (err) => toast.error(errorText(err)),
  });

  const parsed = Number(price);
  const priceValid = price.trim() !== "" && Number.isInteger(parsed) && parsed >= 0;
  const priceChanged = priceValid && parsed !== product.price;

  return (
    <li
      className={cn(
        "grid grid-cols-[auto_minmax(0,1fr)] gap-4 rounded-lg border border-border bg-card p-4 lg:grid-cols-[auto_minmax(0,1fr)_auto_auto_auto] lg:items-center",
        !product.published && "border-dashed opacity-80",
        selected && "border-primary ring-1 ring-primary",
      )}
    >
      <div className="flex shrink-0 items-start gap-3">
        <label className="flex cursor-pointer items-center pt-1">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            checked={selected}
            onChange={onToggleSelect}
            aria-label={`Select ${product.name}`}
          />
        </label>
        <ProductImage product={product} className="w-16 rounded-md" />
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate font-display text-xl font-semibold">{product.name}</p>
          {!product.published && (
            <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Draft
            </span>
          )}
          {product.featured && (
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-primary">
              Featured
            </span>
          )}
        </div>
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
          {product.category}
        </p>
        <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">{product.description}</p>
        <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
          <MessageCircle className="size-3.5" aria-hidden />
          {product.inquiry_count} WhatsApp {product.inquiry_count === 1 ? "inquiry" : "inquiries"}
        </p>
      </div>
      <form
        className="col-span-2 flex items-center gap-2 lg:col-span-1"
        onSubmit={(e) => {
          e.preventDefault();
          if (priceChanged) update.mutate({ price: parsed });
        }}
      >
        <Label htmlFor={`price-${product.id}`} className="sr-only">
          Price of {product.name} in rupees
        </Label>
        <div className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
            ₹
          </span>
          <Input
            id={`price-${product.id}`}
            inputMode="numeric"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="h-10 w-28 pl-7 tabular-nums"
            aria-invalid={!priceValid}
          />
        </div>
        <Button type="submit" variant="secondary" className="h-10" disabled={!priceChanged || update.isPending}>
          Save price
        </Button>
      </form>
      <label className="col-span-2 flex cursor-pointer items-center gap-2 text-sm font-medium lg:col-span-1 lg:w-36">
        <Switch
          checked={product.in_stock}
          disabled={update.isPending}
          onCheckedChange={(v) => update.mutate({ in_stock: v })}
          aria-label={`${product.name} in stock`}
        />
        <span className={product.in_stock ? "text-success" : "text-soldout"}>
          {product.in_stock ? "In Stock" : "Out of Stock"}
        </span>
      </label>
      <div className="col-span-2 flex flex-wrap gap-2 lg:col-span-1">
        <Button variant="outline" size="sm" className="h-9" onClick={onEdit}>
          <Pencil aria-hidden />
          Edit
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="h-9"
          onClick={() => update.mutate({ published: !product.published })}
          disabled={update.isPending}
          title={product.published ? "Hide from the store (keep as draft)" : "Show on the store"}
        >
          {product.published ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
          {product.published ? "Hide" : "Publish"}
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="h-9"
          onClick={onDuplicate}
          disabled={duplicating}
          title="Create a draft copy to list a variant"
        >
          <Copy aria-hidden />
          Duplicate
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="h-9 text-destructive hover:text-destructive"
          onClick={onDelete}
        >
          <Trash2 aria-hidden />
          Delete
        </Button>
      </div>
    </li>
  );
}

function ProductFormDialog({
  open,
  product,
  categories,
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  product: Product | null;
  categories: string[];
  onOpenChange: (open: boolean) => void;
  onSaved: () => Promise<void>;
}) {
  const fallbackCategory = categories[0] ?? "Sarees";
  const [name, setName] = useState("");
  const [category, setCategory] = useState(fallbackCategory);
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [inStock, setInStock] = useState(true);
  const [featured, setFeatured] = useState(false);
  const [published, setPublished] = useState(true);
  const [watermark, setWatermark] = useState(true);
  const [files, setFiles] = useState<File[]>([]);
  // Existing photos kept, in the admin's chosen display order (index 0 = cover).
  const [order, setOrder] = useState<string[]>([]);
  // Existing photos the admin chose to delete on save.
  const [removeIds, setRemoveIds] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    setName(product?.name ?? "");
    setCategory(product?.category ?? fallbackCategory);
    setPrice(product ? String(product.price) : "");
    setDescription(product?.description ?? "");
    setInStock(product?.in_stock ?? true);
    setFeatured(product?.featured ?? false);
    setPublished(product?.published ?? true);
    setWatermark(true);
    setFiles([]);
    setOrder(product?.images ?? []);
    setRemoveIds([]);
  }, [open, product]);

  const moveImage = (index: number, dir: -1 | 1) => {
    setOrder((prev) => {
      const target = index + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const a = next[index] as string;
      next[index] = next[target] as string;
      next[target] = a;
      return next;
    });
  };
  const removeImage = (id: string) => {
    setOrder((prev) => prev.filter((x) => x !== id));
    setRemoveIds((prev) => [...prev, id]);
  };

  const save = useMutation({
    mutationFn: async () => {
      const amount = Number(price);
      if (!name.trim()) throw new Error("Please enter a product name.");
      if (price.trim() === "" || !Number.isInteger(amount) || amount < 0) {
        throw new Error("Please enter the price in whole rupees.");
      }
      if (files.some((f) => f.size > 5 * 1024 * 1024)) throw new Error("Each photo must be under 5 MB.");
      const fd = new FormData();
      if (product) fd.set("id", product.id);
      fd.set("name", name.trim());
      fd.set("category", category);
      fd.set("price", String(amount));
      fd.set("description", description.trim());
      fd.set("in_stock", String(inStock));
      fd.set("featured", String(featured));
      fd.set("published", String(published));
      fd.set("remove_image_ids", removeIds.join(","));
      fd.set("image_order", order.join(","));
      for (const file of files) {
        // Shrink each photo in the browser before upload so stored bytes stay small.
        const compressed = await compressImage(file, {
          watermark: watermark ? STORE.name : undefined,
        });
        fd.append("image", compressed, compressed.name);
      }
      await saveProduct({ data: fd });
    },
    onSuccess: async () => {
      toast.success(product ? "Product updated" : "Product added");
      onOpenChange(false);
      await onSaved();
    },
    onError: (err) => toast.error(errorText(err)),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            {product ? "Edit Product" : "Add New Product"}
          </DialogTitle>
          <DialogDescription>
            {product
              ? "Add more photos for extra views, or remove any. Leave photos empty to keep the current ones."
              : "Fill in the details customers will see on the store. You can add several photos."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="product-image">Product photos (you can choose more than one)</Label>
            {order.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs text-muted-foreground">
                  Use the arrows to reorder. The first photo (★ Cover) is the one customers see first.
                </p>
                <div className="flex flex-wrap gap-2">
                  {order.map((id, i) => (
                    <div key={id} className="w-24">
                      <div className="relative aspect-square overflow-hidden rounded-md border border-border">
                        <img src={productImageUrl(id) ?? undefined} alt="" className="size-full object-cover" />
                        {i === 0 && (
                          <span className="absolute left-0 top-0 inline-flex items-center gap-0.5 bg-primary/90 px-1 py-0.5 text-[10px] font-semibold text-primary-foreground">
                            <Star className="size-2.5" aria-hidden />
                            Cover
                          </span>
                        )}
                        <button
                          type="button"
                          aria-label="Remove this photo"
                          onClick={() => removeImage(id)}
                          className="absolute right-0.5 top-0.5 inline-flex size-5 cursor-pointer items-center justify-center rounded-full bg-background/90 text-soldout shadow-sm hover:bg-background"
                        >
                          <Trash2 className="size-3" aria-hidden />
                        </button>
                      </div>
                      <div className="mt-1 flex items-center justify-center gap-1">
                        <button
                          type="button"
                          aria-label="Move left"
                          disabled={i === 0}
                          onClick={() => moveImage(i, -1)}
                          className="inline-flex size-6 items-center justify-center rounded border border-border text-muted-foreground hover:text-primary disabled:cursor-default disabled:opacity-40"
                        >
                          <ChevronLeft className="size-4" aria-hidden />
                        </button>
                        <button
                          type="button"
                          aria-label="Make cover photo"
                          disabled={i === 0}
                          onClick={() =>
                            setOrder((prev) => {
                              const next = [...prev];
                              const [moved] = next.splice(i, 1);
                              if (moved) next.unshift(moved);
                              return next;
                            })
                          }
                          title="Make this the cover photo"
                          className="inline-flex size-6 items-center justify-center rounded border border-border text-muted-foreground hover:text-primary disabled:cursor-default disabled:opacity-40"
                        >
                          <Star className="size-3.5" aria-hidden />
                        </button>
                        <button
                          type="button"
                          aria-label="Move right"
                          disabled={i === order.length - 1}
                          onClick={() => moveImage(i, 1)}
                          className="inline-flex size-6 items-center justify-center rounded border border-border text-muted-foreground hover:text-primary disabled:cursor-default disabled:opacity-40"
                        >
                          <ChevronRight className="size-4" aria-hidden />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <Input
              id="product-image"
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
            />
            {files.length > 0 && (
              <p className="text-xs text-muted-foreground">
                {files.length} new photo{files.length > 1 ? "s" : ""} will be added
                {order.length > 0 ? " after the current ones" : "; the first is the cover"}.
              </p>
            )}
            <label className="flex cursor-pointer items-center gap-3 pt-1 text-sm font-medium">
              <Switch checked={watermark} onCheckedChange={setWatermark} />
              <span>
                Add “{STORE.name}” watermark to new photos
                <span className="block text-xs font-normal text-muted-foreground">
                  Protects your photos from being reused. Applies only to photos you add now.
                </span>
              </span>
            </label>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="product-name">Product name</Label>
            <Input
              id="product-name"
              required
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="product-category">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger id="product-category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="product-price">Price (₹)</Label>
              <Input
                id="product-price"
                inputMode="numeric"
                required
                placeholder="2450"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="tabular-nums"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="product-description">Fabric / product description</Label>
            <Textarea
              id="product-description"
              rows={3}
              maxLength={500}
              placeholder="Weave, length, blouse piece details…"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-x-8 gap-y-3">
            <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
              <Switch checked={inStock} onCheckedChange={setInStock} />
              {inStock ? "In Stock" : "Out of Stock"}
            </label>
            <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
              <Switch checked={featured} onCheckedChange={setFeatured} />
              Featured {featured ? "(shown with a badge)" : ""}
            </label>
            <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
              <Switch checked={published} onCheckedChange={setPublished} />
              {published ? "Published (live on store)" : "Draft (hidden from store)"}
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? "Saving…" : product ? "Save changes" : "Add product"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
