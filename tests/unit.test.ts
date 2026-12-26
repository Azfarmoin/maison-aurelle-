import assert from "node:assert/strict";
import { priceOrder, validateCheckout, shippingCost } from "../src/lib/orderPricing"; import { wantsOrders, cleanMessages, retrieve, buildSystem, buildCompact } from "../src/lib/chatContext"; import { localAnswer, budgetOf } from "../src/lib/chatLocal"; import { products } from "../src/data/catalog";
let n = 0; const t = (name: string, f: () => void) => { f(); n++; console.log("PASS", name); };
const sku = products[0].variants[0].sku, p0 = products[0];
t("price comes from catalog, not client", () => { const r = priceOrder([{ sku, qty: 2, price: 1 }], "standard"); assert.ok(r.ok); if (r.ok) { assert.equal(r.value.lines[0].unit_price, p0.variants[0].price ?? p0.basePrice); assert.equal(r.value.subtotal, 2 * (p0.variants[0].price ?? p0.basePrice)); } });
t("duplicate skus merge", () => { const r = priceOrder([{ sku, qty: 3 }, { sku, qty: 4 }], "standard"); assert.ok(r.ok && r.value.lines.length === 1 && r.value.lines[0].qty === 7); });
t("merged qty over 10 rejected", () => assert.equal(priceOrder([{ sku, qty: 6 }, { sku, qty: 6 }], "standard").ok, false));
t("rejects bad sku/qty/empty", () => { for (const x of [[], [{ sku: "nope", qty: 1 }], [{ sku, qty: 0 }], [{ sku, qty: 1.5 }], [{ sku, qty: -1 }], "x", null]) assert.equal(priceOrder(x, "standard").ok, false); });
t("shipping rules", () => { assert.equal(shippingCost(499, "standard"), 20); assert.equal(shippingCost(500, "standard"), 0); assert.equal(shippingCost(900, "express"), 45); });
t("checkout validation", () => { assert.equal(validateCheckout({ email: "a", name: "Ada L", address: "1 Long Street", shipping: "standard" }).ok, false); assert.equal(validateCheckout({ email: "a@b.co", name: "Ada L", address: "1 Long Street", shipping: "drone" }).ok, false); assert.ok(validateCheckout({ email: "a@b.co", name: "Ada L", address: "1 Long Street", shipping: "express" }).ok); });
t("cleanMessages trims, caps, enforces user-last", () => { assert.equal(cleanMessages([{ role: "system", content: "x" }]), null); assert.equal(cleanMessages([{ role: "user", content: "hi" }, { role: "assistant", content: "yo" }]), null); const m = cleanMessages([{ role: "assistant", content: "stray" }, { role: "user", content: "x".repeat(5000) }])!; assert.equal(m.length, 1); assert.equal(m[0].content.length, 500); assert.equal(cleanMessages(Array.from({ length: 30 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: "a" + i })).concat([{ role: "user", content: "last" }]))!.length <= 6, true); });
t("retrieve finds relevant products from a sentence", () => { const r = retrieve("do you have a trench coat in ecru?"); assert.ok(r.some((p) => /trench/i.test(p.title))); });
t("retrieve falls back to bestsellers", () => assert.ok(retrieve("zzzz qqqq").length > 0));
t("system prompt contains guardrails, catalog and account state", () => { const s = buildSystem(retrieve("backpack"), null); assert.match(s, /Never invent/); assert.match(s, /Daily Backpack/); assert.match(s, /not signed in/); assert.ok(!/ORDERS/.test(buildSystem(retrieve("backpack"), [], false))); const o = buildSystem([], [{ id: "AUR-1", status: "received", total: 10, created_at: "2026-01-01T00:00:00Z", lines: [{ title: "T", variant: "", qty: 1 }] }]); assert.match(o, /AUR-1/); assert.ok(wantsOrders("where is my order?") && !wantsOrders("a red coat")); assert.ok(buildSystem(retrieve("trench"), null).length < 2200); });
console.log(`${n} unit checks passed`);

t("local brain: FAQ, products, budgets; defers open-ended questions", () => {
  assert.match(localAnswer("how much is shipping?")!.text, /\$20/); assert.ok(localAnswer("hello")!.text); assert.equal(budgetOf("gift under $1,200"), 1200); assert.equal(budgetOf("a coat"), null);
  const a = localAnswer("do you have a trench coat?")!; assert.ok(a.chips![0].title.toLowerCase().includes("trench"));
  const g = localAnswer("a gift under $300")!; assert.ok(g.chips!.length > 0 && g.chips!.every((c) => c.price <= 300));
  assert.equal(localAnswer("which is better for rain?"), null); assert.equal(localAnswer("how do I wash cashmere"), null); assert.equal(localAnswer("zzzz qqqq"), null);
});
t("compact prompt is tiny", () => { const s = buildCompact(retrieve("trench coat", 3)); assert.ok(s.length < 420, String(s.length)); assert.match(s, /Never|never/); assert.ok((s.match(/\n/g) || []).length <= 4); });
