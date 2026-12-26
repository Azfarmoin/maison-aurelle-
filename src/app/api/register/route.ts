import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const json = (o: unknown, s = 200) => NextResponse.json(o, { status: s, headers: { "Cache-Control": "no-store" } });
const instantEnabled = () => !!SUPABASE_URL && !!process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.ALLOW_INSTANT_SIGNUP !== "false";
const adminClient = () => instantEnabled() ? createClient(SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
}) : null;
const friendly = (m: string) => /already registered|already exists/i.test(m) ? "This email already has an account. Try signing in instead."
  : /password.*(short|weak|length)/i.test(m) ? "Use a stronger password of at least 8 characters."
  : /email.*invalid|validate email/i.test(m) ? "Enter a valid email address."
  : m;

/** Capability check: can this server create accounts without an email confirmation link? */
export async function GET() {
  return json({ instant: instantEnabled() });
}

/**
 * Email-free account creation for local/prototype deployments where Supabase's built-in
 * confirmation mailer is unreliable. Creates a confirmed auth user via the service-role key,
 * then the browser signs in with the chosen password. Set ALLOW_INSTANT_SIGNUP=false to disable.
 */
export async function POST(req: Request) {
  const db = adminClient();
  if (!db) return json({ error: "Instant sign-up is not configured (SUPABASE_SERVICE_ROLE_KEY missing).", instant: false }, 503);
  let body: any;
  try { body = await req.json(); } catch { return json({ error: "Invalid request." }, 400); }
  const name = String(body?.name ?? "").trim().slice(0, 120);
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");
  if (name.length < 2) return json({ error: "Enter your name." }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Enter a valid email address." }, 400);
  if (password.length < 8 || password.length > 128) return json({ error: "Use a password of at least 8 characters." }, 400);

  const { data, error } = await db.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { name },
  });
  let id = data.user?.id;
  if (error) {
    // An earlier attempt may have left an unconfirmed user in auth.users: confirm & set their password instead.
    const existing = /already registered|already exists/i.test(error.message)
      ? await db.auth.admin.listUsers({ page: 1, perPage: 1000 }) : null;
    const uid = existing?.data.users?.find((u) => u.email?.toLowerCase() === email)?.id;
    if (!uid) return json({ error: friendly(error.message) }, 400);
    const upd = await db.auth.admin.updateUserById(uid, {
      password, email_confirm: true, user_metadata: { name },
    });
    if (upd.error) return json({ error: friendly(upd.error.message) }, 400);
    id = uid;
  }
  if (id) {
    // Shared projects may name the column `full_name` instead of `name`.
    const a = await db.from("profiles").upsert({ id, name }, { onConflict: "id" });
    if (a.error) await db.from("profiles").upsert({ id, full_name: name }, { onConflict: "id" });
  }
  return json({ instant: true, id }, 201);
}
