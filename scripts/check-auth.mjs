// Verifies live Supabase Auth sign-up settings. Usage: npm run auth:check
import { readFileSync, existsSync } from "node:fs";
if (existsSync(".env.local")) for (const l of readFileSync(".env.local", "utf8").split("\n")) { const m = /^([A-Z_]+)=(.*?)(\s+#.*)?$/.exec(l.trim()); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ""); }
const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_ANON_KEY: anon } = process.env;
if (!url || !anon) { console.error("Missing NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local"); process.exit(1); }
const r = await fetch(url.replace(/\/$/, "") + "/auth/v1/settings", { headers: { apikey: anon, Authorization: "Bearer " + anon } });
if (!r.ok) { console.error("Supabase Auth settings returned " + r.status); process.exit(1); }
const s = await r.json();
const ok = !!s.external?.email && !s.disable_signup;
console.log("Email provider:", s.external?.email ? "ON" : "OFF");
console.log("New sign-ups:", s.disable_signup ? "DISABLED" : "ENABLED");
console.log("Email confirmation:", s.mailer_autoconfirm ? "OFF (instant accounts)" : "ON (user confirms via email link)");
const instant = !!process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.ALLOW_INSTANT_SIGNUP !== "false";
console.log("Instant sign-up endpoint:", instant ? "READY (service-role key set)" : "NOT CONFIGURED (set SUPABASE_SERVICE_ROLE_KEY, or run `supabase login && npm run auth:setup`)");
if (!ok) { console.error("Sign-up is not available on this Supabase project."); process.exit(1); }
if (!s.mailer_autoconfirm) {
  console.log("Built-in Supabase email is rate-limited (2/hour) and on the free plan delivers only to the project owner's address.");
  console.log("Fix without email: set SUPABASE_SERVICE_ROLE_KEY in .env.local, or run `supabase login && npm run auth:setup`, or turn OFF 'Confirm email' in Supabase → Authentication → Providers → Email.");
  console.log("Also add http://localhost:3000/auth/callback and your site's /auth/callback to Supabase → Authentication → URL Configuration → Redirect URLs.");
}
