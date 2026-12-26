import { NextResponse } from "next/server"; import { requireAdmin } from "@/lib/admin";
export const dynamic = "force-dynamic";
export async function GET() { const a = await requireAdmin(); if (a.error) return a.error;
  const { data, error } = await a.db.from("return_requests").select("*").order("created_at", { ascending: false }).limit(200);
  return error ? NextResponse.json({ error: "Failed" }, { status: 500 }) : NextResponse.json({ requests: data }); }
/** Approve/reject a return request. Approving sets the order to "returned" and puts the stock back. */
export async function PATCH(req: Request) { const a = await requireAdmin(); if (a.error) return a.error;
  let b: any; try { b = await req.json(); } catch { return NextResponse.json({ error: "Invalid" }, { status: 400 }); }
  const id = Number(b?.id), status = b?.status; if (!Number.isInteger(id) || !["approved", "rejected"].includes(status)) return NextResponse.json({ error: "Invalid" }, { status: 400 });
  const { data: r } = await a.db.from("return_requests").select("*").eq("id", id).maybeSingle(); if (!r || (r as any).kind !== "return" || (r as any).status !== "requested") return NextResponse.json({ error: "Not an open return request" }, { status: 409 });
  if (status === "approved") { const { data: lines } = await a.db.from("order_lines").select("sku,qty").eq("order_id", (r as any).order_id);
    for (const l of (lines ?? []) as any[]) { const { data: inv } = await a.db.from("inventory").select("stock").eq("sku", l.sku).maybeSingle(); if (inv) await a.db.from("inventory").update({ stock: (inv as any).stock + l.qty }).eq("sku", l.sku); }
    await a.db.from("orders").update({ status: "returned" }).eq("id", (r as any).order_id); }
  await a.db.from("return_requests").update({ status }).eq("id", id); return NextResponse.json({ ok: true }); }
