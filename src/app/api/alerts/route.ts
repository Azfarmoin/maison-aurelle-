import { NextResponse } from "next/server"; import { serverClient } from "@/lib/supabase/server"; import { adminClient } from "@/lib/supabase/admin"; import { supabaseConfigured } from "@/lib/supabase/env"; import { limited, clientIp } from "@/lib/rateLimit"; import { products } from "@/data/catalog";
export const dynamic = "force-dynamic";
const err = (m: string, s: number) => NextResponse.json({ error: m }, { status: s });
export async function POST(req: Request) {
  if (limited("alert:" + clientIp(req), 10, 60_000)) return err("Too many attempts.", 429);
  const db = supabaseConfigured() ? adminClient() : null; if (!db) return err("Alerts aren't available right now.", 503);
  let b: any; try { b = await req.json(); } catch { return err("Invalid request.", 400); }
  const product_id = String(b?.product_id ?? ""), email = String(b?.email ?? "").trim().toLowerCase();
  if (!products.some((p) => p.id === product_id)) return err("Unknown product.", 400); if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 254) return err("Enter a valid email.", 400);
  const { data: { user } } = await serverClient().auth.getUser();
  const { error } = await db.from("stock_alerts").upsert({ product_id, email, user_id: user?.id ?? null }, { onConflict: "product_id,email", ignoreDuplicates: true });
  return error ? err("Couldn't save your alert.", 500) : NextResponse.json({ ok: true }, { status: 201 });
}
