# Deploying to Vercel

This app runs on Vercel with **no change to the Lovable workflow and no loss of features**.
You keep editing in Lovable; commits still sync to Lovable and to GitHub. Vercel simply
builds the same repo for its own runtime.

## Why this works with almost no code change

- **Database / storage** — unchanged. It stays the same Supabase instance (hosted on
  Lovable Cloud). Vercel reaches it over HTTPS exactly like Cloudflare does. Only the
  connection values have to exist as Vercel environment variables.
- **Server** — unchanged code. `src/server.ts` is a Web-standard `fetch` handler. The only
  switch is the build *target*: Lovable builds for Cloudflare Workers; on Vercel we flip
  Nitro's preset to `vercel`. That flip lives in `vercel.json` (`build.env.NITRO_PRESET`),
  so it only applies to Vercel builds — Lovable's Cloudflare build is left completely alone.
- **Auth** — unchanged code. Supabase Auth is HTTP. The only setup step is adding the Vercel
  domain to Supabase's allowed redirect URLs (signup-confirm and password-reset links are
  built from the current origin).

## What was added to the repo

- `vercel.json` — tells Vercel to build with `vite build` and sets `NITRO_PRESET=vercel`
  so Nitro emits Vercel output instead of Cloudflare Worker output.
- `.env.example` — the exact environment variables a non-Lovable host must provide.
- `.gitignore` — ignores the local `.vercel` folder.

No application code, Supabase migrations, or Lovable-managed/generated files were touched.

## One-time setup

### 1. Environment variables (Vercel -> Project -> Settings -> Environment Variables)

Set these for the **Production** (and Preview, if you want preview deploys) environments:

| Variable | Value | Notes |
| --- | --- | --- |
| `SUPABASE_URL` | `https://c--7e6ed2cb-3215-45b7-b62c-96b904d9f4b4-prod.lovable.cloud` | server |
| `SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_-vro4Hj__K26MRnZlWrWTQ_uyali1Cl` | server |
| `SUPABASE_SERVICE_ROLE_KEY` | *(secret — see below)* | **required** for product photos |
| `VITE_SUPABASE_URL` | same as `SUPABASE_URL` | build-time (client bundle) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | same as `SUPABASE_PUBLISHABLE_KEY` | build-time (client bundle) |

`NITRO_PRESET=vercel` is already set via `vercel.json`, so you do **not** add it here.

**Getting the service role key:** it is a Lovable-managed secret and is intentionally not in
the repo. Find it in the Supabase/Lovable Cloud dashboard under
**Project Settings -> API -> `service_role` key** (or ask Lovable to reveal the backend secret).
Treat it like a password — it bypasses row-level security and must never ship to the browser.

### 2. Supabase Auth redirect URLs

In the Supabase/Lovable Cloud dashboard: **Authentication -> URL Configuration**.

- Set **Site URL** to your Vercel URL, e.g. `https://your-app.vercel.app`.
- Add to **Redirect URLs** (keep the existing Lovable entries too):
  - `https://your-app.vercel.app/auth`
  - `https://your-app.vercel.app/reset-password`
  - (plus your custom domain variants once you add one)

Without this, admin signup-confirmation and password-reset email links are rejected.

### 3. Import the project into Vercel

1. In Vercel, **Add New -> Project** and import this Git repository.
2. Framework preset: **Other** (`vercel.json` already defines the build).
3. Confirm the environment variables from step 1 are set.
4. Deploy.

Vercel auto-detects the `bun.lock` and installs with Bun; the build runs `vite build`, Nitro
produces Vercel output, and the serverless function serves SSR, the server functions, and the
`/api/product-image/*` route.

## After deploying — verify every feature

- Storefront loads products, category tabs, sort, and "In Stock Only" filter.
- Product images load (confirms `SUPABASE_SERVICE_ROLE_KEY` + the image route work).
- Wishlist add/remove and "Share Wishlist on WhatsApp" link.
- WhatsApp "Inquire" links open with the pre-filled message.
- `/auth` sign-in -> `/admin`: add/edit/delete product, inline price edit, stock toggle.
- Password is asked again when you leave and return to `/admin`.

## Notes

- Keep editing in Lovable as before. New commits from Lovable trigger fresh Vercel builds.
- If you ever leave Lovable entirely, migrate the Supabase project to a standalone Supabase
  account and repoint the same env vars — no app code changes required.
