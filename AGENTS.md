# Project guide

Standalone TanStack Start app (React 19, SSR via Nitro), deployed on **Vercel**.
Backend is owned infrastructure — no Supabase, no Lovable.

- **Stack.** TanStack Start + Vite + Bun. Database: **Neon Postgres** via **Drizzle ORM**.
  Auth: **Better Auth** (email/password). Images: stored in Postgres. Email: **Resend**.
- **Deploy.** Vercel. `vercel.json` sets the build and `NITRO_PRESET=vercel`; Nitro emits
  Vercel output automatically. See `DEPLOY_VERCEL.md`. Env vars live in `.env` (local) and the
  Vercel dashboard — never commit real secrets (`.env` is gitignored; `.env.example` documents it).

## Project rules

- Database schema lives in `src/db/schema.ts` (products, product_images) and
  `src/db/auth-schema.ts` (Better Auth tables). After changing it, run `bun run db:push`.
  `src/db/index.ts` is the server-only Drizzle client. Why: one typed source of truth.
- Public catalog reads go through `getProducts` in `src/lib/products.functions.ts` (Drizzle,
  server function, SSR-safe). Why: storefront is public and server-rendered.
- Admin writes go ONLY through the server functions in `src/lib/admin.functions.ts`. Each one
  calls `requireAdmin()` first — a Better Auth session whose email is in the `ADMIN_EMAILS`
  allowlist. This server-side check is the only write gate (there is no client DB access). Why:
  the browser is never trusted and DB credentials stay on the server.
- Admin access is granted by the `ADMIN_EMAILS` env allowlist, checked server-side; never by
  client code. Why: prevents privilege escalation.
- Product photos live in the `product_images` table (raw bytes). `/api/product-image/$` is the
  only public path: it reads one row by exact id with the server-only client and never lists.
  `products.image_path` stores the image row id; `productImageUrl` in `src/lib/catalog.ts` builds
  the URL. Why: no client can enumerate or bulk-read images.
- Auth is Better Auth: `src/lib/auth.server.ts` (server instance), `src/lib/auth-client.ts`
  (browser client), HTTP endpoints at `/api/auth/*` (`src/routes/api/auth/$.ts`). Why: self-hosted,
  no external auth vendor.
- Business rules (price format, WhatsApp messages, filtering, wishlist total, share-link parsing)
  live in `src/lib/catalog.ts` with tests in `src/test/catalog.test.ts`. Why: single tested source.
- Wishlist is browser-only (`src/hooks/use-wishlist.ts`, localStorage ids). Why: customers have
  no accounts.
- Product photos are shrunk in the browser by `compressImage` (`src/lib/compress-image.ts`) before
  being sent (as FormData to `saveProduct`). Why: keeps stored bytes small without server-side work.
- A shared wishlist is the public `/wishlist?items=<ids>` page, built from
  `wishlistSharePath`/`parseSharedWishlist` in `src/lib/catalog.ts`. Why: wa.me links can't attach
  photos and nothing is stored per customer.
- Admin access is a persistent Better Auth session (cookie, ~7 days). The `/admin` gate in
  `src/routes/_authenticated/route.tsx` only requires a valid session; the admin stays signed in —
  switching to the live store and back does not sign them out — until they press Logout (which calls
  `authClient.signOut`). Why: the owner wants to log in once and stay in.
- Server-only modules named `*.server.ts` must never be statically imported by a client/route file
  — TanStack Start's import-protection forbids it. Server logic the client calls belongs in a
  `*.functions.ts` file as `createServerFn` handlers. Why: keeps server code out of the client bundle.
