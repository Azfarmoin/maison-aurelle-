import { NextResponse } from "next/server";
import { SUPABASE_URL, SUPABASE_ANON } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Live sign-up capability: combines server env with Supabase Auth's current settings. */
export async function GET() {
  const instant = !!SUPABASE_URL && !!process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.ALLOW_INSTANT_SIGNUP !== "false";
  let emailConfirmation: boolean | null = null;
  let signupsEnabled: boolean | null = null;
  let emailProvider: boolean | null = null;
  if (SUPABASE_URL && SUPABASE_ANON) {
    try {
      const r = await fetch(`${SUPABASE_URL.replace(/\/$/, "")}/auth/v1/settings`, {
        headers: { apikey: SUPABASE_ANON, Authorization: `Bearer ${SUPABASE_ANON}` },
        cache: "no-store",
      });
      if (r.ok) {
        const s = await r.json();
        emailConfirmation = s.mailer_autoconfirm === false;
        signupsEnabled = !s.disable_signup;
        emailProvider = !!s.external?.email;
      }
    } catch { /* report what we know */ }
  }
  return NextResponse.json({
    instant, emailConfirmation, signupsEnabled, emailProvider,
    projectRef: SUPABASE_URL?.match(/https:\/\/([^.]+)\.supabase\.co/)?.[1] ?? null,
  }, { headers: { "Cache-Control": "no-store" } });
}
