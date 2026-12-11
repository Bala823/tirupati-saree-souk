<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Public catalog reads go through `getProducts` in `src/lib/products.functions.ts` (signed-out client, SSR-safe). Why: storefront is public and server-rendered.
- Admin writes use the browser Supabase client under `src/routes/_authenticated/`; RLS + `has_role(uid, 'admin')` is the only write gate. Why: no service-role code needed.
- Product photos live in the private `product-images` bucket with no public read policy; `/api/product-image/$` is the only public path and reads one file by exact path with the server-only admin client (`productImageUrl` in `src/lib/catalog.ts`). Store `image_path`, never a full URL. Why: no client can list or bulk-read storage.
- Admin accounts are granted by the `admin_emails` table + signup trigger; never by client code. Why: prevents privilege escalation.
- Business rules (price format, WhatsApp messages, filtering, wishlist total) live in `src/lib/catalog.ts` with tests in `src/test/catalog.test.ts`. Why: single tested source.
- Wishlist is browser-only (`src/hooks/use-wishlist.ts`, localStorage ids). Why: customers have no accounts.
- Product photos are shrunk in the browser by `compressImage` (`src/lib/compress-image.ts`) before upload; every admin upload path must go through it. Why: keeps storage small without server-side image work.
- A shared wishlist is the public `/wishlist?items=<ids>` page, built from `wishlistSharePath`/`parseSharedWishlist` in `src/lib/catalog.ts`; the wishlist and single-product inquiry WhatsApp messages both carry that link. Why: wa.me links cannot attach photos, and nothing is stored per customer.
- Admin access needs a session plus the per-tab mark from `src/lib/admin-lock.ts`, set only right after a password is typed; `__root.tsx` signs out on any page outside `/admin`. New sign-in paths must call `markAdminUnlocked`. Why: the owner wants the password asked on every visit.
- A product has one main photo (`image_path`) plus up to `MAX_EXTRA_PHOTOS` in `extra_image_paths`; read them through `productPhotos` and delete replaced or removed files from storage on save. Why: keeps the gallery order and storage tidy.
- Search text, sort and filters on the store page live in the URL (`q`, `sort`, `category`, `inStock`) and are applied by `filterAndSort`. Why: shareable, tested in one place.
