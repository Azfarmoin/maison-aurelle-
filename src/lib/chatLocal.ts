// Zero-token "local brain": answers the common questions without calling any model.
// Anything it cannot answer confidently returns null and goes to Gemini (with a tiny prompt).
import { products, categories, getBrand, bestsellers } from "@/lib/catalog"; import type { Product } from "@/lib/types";
export interface Chip { title: string; slug: string; price: number; img?: string }
export interface Local { text: string; chips?: Chip[]; suggest?: string[] }
const minPrice = (p: Product) => Math.min(...p.variants.map((v) => v.price ?? p.basePrice));
export const toChip = (p: Product): Chip => ({ title: p.title, slug: p.slug, price: minPrice(p), img: p.imageUrls?.[0] });
const STOP = new Set("the and for with you your are can what which have has any some how much does about from that this was were show find need want like please looking tell give get one me my an of to in on is it do be at or as under below less than over cheap something anything something there got stock sell sells selling buy shop store maison aurelle hi hello hey".split(" "));
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9$\s.]/g, " ").replace(/\s+/g, " ").trim();
export const budgetOf = (t: string): number | null => { const m = t.toLowerCase().match(/(?:under|below|less than|up to|max(?:imum)?|within|<)\s*\$?\s*(\d[\d,]*)/) || t.match(/\$\s*(\d[\d,]*)\s*(?:or less|max)/i); return m ? Number(m[1].replace(/,/g, "")) : null; };
/** Needs reasoning/advice → leave to the model. */
const COMPLEX = /\b(compare|comparison|versus|vs|difference|better|best for|which (?:is|one|should)|recommend|suggest|advice|should i|why|how (?:do|to|long|can)|wash|clean|style|styling|pair|match|occasion|wedding|interview|sustainab|ethic|material|made of|fit|size|sizing|warm|waterproof)\b/i;
const rules: { re: RegExp; reply: Local }[] = [
  { re: /^(hi|hello|hey|good (morning|afternoon|evening))\b[\s!.]*$/, reply: { text: "Hello, I'm Aurelle. Tell me what you're looking for, or ask about shipping or an order.", suggest: ["A gift under $300", "Shipping", "Where is my order?"] } },
  { re: /^(thanks|thank you|thx|cheers|great|perfect|ok(ay)?)\b[\s!.]*$/, reply: { text: "You're welcome. Anything else I can find for you?" } },
  { re: /\b(shipping|delivery cost|deliver(y)? fee|how long.*(ship|deliver)|express)\b/, reply: { text: "Standard shipping is $20, and free on orders over $500. Express is $45. This is a prototype, so no real parcels are sent and delivery dates are not promised.", suggest: ["Returns", "Payment"] } },
  { re: /\b(return|refund|exchange|send back)\b/, reply: { text: "A returns policy isn't available yet in this prototype." } },
  { re: /\b(pay|payment|card|checkout|credit)\b/, reply: { text: "Payment isn't connected in this prototype. Checkout creates a demo order only, and no money is taken." } },
  { re: /\b(contact|phone|call you|email you|human|agent|support)\b/, reply: { text: "This is a prototype without a live support team. The Help page has the details, and I can answer product and shipping questions here.", suggest: ["Shipping"] } },
];
const hayOf = (p: Product) => `${p.title} ${getBrand(p.brandId).name} ${categories.find((c) => c.id === p.categoryId)?.name ?? ""} ${p.tags.join(" ")} ${Object.values(p.attrs).join(" ")} ${p.colors.map((c) => c.name).join(" ")}`.toLowerCase();
const termsOf = (t: string) => Array.from(new Set(t.replace(/\$?\d[\d,.]*/g, " ").split(" ").filter((w) => w.length > 2 && !STOP.has(w)))).map((w) => w.replace(/s$/, ""));
const bestOne = (part: string, strict = false): Product | null => { const ts = termsOf(part); if (!ts.length) return null; let b: Product | null = null, bh = 0; for (const p of products) { const h = strict ? p.title.toLowerCase() : hayOf(p); let n = 0; for (const w of ts) if (h.includes(w)) n++; if (n > bh || (n === bh && b && n > 0 && p.sales > b.sales)) { b = p; bh = n; } } return bh >= Math.ceil(ts.length * 0.6) ? b : null; };
const specs = (p: Product) => `${p.title}: from $${minPrice(p)}${Object.entries(p.attrs).slice(0, 3).map(([k, v]) => `, ${k} ${v}`).join("")}`;
function compare(t: string): Local | null {
  const parts = t.replace(/\b(compare|comparison|difference between|differences between|the|these|which|is|better)\b/g, " ").split(/\bvs\.?\b|\bversus\b|\band\b|\bor\b|,/).map((x) => x.trim()).filter(Boolean);
  if (parts.length !== 2) return null; const a = bestOne(parts[0]), b = bestOne(parts[1]); if (!a || !b || a.id === b.id) return null;
  return { text: `${specs(a)}.\n${specs(b)}.\nThese are placeholder specs in a prototype.`, chips: [toChip(a), toChip(b)], suggest: ["Shipping"] };
}
function care(t: string): Local | null {
  if (!/\b(care|wash|clean)\b/.test(t)) return null; const q = t.replace(/\b(care|wash|clean|how|do|i|for|my|to)\b/g, " "); const ts = termsOf(q); const hits = ts.length ? products.filter((x) => x.title.toLowerCase().replace(/ ii$/, "").split(" ").map((w) => w.replace(/s$/, "")).every((w) => ts.includes(w))) : []; if (new Set(hits.map((x) => x.title.replace(/ II$/, ""))).size !== 1) return null; const p = hits[0]; const c = p && (p.attrs.care ?? p.attrs.Care);
  return p && c ? { text: `${p.title}: ${c}. Always check the label too (placeholder copy in this prototype).`, chips: [toChip(p)] } : null;
}
export function localAnswer(text: string): Local | null {
  const t = norm(text); if (!t) return null;
  for (const r of rules) if (r.re.test(t)) return r.reply;
  if (/\b(compare|comparison|vs|versus|difference)\b|\bor\b.*\?/.test(t) || /\b(better|which)\b/.test(t)) { const c = compare(t); if (c) return c; }
  const cr = care(t); if (cr) return cr;
  if (COMPLEX.test(t)) return null;
  const budget = budgetOf(t);
  const terms = Array.from(new Set(t.replace(/\$?\d[\d,.]*/g, " ").split(" ").filter((w) => w.length > 2 && !STOP.has(w)))).map((w) => w.replace(/s$/, ""));
  if (!terms.length && budget === null) return null;
  const scored = products.map((p) => {
    const hay = `${p.title} ${getBrand(p.brandId).name} ${categories.find((c) => c.id === p.categoryId)?.name ?? ""} ${p.tags.join(" ")} ${Object.values(p.attrs).join(" ")} ${p.colors.map((c) => c.name).join(" ")}`.toLowerCase();
    let hits = 0; for (const w of terms) if (hay.includes(w)) hits++;
    return { p, hits };
  }).filter((x) => (budget === null || minPrice(x.p) <= budget));
  const need = terms.length ? Math.max(1, Math.ceil(terms.length * 0.6)) : 0;
  let pool = scored.filter((x) => x.hits >= need && (terms.length ? x.hits > 0 : true));
  // gift/discovery wording with no product word: fall back to bestsellers within budget
  if (!pool.length && budget !== null && terms.every((w) => /^(gift|present|idea)/.test(w))) pool = scored;
  if (!pool.length) return null;
  const top = pool.sort((a, b) => b.hits - a.hits || b.p.sales - a.p.sales).slice(0, 4).map((x) => x.p);
  const where = budget !== null ? ` under $${budget.toLocaleString("en-US")}` : "";
  return { text: top.length === 1 ? `Here's the one that fits${where}. Tap it for details.` : `Here are ${top.length} that fit${where}. Tap one for details.`, chips: top.map(toChip), suggest: budget === null ? ["Under $500", "Shipping"] : ["Shipping"] };
}
export function orderReply(orders: { id: string; status: string; total: number; created_at: string; lines: { title: string; qty: number }[] }[] | null): Local {
  if (orders === null) return { text: "Sign in and I can look up your orders. This prototype only shows your own account's orders.", suggest: ["Shipping"] };
  if (!orders.length) return { text: "You have no orders yet.", suggest: ["A gift under $300"] };
  const o = orders[0];
  const more = orders.length > 1 ? ` (${orders.length - 1} earlier order${orders.length > 2 ? "s" : ""} are in your account page)` : "";
  return { text: `Your latest order ${o.id} is "${o.status}", $${o.total.toLocaleString("en-US")}, placed ${o.created_at.slice(0, 10)}: ${o.lines.map((l) => `${l.qty}× ${l.title}`).join(", ")}.${more}` };
}
export const popular = () => bestsellers(4).map(toChip);
/** Order-status intent (shipping/delivery policy questions are FAQs, not order lookups). */
export const asksOrders = (t: string) => /\b(orders?|tracking|track|parcel|shipped|AUR-[A-Z0-9]+)\b/i.test(t);
