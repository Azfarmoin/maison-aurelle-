import { NextResponse } from "next/server"; import { serverClient } from "@/lib/supabase/server"; import { adminClient } from "@/lib/supabase/admin"; import { supabaseConfigured } from "@/lib/supabase/env"; import { limited, clientIp } from "@/lib/rateLimit";
export const dynamic = "force-dynamic";
const err = (m: string, s: number) => NextResponse.json({ error: m }, { status: s });
/** Owner-only. kind "cancel": immediate while received/preparing (stock restored atomically). kind "return": request for admin approval once delivered. */
export async function POST(req: Request, { params }: { params: { id: string } }) {
  if (!supabaseConfigured()) return err("Not configured.", 503); if (limited("req:" + clientIp(req), 10, 60_000)) return err("Too many attempts.", 429);
  const sb = serverClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) return err("Sign in to manage this order.", 401);
  let b: any; try { b = await req.json(); } catch { return err("Invalid request.", 400); }
  const kind = b?.kind, reason = String(b?.reason ?? "").trim(); if (kind !== "cancel" && kind !== "return") return err("Invalid request.", 400); if (reason.length < 3 || reason.length > 500) return err("Please give a short reason.", 400);
  const { data: o } = await sb.from("orders").select("id,status").eq("id", params.id).maybeSingle(); if (!o) return err("Order not found.", 404);   // RLS: own orders only
  const db = adminClient(); if (!db) return err("Server is missing SUPABASE_SERVICE_ROLE_KEY.", 503);
  if (kind === "cancel") {
    if (!["received", "preparing"].includes((o as any).status)) return err("This order can no longer be cancelled.", 409);
    const { error } = await db.rpc("cancel_order", { p_order: params.id, p_user: user.id, p_reason: reason });
    if (error) return /not_cancellable/.test(error.message) ? err("This order can no longer be cancelled.", 409) : /not_found/.test(error.message) ? err("Order not found.", 404) : err("Could not cancel the order.", 500);
    return NextResponse.json({ status: "cancelled" });
  }
  if ((o as any).status !== "delivered") return err("Returns open once an order is delivered.", 409);
  const { error } = await db.from("return_requests").insert({ order_id: params.id, user_id: user.id, kind: "return", reason });
  if (error) return /duplicate|unique|23505/i.test(error.message + (error.code ?? "")) ? err("A return was already requested for this order.", 409) : err("Couldn't send the request.", 500);
  return NextResponse.json({ status: "requested" }, { status: 201 });
}
export async function GET(_: Request, { params }: { params: { id: string } }) {
  if (!supabaseConfigured()) return NextResponse.json({ requests: [] }); const sb = serverClient();
  const { data } = await sb.from("return_requests").select("kind,status,reason,created_at").eq("order_id", params.id).order("created_at", { ascending: false }); return NextResponse.json({ requests: data ?? [] });
}
