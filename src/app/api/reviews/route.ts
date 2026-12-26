import { NextResponse } from "next/server"; import { serverClient } from "@/lib/supabase/server"; import { adminClient } from "@/lib/supabase/admin"; import { supabaseConfigured } from "@/lib/supabase/env"; import { limited, clientIp } from "@/lib/rateLimit"; import { products } from "@/data/catalog";
export const dynamic = "force-dynamic";
const err = (m: string, s: number) => NextResponse.json({ error: m }, { status: s });
export async function GET(req: Request) {
  const pid = new URL(req.url).searchParams.get("product") ?? ""; if (!products.some((p) => p.id === pid)) return err("Unknown product.", 400);
  if (!supabaseConfigured()) return NextResponse.json({ reviews: [], count: 0, average: 0, configured: false });
  const { data, error } = await serverClient().from("reviews").select("id,author,rating,title,body,created_at").eq("product_id", pid).order("created_at", { ascending: false }).limit(50);
  if (error) return NextResponse.json({ reviews: [], count: 0, average: 0, configured: true });
  const list = (data ?? []).map((r: any) => ({ id: r.id, author: r.author, rating: r.rating, title: r.title, body: r.body, created_at: r.created_at }));
  const n = list.length; const avg = n ? Math.round((list.reduce((a: number, r: any) => a + r.rating, 0) / n) * 10) / 10 : 0;
  return NextResponse.json({ reviews: list, count: n, average: avg, configured: true });
}
export async function POST(req: Request) {
  if (!supabaseConfigured()) return err("Reviews aren't available right now.", 503);
  if (limited("review:" + clientIp(req), 8, 60_000)) return err("Too many attempts. Try again shortly.", 429);
  const sb = serverClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) return err("Sign in to write a review.", 401);
  let b: any; try { b = await req.json(); } catch { return err("Invalid request.", 400); }
  const product_id = String(b?.product_id ?? ""), rating = Number(b?.rating), title = String(b?.title ?? "").trim().slice(0, 100), body = String(b?.body ?? "").trim();
  if (!products.some((p) => p.id === product_id)) return err("Unknown product.", 400);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return err("Choose a rating from 1 to 5.", 400);
  if (body.length < 10 || body.length > 1500) return err("Please write at least 10 characters.", 400);
  // verified purchase: one of the user's own (RLS-scoped) non-cancelled orders contains this product
  const { data: ords } = await sb.from("orders").select("id,status,order_lines(product_id)").neq("status", "cancelled").neq("status", "returned").limit(200);
  const hit = (ords ?? []).find((o: any) => (o.order_lines ?? []).some((l: any) => l.product_id === product_id));
  if (!hit) return err("Only customers who ordered this piece can review it.", 403);
  const db = adminClient(); if (!db) return err("Server is missing SUPABASE_SERVICE_ROLE_KEY.", 503);
  const first = String(user.user_metadata?.name ?? user.email?.split("@")[0] ?? "Customer").trim().split(/\s+/)[0].slice(0, 30) || "Customer";
  const { error } = await db.from("reviews").insert({ product_id, user_id: user.id, order_id: (hit as any).id, author: first, rating, title, body });
  if (error) return /duplicate|unique|23505/i.test(error.message + (error.code ?? "")) ? err("You've already reviewed this piece.", 409) : err("Couldn't save your review.", 500);
  return NextResponse.json({ ok: true }, { status: 201 });
}
