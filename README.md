# Tirupati Saree Souk

Create a clean, modern, and aesthetic product catalog web application for Srivalli Textiles, an offline textile and saree showroom located at Yadava Street, Varadaraja Nagar, Tirupati.

Core Business Rule:

Do NOT include any payment gateway, online checkout, or cart payment processing. The purpose of this website is to showcase products online, let customers save favorites to a wishlist, inquire via WhatsApp, and visit the physical store in Tirupati.

Customers have strictly read-only access to all product details, pricing, and stock status. Only an authenticated Admin can add, edit, price, or manage products.

1. Visual Aesthetic & Design System

Theme: Warm, refined Indian textile boutique aesthetic using a soft ivory/cream background (#FAF7F2), deep maroon/crimson primary accents (#7A1C24), muted antique gold highlights (#C59B27), and dark charcoal text (#1F1F1F).

Typography: Elegant serif headings paired with clean, highly readable sans-serif body text and clear tabular numerals for Indian Rupee (₹) prices.

Layout: Fully responsive mobile-first design with generous spacing, sharp product photography framing, and intuitive navigation.

2. Customer Storefront (/)

Top Header:

Prominent store heading: "Srivalli Textiles"

Sub-heading / location badge: "Yadava Street, Varadaraja Nagar, Tirupati"

Navigation links for Home / Collections, Wishlist (with a live badge showing saved item count), and Contact Us.

Hero Banner:

Welcoming showcase banner highlighting traditional weaves, festive sarees, shirting, and daily wear, with quick-jump buttons to browse categories or visit the Tirupati store.

Category Navigation & Product Browsing:

Interactive category tabs/cards for Sarees, Shirting, and Clothing (plus an "All" option).

Clicking any category filters and displays only the products added under that category by the admin.

Include simple sorting (e.g., Price: Low to High, High to Low, Newest) and an option to filter by "In Stock Only".

Product Cards & Detail Modal:

Each product card must display:

High-quality product image

Product name and category tag

Brief fabric/material description (e.g., weave, length, blouse piece details)

Price formatted cleanly in Indian Rupees (₹, e.g., ₹2,450)

Clear stock status badge ("In Stock" in green or "Out of Stock" in muted red/gray)

Heart / Save to Wishlist toggle button

"Inquire on WhatsApp" button

Clicking "Inquire on WhatsApp" opens [https://wa.me/919581040640](https://wa.me/919581040640) with a pre-filled message: "Hello Jhansi Lakshmi Vatti, I saw [Product Name] (₹[Price]) on the Srivalli Textiles website and would like to know more."

Wishlist Section / Drawer:

Accessible from the top header without requiring customers to create an account (persist saved wishlist items in browser localStorage).

Displays all saved products with their photos, prices, and stock badges, allows removing items, shows the total estimated value in ₹, and includes a "Share Wishlist on WhatsApp" button ([https://wa.me/919581040640](https://wa.me/919581040640)) that sends the list of saved items in one message.

Footer ("Contact Us" Section):

Clearly structured Contact Us section at the bottom of the page with:

Online Inquiries & WhatsApp: Contact Jhansi Lakshmi Vatti at +91 95810 40640 with a direct clickable WhatsApp button ([https://wa.me/919581040640](https://wa.me/919581040640)) and clickable phone link (tel:+919581040640).

Offline Store Visit: "Visit our store at Yadava Street, Varadaraja Nagar, Tirupati" along with a "Get Directions on Google Maps" button ([https://www.google.com/maps/search/?api=1&query=Yadava+Street+Varadaraja+Nagar+Tirupati](https://www.google.com/maps/search/?api=1&query=Yadava+Street+Varadaraja+Nagar+Tirupati)) and store hours placeholder.

Subtle link to Admin Login (/admin).

3. Secure Admin Portal (/admin)

Authentication & Security:

Protect /admin behind authenticated login (email & password) so unauthenticated visitors cannot access admin controls or modify database records.

Enforce access on the server: public visitors can only read products, while only an authenticated admin (an email in the `ADMIN_EMAILS` allowlist) can create, update, or delete products and upload product images. All writes go through server functions that verify the admin session; the browser never has database access.

  

Admin Dashboard Features:

Add New Product Form: Upload product image to storage, enter product name, select category (Sarees, Shirting, or Clothing), enter price in ₹, add fabric/product description, and set initial availability (In Stock / Out of Stock).

Fast Price & Stock Management: Display all products filterable by category (Sarees, Shirting, Clothing) with:

Quick Inline Price Editor: Change a product's ₹ price and save in one click without re-uploading images.

Instant Stock Toggle Switch: Toggle between In Stock and Out of Stock immediately.

Edit & Delete Controls: Update product name, description, category, or image, or remove discontinued items.

Logout Button and a "View Live Store" link.

4. Initial Sample Data

Seed the database with 6 realistic sample items (2 in Sarees, 2 in Shirting, 2 in Clothing) with realistic Indian Rupee pricing and fabric descriptions so the storefront looks complete immediately upon first launch, ready for the admin to replace with real inventory.

## Tech stack

Standalone [TanStack Start](https://tanstack.com/start) app (React 19, SSR via Nitro), deployed on
[Vercel](https://vercel.com). Backend is self-owned: **Neon Postgres** via **Drizzle ORM**,
**Better Auth** for the admin login, product images stored in Postgres, and **Resend** for email.

## Development

You need [Bun](https://bun.sh).

```sh
bun install
cp .env.example .env     # then fill in DATABASE_URL, BETTER_AUTH_SECRET, ADMIN_EMAILS, ...
bun run db:push          # create the database tables
bun run db:seed          # add 6 sample products
bun run dev
```

Useful scripts: `bun run typecheck`, `bun run test`, `bun run build`, `bun run db:studio`.

## Deployment

See [DEPLOY_VERCEL.md](DEPLOY_VERCEL.md) for the full Vercel + Neon + Resend setup.
