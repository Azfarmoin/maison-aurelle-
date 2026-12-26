import "server-only";
import { NextResponse } from "next/server"; import { serverClient } from "@/lib/supabase/server"; import { adminClient } from "@/lib/supabase/admin"; import { supabaseConfigured } from "@/lib/supabase/env";
export const isAdminEmail = (email?: string | null, list = process.env.ADMIN_EMAILS) => !!email && (list ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean).includes(email.toLowerCase());
/** Admin = confirmed Supabase user whose email is listed in ADMIN_EMAILS (server env). */
export async function isAdminUser(): Promise<{ email: string } | { error: NextResponse }> {
  if (!supabaseConfigured()) return { error: NextResponse.json({ error: "Not configured" }, { status: 503 }) };
  const { data: { user } } = await serverClient().auth.getUser();
  if (!user) return { error: NextResponse.json({ error: "Sign in" }, { status: 401 }) };
  if (!user.email_confirmed_at || !isAdminEmail(user.email)) return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  return { email: user.email! };
}
export async function requireAdmin(): Promise<{ error: NextResponse; db: null } | { error: null; db: NonNullable<ReturnType<typeof adminClient>> }> {
  const auth = await isAdminUser(); if ("error" in auth) return { error: auth.error, db: null };
  const db = adminClient(); if (!db) return { error: NextResponse.json({ error: "Not configured" }, { status: 503 }), db: null };
  return { error: null, db };
}
