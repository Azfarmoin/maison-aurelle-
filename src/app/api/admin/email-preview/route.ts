import { requireAdmin } from "@/lib/admin"; import { renderOrderEmail } from "@/lib/email";
export const dynamic = "force-dynamic";
export async function GET(req: Request) { const a = await requireAdmin(); if (a.error) return a.error; const id = new URL(req.url).searchParams.get("order") ?? "";
  const { data } = await a.db.from("orders").select("*, order_lines(*)").eq("id", id).maybeSingle(); if (!data) return new Response("Order not found", { status: 404 });
  return new Response(renderOrderEmail(data as any).html, { headers: { "content-type": "text/html; charset=utf-8", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'", "cache-control": "no-store" } }); }
