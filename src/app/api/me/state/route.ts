import { NextResponse } from "next/server"; import { serverClient } from "@/lib/supabase/server"; import { supabaseConfigured } from "@/lib/supabase/env"; import { lookupSku } from "@/lib/orderPricing"; import { products } from "@/data/catalog";
export const dynamic = "force-dynamic";
const ids = new Set(products.map((p) => p.id));
const auth = async () => { if (!supabaseConfigured()) return { sb: null, user: null }; const sb = serverClient(); const { data: { user } } = await sb.auth.getUser(); return { sb, user }; };
export async function GET() {
  const { sb, user } = await auth(); if (!sb || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data } = await sb.from("user_state").select("cart, wishlist").eq("user_id", user.id).maybeSingle();
  return NextResponse.json({ cart: data?.cart ?? [], wishlist: data?.wishlist ?? [] });
}
export async function PUT(req: Request) {
  const { sb, user } = await auth(); if (!sb || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let b: any; try { b = await req.json(); } catch { return NextResponse.json({ error: "Invalid" }, { status: 400 }); }
  const cart = (Array.isArray(b.cart) ? b.cart : []).slice(0, 60).flatMap((l: any) => { const f = lookupSku(String(l?.sku)); const q = Number(l?.qty); return f && Number.isInteger(q) && q > 0 ? [{ sku: f.v.sku, productId: f.p.id, qty: Math.min(q, 10) }] : []; });
  const wishlist = (Array.isArray(b.wishlist) ? b.wishlist : []).filter((x: unknown) => typeof x === "string" && ids.has(x)).slice(0, 300);
  const { error } = await sb.from("user_state").upsert({ user_id: user.id, cart, wishlist, updated_at: new Date().toISOString() });
  return error ? NextResponse.json({ error: "Save failed" }, { status: 500 }) : NextResponse.json({ ok: true });
}
