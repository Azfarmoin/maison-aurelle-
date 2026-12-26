import { NextResponse } from "next/server"; import { serverClient } from "@/lib/supabase/server"; import { supabaseConfigured } from "@/lib/supabase/env";
export const dynamic = "force-dynamic";
const err = (m: string, s: number) => NextResponse.json({ error: m }, { status: s });
async function who() { if (!supabaseConfigured()) return { e: err("Not configured.", 503) }; const sb = serverClient(); const { data: { user } } = await sb.auth.getUser(); return user ? { sb, user } : { e: err("Sign in.", 401) }; }
export async function GET() { const w = await who(); if (w.e) return w.e; const { data, error } = await w.sb!.from("addresses").select("*").order("is_default", { ascending: false }).order("created_at", { ascending: false }).limit(20); return error ? err("Couldn't load addresses.", 500) : NextResponse.json({ addresses: data }); }
export async function POST(req: Request) {
  const w = await who(); if (w.e) return w.e; let b: any; try { b = await req.json(); } catch { return err("Invalid request.", 400); }
  const label = String(b?.label ?? "Home").trim().slice(0, 40) || "Home", name = String(b?.name ?? "").trim(), address = String(b?.address ?? "").trim();
  if (name.length < 2 || name.length > 120) return err("Enter a full name.", 400); if (address.length < 8 || address.length > 400) return err("Enter the full address.", 400);
  const { count } = await w.sb!.from("addresses").select("id", { count: "exact", head: true }); if ((count ?? 0) >= 10) return err("You can save up to 10 addresses.", 400);
  const makeDefault = !!b?.is_default || !count; if (makeDefault) await w.sb!.from("addresses").update({ is_default: false }).eq("user_id", w.user!.id);
  const { data, error } = await w.sb!.from("addresses").insert({ user_id: w.user!.id, label, name, address, is_default: makeDefault }).select().single();
  return error ? err("Couldn't save the address.", 500) : NextResponse.json({ address: data }, { status: 201 });
}
export async function DELETE(req: Request) { const w = await who(); if (w.e) return w.e; const id = Number(new URL(req.url).searchParams.get("id")); if (!Number.isInteger(id)) return err("Invalid id.", 400); const { error } = await w.sb!.from("addresses").delete().eq("id", id); return error ? err("Couldn't delete.", 500) : NextResponse.json({ ok: true }); }
