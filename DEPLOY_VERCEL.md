# Deploying to Vercel

This app is a standalone TanStack Start application. No Supabase, no Lovable — the backend
is **Neon Postgres + Drizzle + Better Auth**, images are stored in Postgres, and transactional
email goes through **Resend**. All free-tier.

## Services you need (all free)

| Service | Used for | Free tier |
| --- | --- | --- |
| [Neon](https://neon.tech) | Postgres database (products, images, auth tables) | Yes |
| [Resend](https://resend.com) | Password-reset / email-confirm emails | Yes |
| [Vercel](https://vercel.com) | Hosting the app | Yes (Hobby) |

## 1. Local development (no setup, no database needed)

```sh
bun install
bun run dev        # opens http://localhost:3000
```

Local dev uses a built-in database (PGlite) that **creates and seeds itself automatically** on
first run — you do **not** need Neon, `db:push`, or any connection string to develop locally.
The single admin account is created automatically from `ADMIN_EMAILS` + `ADMIN_PASSWORD`
(set them in `.env`; see `.env.example`). Open `/auth` and sign in with those credentials.

## 2. Create the production database (Neon)

1. Create a Neon project. Copy the **Pooled** connection string (the host contains `-pooler`).
2. That's all you do by hand — you do **not** run `db:push` yourself. The Vercel build runs
   `bun run db:migrate` automatically (see step 3), which creates every table and column on Neon.
   It is **additive and safe**: it never drops a table or column, so existing products and photos
   are always preserved, and it is safe to run on every deploy.

## 3. Configure auth + email (local `.env`)

```sh
DATABASE_URL=""                       # leave EMPTY for local dev (uses built-in PGlite)
BETTER_AUTH_SECRET="<openssl rand -base64 32>"
BETTER_AUTH_URL="http://localhost:3000"
ADMIN_EMAILS="you@example.com"        # the one admin email (REQUIRED)
ADMIN_PASSWORD="choose-a-strong-one"  # the admin's password (REQUIRED to create the account)
RESEND_API_KEY="re_..."               # optional locally; reset links print to the console if unset
EMAIL_FROM="Srivalli Textiles <onboarding@resend.dev>"
```

(See `.env.example` for every option.)

## 4. Deploy to Vercel

1. Push this branch to GitHub and **Import** the repo in Vercel. Framework preset: **Other**
   (`vercel.json` defines the build and sets `NITRO_PRESET=vercel`).
2. Add the Environment Variables (Production, and Preview if you use it). **Add them before the
   first deploy** — the build uses `DATABASE_URL` to migrate the database.

   | Variable | Value |
   | --- | --- |
   | `DATABASE_URL` | your Neon **pooled** connection string |
   | `BETTER_AUTH_SECRET` | a long random string (`openssl rand -base64 32`) |
   | `BETTER_AUTH_URL` | your deployed URL, e.g. `https://your-app.vercel.app` |
   | `ADMIN_EMAILS` | the one admin email |
   | `ADMIN_PASSWORD` | the admin's password |
   | `RESEND_API_KEY` | your Resend API key |
   | `EMAIL_FROM` | verified sender, or `Srivalli Textiles <onboarding@resend.dev>` |

   `NITRO_PRESET=vercel` is already set by `vercel.json`, so you don't add it here.

3. Deploy. The build **auto-migrates the database** (`bun run db:migrate`), then builds the app;
   Nitro detects Vercel and emits serverless output automatically. No manual database step.
4. After the first deploy, set `BETTER_AUTH_URL` to the real domain (and redeploy) so sign-in and
   email links point to the right place. If you add a custom domain later, update it again.

> Email note: with no custom domain, Resend's `onboarding@resend.dev` sender can only email the
> Resend account owner's address — which is fine here since the only recipient is the admin.
> To email any address, verify a domain in Resend and set `EMAIL_FROM` to an address on it.

## 5. Verify every feature after deploy

- Storefront: products, category tabs, sort, **search**, **price range filter**, "In Stock Only".
- Product images load (served from Postgres via `/api/product-image/*`); **tap-to-zoom** works.
- Badges show correctly: **New**, **Featured**, and auto **Best Seller** (after some WhatsApp taps).
- Each product has its own page (`/product/<id>`) with a **Share** button and **"You may also like"**.
- Store **info bar** shows open/closed + hours; WhatsApp "Inquire" links pre-fill the message.
- `/auth` sign-in -> `/admin`: add/edit/delete, inline price, stock toggle, **multi-photo upload**,
  **reorder/choose cover**, **draft/publish (hide)**, **duplicate**, **admin search**, inquiry counts.
- You stay signed in to `/admin` until you press **Logout** (switching to the live store and back
  does not sign you out).
- Forgot-password email arrives and the reset link works.
- "Add to Home Screen" is offered on mobile (PWA), and Google's Rich Results Test recognises the
  product/store data.

## Notes

- **Database migrations are automatic.** The build runs `bun run db:migrate`, which applies the
  schema in `src/db/ddl.ts` additively (never dropping anything). You do not run `db:push` by hand.
  `db:push` / `db:generate` remain available if you ever want manual control.
- **Store hours**: set the real opening hours in `STORE` (`src/lib/catalog.ts`, `openHour` /
  `closeHour` / `hoursText`) — they drive the open/closed bar, the footer and Google data.
- Nothing depends on Lovable or Supabase anymore. The whole backend is infrastructure you own.
