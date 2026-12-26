import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_URL, SUPABASE_ANON } from "@/lib/supabase/env";
export const dynamic = "force-dynamic";
const safeNext = (v: string | null) => v && /^\/[A-Za-z0-9/_-]*$/.test(v) && !v.startsWith("//") ? v : "/account";

/** Handles the PKCE code from a Supabase sign-up / recovery confirmation email. */
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const next = safeNext(req.nextUrl.searchParams.get("next"));
  const to = (path: string) => NextResponse.redirect(new URL(path, req.url));
  if (!SUPABASE_URL || !SUPABASE_ANON) return to("/login?error=not-configured");
  if (!code) return to("/login?error=missing-code");
  let response = to(next);
  const sb = createServerClient(SUPABASE_URL, SUPABASE_ANON, { cookies: {
    getAll: () => req.cookies.getAll(),
    setAll: (list) => { list.forEach(({ name, value }) => req.cookies.set(name, value)); response = to(next); list.forEach(({ name, value, options }) => response.cookies.set(name, value, options)); },
  }});
  const { error } = await sb.auth.exchangeCodeForSession(code);
  if (error) return to("/login?error=confirm-failed");
  // Ensure the profile row exists even if the database trigger isn't installed (shared project).
  try {
    const { data: { user } } = await sb.auth.getUser();
    const name = String(user?.user_metadata?.name ?? "").trim().slice(0, 120);
    if (user && name) {
      const a = await sb.from("profiles").upsert({ id: user.id, name }, { onConflict: "id" });
      if (a.error) await sb.from("profiles").upsert({ id: user.id, full_name: name }, { onConflict: "id" });
    }
  } catch { /* trigger already created the profile, or policy not yet applied */ }
  return response;
}
