import { pgTable, text, integer, boolean, timestamp, uuid, customType } from "drizzle-orm/pg-core";

export * from "./auth-schema";

// Raw image bytes stored in Postgres (no separate object-storage vendor).
const bytea = customType<{ data: Uint8Array; driverData: Buffer }>({
  dataType() {
    return "bytea";
  },
  toDriver(value) {
    return Buffer.from(value);
  },
  fromDriver(value) {
    return new Uint8Array(value);
  },
});

// Property keys are snake_case to match the public Product type in src/lib/catalog.ts,
// so query rows are returned ready to use with no field renaming.
export const products = pgTable("products", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  description: text("description").notNull().default(""),
  price: integer("price").notNull(),
  in_stock: boolean("in_stock").notNull().default(true),
  featured: boolean("featured").notNull().default(false),
  // Draft products (published = false) are hidden from the public store but visible in admin.
  published: boolean("published").notNull().default(true),
  // How many times customers tapped "Inquire on WhatsApp" for this product (popularity signal).
  inquiry_count: integer("inquiry_count").notNull().default(0),
  created_at: timestamp("created_at", { withTimezone: true, mode: "string" }).notNull().defaultNow(),
});

// Product categories the admin can manage (add / rename / remove). `name` is what products
// store in products.category. Seeded with the defaults on first use (see ensureCategories).
export const categories = pgTable("categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
  position: integer("position").notNull().default(0),
});

// A product can have many photos (different views). `position` orders them (0 = cover).
// Deleting a product removes its photos (ON DELETE CASCADE).
export const productImages = pgTable("product_images", {
  id: uuid("id").primaryKey().defaultRandom(),
  product_id: uuid("product_id").references(() => products.id, { onDelete: "cascade" }),
  position: integer("position").notNull().default(0),
  data: bytea("data").notNull(),
  mime: text("mime").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
