import { NextResponse } from "next/server";
import { adminClient } from "@/lib/supabase/admin"; import { serverClient } from "@/lib/supabase/server"; import { supabaseConfigured } from "@/lib/supabase/env"; import { limited, clientIp } from "@/lib/rateLimit";
export const dynamic = "force-dynamic";
const nf = () => NextResponse.json({ error: "Order not found." }, { status: 404 });
// Readable by its owner (session) or by someone who knows the order id AND the order email (guest checkout).
export async function GET(req: Request, { params }: { params: { id: string } }) {
  if (!supabaseConfigured()) return NextResponse.json({ error: "Backend not configured." }, { status: 503 });
  if (limited("olook:" + clientIp(req), 30, 60_000)) return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  const admin = adminClient(); if (!admin) return NextResponse.json({ error: "Server not configured." }, { status: 503 });
  const email = new URL(req.url).searchParams.get("email")?.trim().toLowerCase() ?? "";
  const { data: { user } } = await serverClient().auth.getUser();
  const { data } = await admin.from("orders").select("*, order_lines(*)").eq("id", params.id).maybeSingle();
  if (!data) return nf();
  const owner = !!user && data.user_id === user.id; const guest = !!email && data.email.toLowerCase() === email;
  return owner || guest ? NextResponse.json({ order: data }) : nf();
}
