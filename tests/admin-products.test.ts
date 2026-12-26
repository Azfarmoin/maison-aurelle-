import assert from "node:assert/strict";
import { validateAdminProduct, buildAdminProduct } from "../src/lib/adminProductInput";
import { products } from "../src/data/catalog";
import { search } from "../src/lib/catalog";

let n = 0; const t = (name: string, f: () => void) => { f(); n++; console.log("PASS", name); };
const base = {
  title: "Cashmere Mid-Length Coat", brandId: "aurelle", categoryId: "women-coats",
  basePrice: 1450, compareAt: 1800, stock: 7, sizes: ["S", "M"],
  colors: [{ name: "Chalk", hex: "#e4e4de" }], materials: [],
  attrs: { fabric: "Cashmere", care: "Dry clean only" }, collectionIds: ["winter-26"],
  imageUrls: ["/uploads/products/sample.jpg"], description: "A quiet coat.",
};
t("valid input builds a catalog product with SKUs", () => {
  const v = validateAdminProduct(base); assert.ok(v.ok); if (!v.ok) return;
  const p = buildAdminProduct(v.value, "p-admin-test", "ABC123");
  assert.equal(p.title, base.title); assert.equal(p.basePrice, 1450); assert.equal(p.compareAt, 1800);
  assert.equal(p.variants.length, 2); assert.equal(p.variants[0].sku, "ADM-ABC123-0");
  assert.ok(p.variants.every((x) => x.stock === 7));
  assert.equal(p.slug, "cashmere-mid-length-coat-p-admin-test");
  assert.equal(p.imageUrls?.[0], "/uploads/products/sample.jpg");
  assert.equal(p.attrs.fabric, "Cashmere"); assert.equal(p.seo.description, "A quiet coat.");
  assert.deepEqual(p.collectionIds, ["winter-26"]); assert.equal(p.kind, "variant");
});
t("product joins catalog and search", () => {
  const v = validateAdminProduct(base); assert.ok(v.ok); if (!v.ok) return;
  const p = buildAdminProduct(v.value, "p-admin-test", "ABC123");
  products.push(p);
  try {
    assert.ok(products.some((x) => x.id === "p-admin-test"));
    const found = search("Cashmere Mid-Length Coat").products;
    assert.ok(found.some((x) => x.id === "p-admin-test"));
  } finally { products.pop(); }
});
t("rejects bad prices, stock, brands, colours and image paths", () => {
  assert.equal(validateAdminProduct({ ...base, basePrice: 0 }).ok, false);
  assert.equal(validateAdminProduct({ ...base, compareAt: 1000 }).ok, false);
  assert.equal(validateAdminProduct({ ...base, stock: -1 }).ok, false);
  assert.equal(validateAdminProduct({ ...base, stock: 1.5 }).ok, false);
  assert.equal(validateAdminProduct({ ...base, title: "x" }).ok, false);
  assert.equal(validateAdminProduct({ ...base, brandId: "unknown" }).ok, false);
  assert.equal(validateAdminProduct({ ...base, categoryId: "unknown" }).ok, false);
  assert.equal(validateAdminProduct({ ...base, colors: [{ name: "Red", hex: "red" }] }).ok, false);
  assert.equal(validateAdminProduct({ ...base, imageUrls: ["https://evil.test/x.jpg"] }).ok, false);
  assert.equal(validateAdminProduct({ ...base, imageUrls: ["/uploads/products/../x.jpg"] }).ok, false);
});
t("unknown attribute keys and collections are dropped", () => {
  const v = validateAdminProduct({ ...base, attrs: { fabric: "Wool", bogus: "x" }, collectionIds: ["winter-26", "fake"] });
  assert.ok(v.ok); if (!v.ok) return;
  assert.deepEqual(v.value.attrs, { fabric: "Wool" }); assert.deepEqual(v.value.collectionIds, ["winter-26"]);
});
console.log(`${n} admin product checks passed`);
