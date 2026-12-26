import { NextResponse } from "next/server"; import { adminClient } from "@/lib/supabase/admin"; import { supabaseConfigured } from "@/lib/supabase/env"; import { evalPromo, normCode } from "@/lib/promo"; import { limited, clientIp } from "@/lib/rateLimit";
export const dynamic = "force-dynamic";
/** Preview a promo code for the checkout UI. The order route re-validates; this never trusts the client. */
export async function GET(req: Request) {
  if (limited("promo:" + clientIp(req), 30, 60_000)) return NextResponse.json({ ok: false, error: "Too many attempts." }, { status: 429 });
  const u = new URL(req.url); const code = normCode(u.searchParams.get("code")); const subtotal = Number(u.searchParams.get("subtotal"));
  if (!code || !Number.isFinite(subtotal) || subtotal < 0) return NextResponse.json({ ok: false, error: "Enter a code." }, { status: 400 });
  const db = supabaseConfigured() ? adminClient() : null; if (!db) return NextResponse.json({ ok: false, error: "Promo codes aren't available right now." }, { status: 503 });
  const { data } = await db.from("promo_codes").select("*").eq("code", code).maybeSingle();
  const r = evalPromo(data as any, subtotal); return NextResponse.json(r, { status: r.ok ? 200 : 404 });
}
