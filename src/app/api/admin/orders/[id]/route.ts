import { NextResponse } from "next/server"; import { requireAdmin } from "@/lib/admin";
const OK = ["received", "preparing", "dispatched", "delivered", "cancelled", "returned"];
export async function PATCH(req: Request, { params }: { params: { id: string } }) { const a = await requireAdmin(); if (a.error) return a.error;
  const b = await req.json().catch(() => ({})); if (!OK.includes(b?.status)) return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  const { data: o } = await a.db.from("orders").select("status").eq("id", params.id).maybeSingle(); if (!o) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { error } = await a.db.from("orders").update({ status: b.status }).eq("id", params.id);
  return error ? NextResponse.json({ error: "Failed" }, { status: 500 }) : NextResponse.json({ ok: true }); }
