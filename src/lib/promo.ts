// Pure promo / gift maths shared by the API (authoritative) and the checkout UI (preview).
export interface Promo { code: string; kind: "percent" | "fixed" | "freeship"; value: number; min_subtotal: number; active: boolean; expires_at?: string | null }
export const GIFT_WRAP_FEE = 8;
export const normCode = (s: unknown) => String(s ?? "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 24);
export type PromoOutcome = { ok: true; discount: number; freeShip: boolean; label: string } | { ok: false; error: string };
export function evalPromo(p: Promo | null | undefined, subtotal: number, now = new Date()): PromoOutcome {
  if (!p || !p.active) return { ok: false, error: "That code isn't valid." };
  if (p.expires_at && new Date(p.expires_at) < now) return { ok: false, error: "That code has expired." };
  if (subtotal < Number(p.min_subtotal)) return { ok: false, error: `This code needs a bag of at least $${Number(p.min_subtotal)}.` };
  if (p.kind === "freeship") return { ok: true, discount: 0, freeShip: true, label: "Free standard shipping" };
  const raw = p.kind === "percent" ? Math.round(subtotal * Number(p.value)) / 100 : Number(p.value);
  const discount = Math.min(subtotal, Math.round(raw * 100) / 100);
  return { ok: true, discount, freeShip: false, label: p.kind === "percent" ? `${Number(p.value)}% off` : `$${Number(p.value)} off` };
}
