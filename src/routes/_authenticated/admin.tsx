import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  ImagePlus,
  LogOut,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Settings,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useId, useRef, useState, type DragEvent, type FormEvent } from "react";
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
import {
  CATEGORIES,
  DEFAULT_STORE_SETTINGS,
  MAX_EXTRA_PHOTOS,
  isCategory,
  isPlaceholderImagePath,
  productImageUrl,
  type Category,
  type Product,
  type StoreSettings,
} from "@/lib/catalog";
import { compressImage } from "@/lib/compress-image";
import {
  isStoreSettingsTableMissing,
  readStoreSettings,
  upsertStoreSettings,
} from "@/lib/store-settings";
import { cn } from "@/lib/utils";

const BUCKET = "product-images";
const ADMIN_PRODUCTS = ["admin-products"] as const;
const ADMIN_STORE_SETTINGS = ["admin-store-settings"] as const;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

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

function errorText(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (err && typeof err === "object" && "message" in err && typeof err.message === "string") {
    return err.message;
  }
  return "Something went wrong. Please try again.";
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
  if (path && !isPlaceholderImagePath(path)) {
    await supabase.storage.from(BUCKET).remove([path]);
  }
}

async function removeImages(paths: string[]) {
  const realPaths = paths.filter((p) => !isPlaceholderImagePath(p));
  if (realPaths.length > 0) await supabase.storage.from(BUCKET).remove(realPaths);
}

function useObjectUrl(file: File | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) {
      setUrl(null);
      return;
    }
    const nextUrl = URL.createObjectURL(file);
    setUrl(nextUrl);
    return () => URL.revokeObjectURL(nextUrl);
  }, [file]);
  return url;
}

function AdminPage() {
  const { userId, userEmail } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<Category | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  useEffect(() => {
    if (!statusBanner) return;
    const timer = window.setTimeout(() => setStatusBanner(null), 5000);
    return () => window.clearTimeout(timer);
  }, [statusBanner]);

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

  const refresh = async (bannerMessage?: string) => {
    if (bannerMessage) setStatusBanner(bannerMessage);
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
      toast.success("Product deleted ✓");
      setDeleting(null);
      await refresh("Product deleted ✓");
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
            <a href="#store-settings">
              <Settings aria-hidden />
              Store Settings
            </a>
          </Button>
          <Button asChild variant="outline">
            <Link to="/">
              <ExternalLink aria-hidden />
              View Live Store
            </Link>
          </Button>
          <Button variant="ghost" onClick={() => void signOut()}>
            <LogOut aria-hidden />
            Log Out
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
      <main className="mx-auto max-w-6xl space-y-12 px-4 py-8 sm:px-6">
        <section aria-labelledby="products-heading">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 id="products-heading" className="text-4xl font-semibold">
                Products
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Add products, update prices, or turn stock ON and OFF. Customers see updates on the
                store right away.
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

          {statusBanner && (
            <div
              role="status"
              className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-success/30 bg-success-soft px-4 py-3 text-sm font-semibold text-success"
            >
              <span className="flex items-center gap-2">
                <CheckCircle2 className="size-4 shrink-0" aria-hidden />
                {statusBanner}
              </span>
              <button
                type="button"
                onClick={() => setStatusBanner(null)}
                aria-label="Dismiss notification"
                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md hover:bg-success/10"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
          )}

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
              No products here yet. Click "Add New Product" to create one.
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
        </section>

        <StoreSettingsSection />
      </main>

      <ProductFormDialog
        open={formOpen}
        product={editing}
        onOpenChange={setFormOpen}
        onSaved={(msg) => refresh(msg)}
      />

      <AlertDialog open={deleting !== null} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure you want to delete this product?</AlertDialogTitle>
            <AlertDialogDescription>
              "{deleting?.name}" will disappear from the store and from customers' wishlists. This
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteMutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (deleting) deleteMutation.mutate(deleting);
              }}
            >
              {deleteMutation.isPending ? "Deleting…" : "Yes, Delete Product"}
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
  onChanged: (bannerMessage?: string) => Promise<void>;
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
    onSuccess: async () => {
      toast.success("Product saved ✓");
      await onChanged("Product saved ✓");
    },
    onError: (err) => toast.error(errorText(err)),
  });

  const parsed = Number(price);
  const priceValid = price.trim() !== "" && Number.isInteger(parsed) && parsed >= 0;
  const priceChanged = priceValid && parsed !== product.price;
  const needsPhoto = isPlaceholderImagePath(product.image_path);

  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 rounded-lg border border-border bg-card p-4 lg:grid-cols-[auto_minmax(0,1fr)_auto_auto_auto] lg:items-center">
      <div className="flex flex-col items-center gap-1">
        <ProductImage product={product} className="w-16 shrink-0 rounded-md" />
        {needsPhoto && (
          <span className="text-[11px] font-medium text-muted-foreground">No photo</span>
        )}
      </div>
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
        <Button
          type="submit"
          variant="secondary"
          className="h-10"
          disabled={!priceChanged || update.isPending}
        >
          Save Price
        </Button>
      </form>
      <label className="col-span-2 flex cursor-pointer items-center gap-2.5 text-sm font-medium lg:col-span-1 lg:w-40">
        <Switch
          checked={product.in_stock}
          disabled={update.isPending}
          onCheckedChange={(v) => update.mutate({ in_stock: v })}
          aria-label={`${product.name} in stock`}
        />
        <span className={product.in_stock ? "text-success" : "text-soldout"}>
          {product.in_stock ? "In Stock: ON" : "In Stock: OFF"}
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

function ExtraFilePreview({
  file,
  index,
  onRemove,
}: {
  file: File;
  index: number;
  onRemove: () => void;
}) {
  const previewUrl = useObjectUrl(file);
  return (
    <li className="relative">
      {previewUrl ? (
        <img
          src={previewUrl}
          alt={`New extra photo ${index + 1}`}
          width={64}
          height={64}
          className="size-16 rounded-md border border-border object-cover"
        />
      ) : (
        <div className="flex size-16 items-center justify-center rounded-md border border-border bg-muted text-xs text-muted-foreground">
          Photo
        </div>
      )}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove selected extra photo ${index + 1}`}
        className="absolute -right-1.5 -top-1.5 inline-flex size-6 cursor-pointer items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
      >
        <X className="size-3.5" aria-hidden />
      </button>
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
  onSaved: (bannerMessage: string) => Promise<void>;
}) {
  const mainInputId = useId();
  const extraInputId = useId();
  const mainInputRef = useRef<HTMLInputElement>(null);
  const extraInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [category, setCategory] = useState<Category>("Sarees");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [inStock, setInStock] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [keptExtras, setKeptExtras] = useState<string[]>([]);
  const [extraFiles, setExtraFiles] = useState<File[]>([]);
  const [mainDragging, setMainDragging] = useState(false);
  const [extraDragging, setExtraDragging] = useState(false);

  const newMainPreview = useObjectUrl(file);
  const existingMainUrl = product ? productImageUrl(product.image_path) : null;
  const shownMainPreview = newMainPreview ?? existingMainUrl;

  useEffect(() => {
    if (!open) return;
    setName(product?.name ?? "");
    setCategory(product && isCategory(product.category) ? product.category : "Sarees");
    setPrice(product ? String(product.price) : "");
    setDescription(product?.description ?? "");
    setInStock(product?.in_stock ?? true);
    setFile(null);
    setKeptExtras(
      (product?.extra_image_paths ?? []).filter((path) => !isPlaceholderImagePath(path)),
    );
    setExtraFiles([]);
    setMainDragging(false);
    setExtraDragging(false);
  }, [open, product]);

  const pickMainFile = (picked: File | null) => {
    if (!picked) return;
    if (!picked.type.startsWith("image/")) {
      toast.error("Please choose an image file (JPG, PNG, or WebP).");
      return;
    }
    if (picked.size > MAX_IMAGE_BYTES) {
      toast.error("Photo must be under 5 MB.");
      return;
    }
    setFile(picked);
  };

  const addExtraFiles = (pickedList: File[]) => {
    const validImages = pickedList.filter((f) => f.type.startsWith("image/"));
    if (validImages.length !== pickedList.length) {
      toast.error("Only image files (JPG, PNG, or WebP) can be added.");
    }
    if (validImages.some((f) => f.size > MAX_IMAGE_BYTES)) {
      toast.error("Each photo must be under 5 MB.");
      return;
    }
    const remaining = MAX_EXTRA_PHOTOS - keptExtras.length - extraFiles.length;
    if (remaining <= 0) {
      toast.error(`You can add up to ${MAX_EXTRA_PHOTOS} extra photos.`);
      return;
    }
    if (validImages.length > remaining) {
      toast.error(`Only ${remaining} more ${remaining === 1 ? "photo" : "photos"} can be added.`);
    }
    setExtraFiles((prev) => [...prev, ...validImages.slice(0, remaining)]);
  };

  const handleMainDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setMainDragging(false);
    pickMainFile(e.dataTransfer.files[0] ?? null);
  };

  const handleExtraDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setExtraDragging(false);
    addExtraFiles(Array.from(e.dataTransfer.files));
  };

  const save = useMutation({
    mutationFn: async () => {
      const amount = Number(price);
      if (!name.trim()) throw new Error("Please enter a product name.");
      if (price.trim() === "" || !Number.isInteger(amount) || amount < 0) {
        throw new Error("Please enter the price in whole rupees.");
      }
      if (file && file.size > MAX_IMAGE_BYTES) throw new Error("Photo must be under 5 MB.");
      if (keptExtras.length + extraFiles.length > MAX_EXTRA_PHOTOS) {
        throw new Error(`You can add up to ${MAX_EXTRA_PHOTOS} more photos.`);
      }
      if (extraFiles.some((f) => f.size > MAX_IMAGE_BYTES)) {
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
      const clearDeadSample =
        product !== null && !newPath && isPlaceholderImagePath(product.image_path);
      const values = {
        name: name.trim(),
        category,
        price: amount,
        description: description.trim(),
        in_stock: inStock,
        extra_image_paths: [...keptExtras, ...newExtras],
        ...(newPath ? { image_path: newPath } : clearDeadSample ? { image_path: null } : {}),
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
      toast.success("Product saved ✓");
      onOpenChange(false);
      await onSaved("Product saved ✓");
    },
    onError: (err) => toast.error(errorText(err)),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate();
  };

  const extraSlotsLeft = MAX_EXTRA_PHOTOS - keptExtras.length - extraFiles.length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            {product ? "Edit Product" : "Add New Product"}
          </DialogTitle>
          <DialogDescription>
            {product
              ? "Update any details below, then click Save Product."
              : "Fill in the details customers will see on your website."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor={mainInputId}>Product Photo</Label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setMainDragging(true);
              }}
              onDragLeave={() => setMainDragging(false)}
              onDrop={handleMainDrop}
              className={cn(
                "flex flex-col items-center gap-3 rounded-lg border-2 border-dashed p-4 text-center transition-colors sm:flex-row sm:text-left",
                mainDragging ? "border-primary bg-primary/5" : "border-border bg-muted/30",
              )}
            >
              {shownMainPreview ? (
                <img
                  src={shownMainPreview}
                  alt={name.trim() || "Product preview"}
                  className="aspect-[3/4] w-20 shrink-0 rounded-md border border-border bg-muted object-cover"
                />
              ) : (
                <div className="flex aspect-[3/4] w-20 shrink-0 items-center justify-center rounded-md border border-border bg-muted text-muted-foreground">
                  <ImagePlus className="size-6" aria-hidden />
                </div>
              )}
              <div className="min-w-0 flex-1 space-y-2">
                <p className="text-sm font-medium">
                  {file
                    ? `Selected: ${file.name}`
                    : existingMainUrl
                      ? "Drop a new photo here to replace the current one"
                      : "Drag and drop a photo here, or choose from your device"}
                </p>
                <p className="text-xs text-muted-foreground">JPG, PNG or WebP · Max 5 MB</p>
                <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => mainInputRef.current?.click()}
                  >
                    <Upload aria-hidden />
                    {shownMainPreview ? "Change Photo" : "Choose Photo"}
                  </Button>
                  {file && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setFile(null);
                        if (mainInputRef.current) mainInputRef.current.value = "";
                      }}
                    >
                      Remove Selection
                    </Button>
                  )}
                </div>
              </div>
              <input
                ref={mainInputRef}
                id={mainInputId}
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  pickMainFile(e.target.files?.[0] ?? null);
                  e.target.value = "";
                }}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={extraInputId}>
              More Photos (optional, up to {MAX_EXTRA_PHOTOS})
            </Label>
            {(keptExtras.length > 0 || extraFiles.length > 0) && (
              <ul className="flex flex-wrap gap-2 py-1">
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
                {extraFiles.map((extraFile, i) => (
                  <ExtraFilePreview
                    key={`${extraFile.name}-${extraFile.size}-${i}`}
                    file={extraFile}
                    index={i}
                    onRemove={() =>
                      setExtraFiles((list) => list.filter((_, idx) => idx !== i))
                    }
                  />
                ))}
              </ul>
            )}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                if (extraSlotsLeft > 0) setExtraDragging(true);
              }}
              onDragLeave={() => setExtraDragging(false)}
              onDrop={handleExtraDrop}
              className={cn(
                "flex items-center justify-between gap-3 rounded-lg border border-dashed px-3.5 py-2.5 text-sm transition-colors",
                extraDragging ? "border-primary bg-primary/5" : "border-border bg-muted/20",
              )}
            >
              <span className="text-xs text-muted-foreground">
                {extraSlotsLeft > 0
                  ? `Drop photos here or add up to ${extraSlotsLeft} more`
                  : `Maximum of ${MAX_EXTRA_PHOTOS} extra photos reached`}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={extraSlotsLeft <= 0}
                onClick={() => extraInputRef.current?.click()}
              >
                <Plus aria-hidden />
                Add Photos
              </Button>
              <input
                ref={extraInputRef}
                id={extraInputId}
                type="file"
                accept="image/*"
                multiple
                disabled={extraSlotsLeft <= 0}
                className="sr-only"
                onChange={(e) => {
                  addExtraFiles(Array.from(e.target.files ?? []));
                  e.target.value = "";
                }}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="product-name">Product Name</Label>
            <Input
              id="product-name"
              required
              maxLength={120}
              placeholder="e.g., Kanchipuram Pure Silk Saree"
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
            <Label htmlFor="product-description">Description</Label>
            <Textarea
              id="product-description"
              rows={3}
              maxLength={500}
              placeholder="Fabric, weave, length, blouse piece or size details…"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-lg border border-border bg-muted/30 px-4 py-3 text-sm font-medium">
            <span>
              In Stock:{" "}
              <span className={inStock ? "font-bold text-success" : "font-bold text-soldout"}>
                {inStock ? "ON" : "OFF"}
              </span>
              <span className="block text-xs font-normal text-muted-foreground">
                {inStock
                  ? "Shown as available for customers"
                  : "Shown as out of stock on the website"}
              </span>
            </span>
            <Switch checked={inStock} onCheckedChange={setInStock} aria-label="In Stock" />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? "Saving…" : "Save Product"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function StoreSettingsSection() {
  const queryClient = useQueryClient();
  const [hours, setHours] = useState(DEFAULT_STORE_SETTINGS.hours);
  const [address, setAddress] = useState(DEFAULT_STORE_SETTINGS.address);
  const [phone, setPhone] = useState(DEFAULT_STORE_SETTINGS.phone);
  const [whatsapp, setWhatsapp] = useState(DEFAULT_STORE_SETTINGS.whatsapp);
  const [savedBanner, setSavedBanner] = useState(false);

  const settingsQuery = useQuery({
    queryKey: ADMIN_STORE_SETTINGS,
    queryFn: async (): Promise<StoreSettings> => {
      const { data, error } = await readStoreSettings(supabase);
      if (error) throw error;
      return {
        hours: data?.hours?.trim() || DEFAULT_STORE_SETTINGS.hours,
        address: data?.address?.trim() || DEFAULT_STORE_SETTINGS.address,
        phone: data?.phone?.trim() || DEFAULT_STORE_SETTINGS.phone,
        whatsapp: data?.whatsapp?.trim() || DEFAULT_STORE_SETTINGS.whatsapp,
      };
    },
  });

  useEffect(() => {
    if (!settingsQuery.data) return;
    setHours(settingsQuery.data.hours);
    setAddress(settingsQuery.data.address);
    setPhone(settingsQuery.data.phone);
    setWhatsapp(settingsQuery.data.whatsapp);
  }, [settingsQuery.data]);

  useEffect(() => {
    if (!savedBanner) return;
    const timer = window.setTimeout(() => setSavedBanner(false), 5000);
    return () => window.clearTimeout(timer);
  }, [savedBanner]);

  const tableMissing = settingsQuery.isError && isStoreSettingsTableMissing(settingsQuery.error);

  const saveSettings = useMutation({
    mutationFn: async () => {
      const next: StoreSettings = {
        hours: hours.trim(),
        address: address.trim(),
        phone: phone.trim(),
        whatsapp: whatsapp.trim(),
      };
      if (!next.hours) throw new Error("Please enter the store hours.");
      if (!next.address) throw new Error("Please enter the store address.");
      if (next.phone.replace(/\D/g, "").length < 10) {
        throw new Error("Please enter a valid 10-digit phone number.");
      }
      if (next.whatsapp.replace(/\D/g, "").length < 10) {
        throw new Error("Please enter a valid 10-digit WhatsApp number.");
      }
      const { error } = await upsertStoreSettings(supabase, next);
      if (error) {
        if (isStoreSettingsTableMissing(error)) {
          throw new Error(
            "Store settings table is not set up in the database yet. Ask Lovable to create the store_settings table.",
          );
        }
        throw error;
      }
      return next;
    },
    onSuccess: async () => {
      toast.success("Store settings saved ✓");
      setSavedBanner(true);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ADMIN_STORE_SETTINGS }),
        queryClient.invalidateQueries({ queryKey: ["store-settings"] }),
      ]);
    },
    onError: (err) => toast.error(errorText(err)),
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    saveSettings.mutate();
  };

  const baseline = settingsQuery.data ?? DEFAULT_STORE_SETTINGS;
  const isDirty =
    hours.trim() !== baseline.hours ||
    address.trim() !== baseline.address ||
    phone.trim() !== baseline.phone ||
    whatsapp.trim() !== baseline.whatsapp;

  return (
    <section
      id="store-settings"
      aria-labelledby="store-settings-heading"
      className="scroll-mt-8 rounded-xl border border-border bg-card p-6 shadow-soft"
    >
      <div className="flex flex-col gap-1 border-b border-border pb-4">
        <h2 id="store-settings-heading" className="text-3xl font-semibold">
          Store Settings
        </h2>
        <p className="text-sm text-muted-foreground">
          Update your store hours, address, phone number, and WhatsApp number here. Saving
          automatically updates the live website.
        </p>
      </div>

      {tableMissing && (
        <p className="mt-4 rounded-md border border-gold/60 bg-gold/10 px-4 py-3 text-sm text-foreground">
          The <code>store_settings</code> database table has not been created in Lovable yet. Once
          it is added, saving here will automatically update the live website.
        </p>
      )}

      {savedBanner && (
        <div
          role="status"
          className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-success/30 bg-success-soft px-4 py-3 text-sm font-semibold text-success"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="size-4 shrink-0" aria-hidden />
            Store settings saved ✓
          </span>
          <button
            type="button"
            onClick={() => setSavedBanner(false)}
            aria-label="Dismiss notification"
            className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md hover:bg-success/10"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="store-hours" className="flex items-center gap-1.5">
            <Clock className="size-3.5 text-primary" aria-hidden />
            Store Hours
          </Label>
          <Input
            id="store-hours"
            required
            maxLength={120}
            placeholder="Monday – Sunday, 9:30 AM – 9:00 PM"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="store-address" className="flex items-center gap-1.5">
            <MapPin className="size-3.5 text-primary" aria-hidden />
            Address
          </Label>
          <Input
            id="store-address"
            required
            maxLength={200}
            placeholder="Yadava Street, Varadaraja Nagar, Tirupati"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="store-phone" className="flex items-center gap-1.5">
            <Phone className="size-3.5 text-primary" aria-hidden />
            Phone Number
          </Label>
          <Input
            id="store-phone"
            type="tel"
            required
            maxLength={30}
            placeholder="+91 95810 40640"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="store-whatsapp" className="flex items-center gap-1.5">
            <MessageCircle className="size-3.5 text-primary" aria-hidden />
            WhatsApp Number
          </Label>
          <Input
            id="store-whatsapp"
            type="tel"
            required
            maxLength={30}
            placeholder="+91 95810 40640"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
          />
        </div>

        <div className="flex items-center justify-end sm:col-span-2">
          <Button type="submit" disabled={!isDirty || saveSettings.isPending}>
            {saveSettings.isPending ? "Saving…" : "Save Store Settings"}
          </Button>
        </div>
      </form>
    </section>
  );
}
