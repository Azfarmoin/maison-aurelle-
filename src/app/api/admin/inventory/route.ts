import { NextResponse } from "next/server"; import { requireAdmin } from "@/lib/admin"; import { lookupSku } from "@/lib/orderPricing";
export const dynamic = "force-dynamic";
export async function GET() { const a = await requireAdmin(); if (a.error) return a.error;
  const { data, error } = await a.db.from("inventory").select("sku, product_id, stock").order("stock", { ascending: true }).limit(60);
  return error ? NextResponse.json({ error: "Failed" }, { status: 500 }) : NextResponse.json({ items: (data ?? []).map((r: any) => ({ ...r, title: lookupSku(r.sku)?.p.title ?? r.sku })) }); }
export async function PATCH(req: Request) { const a = await requireAdmin(); if (a.error) return a.error;
  const b = await req.json().catch(() => ({})); const stock = Number(b?.stock);
  if (!lookupSku(String(b?.sku)) || !Number.isInteger(stock) || stock < 0 || stock > 100000) return NextResponse.json({ error: "Invalid" }, { status: 400 });
  const { error } = await a.db.from("inventory").update({ stock, updated_at: new Date().toISOString() }).eq("sku", b.sku);
  return error ? NextResponse.json({ error: "Failed" }, { status: 500 }) : NextResponse.json({ ok: true }); }
