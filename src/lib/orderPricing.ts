// Pure, server-trusted order pricing. The client only supplies sku + qty; prices come from the catalog.
import { products } from "@/data/catalog"; import { evalPromo, GIFT_WRAP_FEE, type Promo } from "@/lib/promo";
export type Shipping = "standard" | "express";
export interface PricedLine { sku: string; product_id: string; title: string; variant: string; qty: number; unit_price: number }
export interface Priced { lines: PricedLine[]; subtotal: number; shipping_cost: number; total: number; discount: number; gift_fee: number; promo_code: string }
export interface PriceOpts { promo?: Promo | null; giftWrap?: boolean }
const bySku = new Map(products.flatMap((p) => p.variants.map((v) => [v.sku, { p, v }] as const)));
export const shippingCost = (subtotal: number, s: Shipping) => (s === "express" ? 45 : subtotal >= 500 ? 0 : 20);
export const lookupSku = (sku: string) => bySku.get(sku);

export function priceOrder(input: unknown, shipping: Shipping, opts: PriceOpts = {}): { ok: true; value: Priced } | { ok: false; error: string } {
  if (!Array.isArray(input) || input.length === 0) return { ok: false, error: "Your bag is empty." };
  if (input.length > 40) return { ok: false, error: "Too many lines." };
  const merged = new Map<string, number>();
  for (const raw of input) {
    const sku = typeof raw?.sku === "string" ? raw.sku : ""; const qty = Number(raw?.qty);
    if (!bySku.has(sku)) return { ok: false, error: "An item in your bag is no longer available." };
    if (!Number.isInteger(qty) || qty < 1 || qty > 10) return { ok: false, error: "Invalid quantity." };
    merged.set(sku, (merged.get(sku) ?? 0) + qty);
  }
  const lines: PricedLine[] = [];
  for (const [sku, qty] of Array.from(merged)) {
    if (qty > 10) return { ok: false, error: "Invalid quantity." };
    const { p, v } = bySku.get(sku)!;
    lines.push({ sku, product_id: p.id, title: p.title, variant: [v.color, v.size, v.material].filter(Boolean).join(" · "), qty, unit_price: v.price ?? p.basePrice });
  }
  const subtotal = lines.reduce((a, l) => a + l.qty * l.unit_price, 0); let sc = shippingCost(subtotal, shipping); let discount = 0; let code = "";
  if (opts.promo) { const r = evalPromo(opts.promo, subtotal); if (!r.ok) return { ok: false, error: r.error }; discount = r.discount; code = opts.promo.code; if (r.freeShip && shipping === "standard") sc = 0; }
  const gift_fee = opts.giftWrap ? GIFT_WRAP_FEE : 0; const total = Math.round((subtotal - discount + sc + gift_fee) * 100) / 100;
  return { ok: true, value: { lines, subtotal, shipping_cost: sc, total, discount, gift_fee, promo_code: code } };
}

export function validateCheckout(b: any): { ok: true; value: { email: string; name: string; address: string; shipping: Shipping; gift_wrap: boolean; gift_note: string } } | { ok: false; error: string } {
  const email = String(b?.email ?? "").trim(), name = String(b?.name ?? "").trim(), address = String(b?.address ?? "").trim();
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 254) return { ok: false, error: "Enter a valid email." };
  if (name.length < 2 || name.length > 120) return { ok: false, error: "Enter your full name." };
  if (address.length < 8 || address.length > 400) return { ok: false, error: "Enter your delivery address." };
  if (b?.shipping !== "standard" && b?.shipping !== "express") return { ok: false, error: "Choose a shipping method." };
  const gift_note = String(b?.giftNote ?? "").trim(); if (gift_note.length > 200) return { ok: false, error: "Gift note is limited to 200 characters." };
  return { ok: true, value: { email, name, address, shipping: b.shipping, gift_wrap: !!b?.giftWrap, gift_note } };
}
