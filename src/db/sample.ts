import type { products } from "./schema";

// 6 realistic sample products (2 per category) so the storefront looks complete on first run.
export const SAMPLE_PRODUCTS: (typeof products.$inferInsert)[] = [
  {
    name: "Kanchipuram Pure Silk Saree",
    category: "Sarees",
    price: 8450,
    description: "Handwoven pure mulberry silk with a contrast zari border and rich pallu. 6.3m with blouse piece.",
    in_stock: true,
  },
  {
    name: "Soft Silk Festive Saree",
    category: "Sarees",
    price: 3250,
    description: "Lightweight soft silk with gold checks and a jacquard border. Easy to drape for all-day wear.",
    in_stock: true,
  },
  {
    name: "Premium Cotton Shirting (per metre)",
    category: "Suiting and Shirting",
    price: 320,
    description: "Fine-count breathable cotton shirting in a soft sky blue. Priced per metre; 2.5m makes a full shirt.",
    in_stock: true,
  },
  {
    name: "Poly-Viscose Suiting (per metre)",
    category: "Suiting and Shirting",
    price: 540,
    description: "Wrinkle-resistant poly-viscose suiting in charcoal grey with a subtle self-stripe. Priced per metre.",
    in_stock: false,
  },
  {
    name: "Cotton Kurti Material (3-piece)",
    category: "Dress and Others",
    price: 1150,
    description: "Printed cotton top, matching bottom and dupatta. Comfortable daily-wear unstitched dress material.",
    in_stock: true,
  },
  {
    name: "Festive Lehenga Dress Material",
    category: "Dress and Others",
    price: 2890,
    description: "Georgette lehenga material with embroidered yoke and sequined dupatta. Unstitched, ready to tailor.",
    in_stock: true,
  },
];
