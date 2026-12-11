import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ExternalLink, LogOut, Pencil, Plus, Trash2, X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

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
import { supabase } from "@/integrations/supabase/client";
import { clearAdminUnlock } from "@/lib/admin-lock";
import { compressImage } from "@/lib/compress-image";
import {
  CATEGORIES,
  MAX_EXTRA_PHOTOS,
  formatPrice,
  isCategory,
  productImageUrl,
  type Category,
  type Product,
} from "@/lib/catalog";
import { cn } from "@/lib/utils";

const BUCKET = "product-images";
const ADMIN_PRODUCTS = ["admin-products"] as const;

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

async function uploadImage(original: File): Promise<string> {
  const file = await compressImage(original);
  const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `products/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { contentType: file.type, cacheControl: "86400" });
  if (error) throw error;
  return path;
}

async function removeImage(path: string | null) {
  if (path) await supabase.storage.from(BUCKET).remove([path]);
}

async function removeImages(paths: string[]) {
  if (paths.length > 0) await supabase.storage.from(BUCKET).remove(paths);
}

function AdminPage() {
  const { userId, userEmail } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<Category | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);

  const adminQuery = useQuery({
    queryKey: ["is-admin", userId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
      if (error) throw error;
      return data === true;
    },
  });

  const productsQuery = useQuery({
    queryKey: ADMIN_PRODUCTS,
    enabled: adminQuery.data === true,
    queryFn: async (): Promise<Product[]> => {
      const { data, error } = await supabase
        .from("products")
        .select("id, name, category, description, price, in_stock, image_path, extra_image_paths, created_at")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ADMIN_PRODUCTS }),
      queryClient.invalidateQueries({ queryKey: ["products"] }),
    ]);
  };

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    clearAdminUnlock();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  };

  const deleteMutation = useMutation({
    mutationFn: async (product: Product) => {
      const { error } = await supabase.from("products").delete().eq("id", product.id);
      if (error) throw error;
      await removeImage(product.image_path);
      await removeImages(product.extra_image_paths);
    },
    onSuccess: async () => {
      toast.success("Product removed");
      setDeleting(null);
      await refresh();
    },
    onError: (err) => toast.error(errorText(err)),
  });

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

  const products = productsQuery.data ?? [];
  const shown = filter ? products.filter((p) => p.category === filter) : products;
  const tabs: { label: string; value: Category | null }[] = [
    { label: "All", value: null },
    ...CATEGORIES.map((c) => ({ label: c, value: c })),
  ];

  return (
    <div className="min-h-screen bg-background">
      {header}
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-4xl font-semibold">Products</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Change prices and stock here; customers see updates on the store straight away.
            </p>
          </div>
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

        <div role="tablist" aria-label="Filter by category" className="mt-6 flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.label}
              type="button"
              role="tab"
              aria-selected={filter === t.value}
              onClick={() => setFilter(t.value)}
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

        {productsQuery.isPending ? (
          <p className="py-16 text-center text-sm text-muted-foreground">Loading products…</p>
        ) : productsQuery.isError ? (
          <p className="py-16 text-center text-sm text-destructive">
            Could not load products. Please refresh the page.
          </p>
        ) : shown.length === 0 ? (
          <p className="py-16 text-center text-sm text-muted-foreground">
            No products here yet. Use "Add New Product" to create one.
          </p>
        ) : (
          <ul className="mt-6 space-y-3">
            {shown.map((p) => (
              <ProductRow
                key={p.id}
                product={p}
                onChanged={refresh}
                onEdit={() => {
                  setEditing(p);
                  setFormOpen(true);
                }}
                onDelete={() => setDeleting(p)}
              />
            ))}
          </ul>
        )}
      </main>

      <ProductFormDialog
        open={formOpen}
        product={editing}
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
    </div>
  );
}

function ProductRow({
  product,
  onChanged,
  onEdit,
  onDelete,
}: {
  product: Product;
  onChanged: () => Promise<void>;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [price, setPrice] = useState(String(product.price));
  useEffect(() => setPrice(String(product.price)), [product.price]);

  const update = useMutation({
    mutationFn: async (patch: { price?: number; in_stock?: boolean }) => {
      const { error } = await supabase.from("products").update(patch).eq("id", product.id);
      if (error) throw error;
      return patch;
    },
    onSuccess: async (patch) => {
      toast.success(
        patch.price !== undefined
          ? `Price updated to ${formatPrice(patch.price)}`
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
    <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 rounded-lg border border-border bg-card p-4 lg:grid-cols-[auto_minmax(0,1fr)_auto_auto_auto] lg:items-center">
      <ProductImage product={product} className="w-16 shrink-0 rounded-md" />
      <div className="min-w-0">
        <p className="truncate font-display text-xl font-semibold">{product.name}</p>
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
          {product.category}
        </p>
        <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">{product.description}</p>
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
      <div className="col-span-2 flex gap-2 lg:col-span-1">
        <Button variant="outline" size="sm" className="h-9" onClick={onEdit}>
          <Pencil aria-hidden />
          Edit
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
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  product: Product | null;
  onOpenChange: (open: boolean) => void;
  onSaved: () => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<Category>("Sarees");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [inStock, setInStock] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [keptExtras, setKeptExtras] = useState<string[]>([]);
  const [extraFiles, setExtraFiles] = useState<File[]>([]);

  useEffect(() => {
    if (!open) return;
    setName(product?.name ?? "");
    setCategory(product && isCategory(product.category) ? product.category : "Sarees");
    setPrice(product ? String(product.price) : "");
    setDescription(product?.description ?? "");
    setInStock(product?.in_stock ?? true);
    setFile(null);
    setKeptExtras(product?.extra_image_paths ?? []);
    setExtraFiles([]);
  }, [open, product]);

  const save = useMutation({
    mutationFn: async () => {
      const amount = Number(price);
      if (!name.trim()) throw new Error("Please enter a product name.");
      if (price.trim() === "" || !Number.isInteger(amount) || amount < 0) {
        throw new Error("Please enter the price in whole rupees.");
      }
      if (file && file.size > 5 * 1024 * 1024) throw new Error("Photo must be under 5 MB.");
      if (keptExtras.length + extraFiles.length > MAX_EXTRA_PHOTOS) {
        throw new Error(`You can add up to ${MAX_EXTRA_PHOTOS} more photos.`);
      }
      if (extraFiles.some((f) => f.size > 5 * 1024 * 1024)) {
        throw new Error("Each photo must be under 5 MB.");
      }
      const newPath = file ? await uploadImage(file) : null;
      const newExtras: string[] = [];
      try {
        for (const extra of extraFiles) newExtras.push(await uploadImage(extra));
      } catch (err) {
        await removeImages([...(newPath ? [newPath] : []), ...newExtras]);
        throw err;
      }
      const values = {
        name: name.trim(),
        category,
        price: amount,
        description: description.trim(),
        in_stock: inStock,
        extra_image_paths: [...keptExtras, ...newExtras],
        ...(newPath ? { image_path: newPath } : {}),
      };
      const { error } = product
        ? await supabase.from("products").update(values).eq("id", product.id)
        : await supabase.from("products").insert(values);
      if (error) {
        await removeImages([...(newPath ? [newPath] : []), ...newExtras]);
        throw error;
      }
      if (product && newPath) await removeImage(product.image_path);
      if (product) {
        await removeImages(product.extra_image_paths.filter((p) => !keptExtras.includes(p)));
      }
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
              ? "Leave the photo empty to keep the current one."
              : "Fill in the details customers will see on the store."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="product-image">Product photo</Label>
            <Input
              id="product-image"
              type="file"
              accept="image/*"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="product-extra-images">
              More photos (optional, up to {MAX_EXTRA_PHOTOS})
            </Label>
            {keptExtras.length > 0 && (
              <ul className="flex flex-wrap gap-2">
                {keptExtras.map((path, i) => (
                  <li key={path} className="relative">
                    <img
                      src={productImageUrl(path) ?? undefined}
                      alt={`Extra photo ${i + 1}`}
                      width={64}
                      height={64}
                      className="size-16 rounded-md border border-border object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setKeptExtras((list) => list.filter((p) => p !== path))}
                      aria-label={`Remove extra photo ${i + 1}`}
                      className="absolute -right-1.5 -top-1.5 inline-flex size-6 cursor-pointer items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <X className="size-3.5" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <Input
              id="product-extra-images"
              type="file"
              accept="image/*"
              multiple
              disabled={keptExtras.length >= MAX_EXTRA_PHOTOS}
              onChange={(e) => setExtraFiles(Array.from(e.target.files ?? []))}
            />
            <p className="text-xs text-muted-foreground">
              Customers see these as small pictures under the main photo.
            </p>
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
              <Select value={category} onValueChange={(v) => isCategory(v) && setCategory(v)}>
                <SelectTrigger id="product-category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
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
          <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
            <Switch checked={inStock} onCheckedChange={setInStock} />
            {inStock ? "In Stock" : "Out of Stock"}
          </label>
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
