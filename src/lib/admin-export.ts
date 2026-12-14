// Client-only helpers to export a price list. The CSV opens in Excel/Sheets; the print view
// uses the browser's "Save as PDF" so no PDF library is needed.
import { STORE, formatPrice, productsToCsv, type Product } from "./catalog";

/** Download the given products as a CSV price list (with a BOM so Excel reads ₹/UTF-8 correctly). */
export function downloadProductsCsv(products: Product[]): void {
  const csv = productsToCsv(products);
  const blob = new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `srivalli-price-list-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);
}

/** Open a clean, printable price list in a new tab and trigger print (user can Save as PDF).
 * Returns false if the browser blocked the popup. */
export function printPriceList(products: Product[]): boolean {
  const today = new Date().toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" });
  const rows = products
    .map(
      (p) =>
        `<tr><td>${escapeHtml(p.name)}</td><td>${escapeHtml(p.category)}</td><td class="r">${escapeHtml(
          formatPrice(p.price),
        )}</td><td>${p.in_stock ? "In stock" : "Out of stock"}</td></tr>`,
    )
    .join("");

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>${escapeHtml(STORE.name)} — Price List</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; color: #1a1a1a; margin: 32px; }
  h1 { margin: 0 0 2px; font-size: 24px; color: #7a1e1e; }
  .sub { color: #555; font-size: 13px; margin: 0 0 16px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #ddd; }
  th { background: #faf7f2; text-transform: uppercase; font-size: 11px; letter-spacing: .04em; color: #555; }
  td.r, th.r { text-align: right; white-space: nowrap; }
  tfoot td { border: 0; color: #777; font-size: 11px; padding-top: 14px; }
  @media print { body { margin: 12mm; } }
</style></head><body>
<h1>${escapeHtml(STORE.name)}</h1>
<p class="sub">${escapeHtml(STORE.address)} · ${escapeHtml(STORE.phoneDisplay)} · ${escapeHtml(today)}</p>
<table>
  <thead><tr><th>Product</th><th>Category</th><th class="r">Price</th><th>Availability</th></tr></thead>
  <tbody>${rows || '<tr><td colspan="4">No products.</td></tr>'}</tbody>
  <tfoot><tr><td colspan="4">Prices are for reference and may change. Purchases are made at our store.</td></tr></tfoot>
</table>
<script>window.onload = function(){ window.focus(); window.print(); };</script>
</body></html>`;

  const w = window.open("", "_blank");
  if (!w) return false;
  w.document.open();
  w.document.write(html);
  w.document.close();
  return true;
}
