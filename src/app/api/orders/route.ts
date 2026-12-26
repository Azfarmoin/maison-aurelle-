import { NextResponse } from "next/server"; import { randomBytes } from "node:crypto";
import { adminClient } from "@/lib/supabase/admin"; import { serverClient } from "@/lib/supabase/server"; import { supabaseConfigured } from "@/lib/supabase/env";
import { priceOrder, validateCheckout } from "@/lib/orderPricing"; import { normCode } from "@/lib/promo"; import { sendOrderEmail } from "@/lib/email"; import { limited, clientIp } from "@/lib/rateLimit";
export const dynamic = "force-dynamic";
const err = (m: string, s: number) => NextResponse.json({ error: m }, { status: s });
const newId = () => { const A = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; const b = randomBytes(8); return "AUR-" + Array.from(b, (x) => A[x % A.length]).join(""); };

export async function POST(req: Request) {
  if (!supabaseConfigured()) return err("Backend not configured. See README (Supabase setup).", 503);
  const admin = adminClient(); if (!admin) return err("Server is missing SUPABASE_SERVICE_ROLE_KEY.", 503);
  if (limited("order:" + clientIp(req), Number(process.env.ORDER_RATE_MAX) || 10, 60_000)) return err("Too many attempts. Try again in a minute.", 429);
  let body: any; try { body = await req.json(); } catch { return err("Invalid request.", 400); }
  const c = validateCheckout(body); if (!c.ok) return err(c.error, 400);
  const code = normCode(body?.promo); let promo = null as any;
  if (code) { const { data } = await admin.from("promo_codes").select("*").eq("code", code).maybeSingle(); if (!data) return err("That promo code isn't valid.", 400); promo = data; }
  const priced = priceOrder(body.lines, c.value.shipping, { promo, giftWrap: c.value.gift_wrap }); if (!priced.ok) return err(priced.error, 400);
  const { data: { user } } = await serverClient().auth.getUser();
  const id = newId();
  const { error } = await admin.rpc("place_order", { p_order: { id, user_id: user?.id ?? "", ...c.value, subtotal: priced.value.subtotal, shipping_cost: priced.value.shipping_cost, total: priced.value.total, discount: priced.value.discount, promo_code: priced.value.promo_code, gift_fee: priced.value.gift_fee, lines: priced.value.lines } });
  if (error) {
    const m = /insufficient_stock:(\S+)/.exec(error.message);
    if (m) return err("Sorry, an item in your bag just sold out or has fewer pieces left than you chose. Please review your bag.", 409);
    if (/unknown_sku/.test(error.message)) return err("An item in your bag isn't available. Run the inventory seed (supabase/seed.sql) or remove it.", 409);
    console.error("place_order failed", error.message); return err("We couldn't place your order. Please try again.", 500);
  }
  void sendOrderEmail({ id, ...c.value, ...priced.value, order_lines: priced.value.lines } as any);
  return NextResponse.json({ id, ...priced.value, ...c.value }, { status: 201 });
}

export async function GET() {
  if (!supabaseConfigured()) return err("Backend not configured.", 503);
  const sb = serverClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) return err("Sign in to see your orders.", 401);
  const { data, error } = await sb.from("orders").select("*, order_lines(*)").order("created_at", { ascending: false }).limit(100); // RLS: own rows only
  if (error) return err("Couldn't load orders.", 500);
  return NextResponse.json({ orders: data });
}
