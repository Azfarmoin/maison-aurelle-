// Turns off email confirmation (and registers redirect URLs) on the live Supabase project.
// Usage: supabase login && npm run auth:setup
import { readFileSync, existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const env = {};
if (existsSync(".env.local")) for (const l of readFileSync(".env.local", "utf8").split("\n")) {
  const m = /^([A-Z_]+)=(.*?)(\s+#.*)?$/.exec(l.trim()); if (m && !process.env[m[1]]) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
const url = env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const ref = url?.match(/https:\/\/([^.]+)\.supabase\.co/)?.[1];
const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
let token = process.env.SUPABASE_ACCESS_TOKEN || env.SUPABASE_ACCESS_TOKEN;
if (!token) {
  const p = join(homedir(), ".supabase", "access-token");
  if (existsSync(p)) token = readFileSync(p, "utf8").trim();
}
if (!ref || !token) {
  console.error("Missing Supabase project ref or access token. Run `supabase login` first (or set SUPABASE_ACCESS_TOKEN), then `npm run auth:setup`.");
  process.exit(1);
}
const origins = Array.from(new Set([site.replace(/\/$/, ""), "http://localhost:3000", "http://127.0.0.1:3000", "https://maison-aurelle-fawn.vercel.app", ...(process.env.DEPLOYED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean)]));
const allow = origins.flatMap((o) => [`${o}/auth/callback`, `${o}/account`, `${o}/reset-password`]).join(",");
const r = await fetch(`https://api.supabase.com/v1/projects/${ref}/auth/config`, {
  method: "PATCH",
  headers: { apikey: token, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  body: JSON.stringify({ mailer_autoconfirm: true, site_url: origins[0], uri_allow_list: allow }),
});
const text = await r.text();
if (!r.ok) {
  console.error(`Management API returned ${r.status}: ${text}`);
  console.error("Alternative: Supabase Dashboard → Authentication → Providers → Email → turn OFF 'Confirm email'.");
  process.exit(1);
}
console.log("Email confirmation: OFF (accounts are created immediately, no email required)");
console.log("Site URL:", origins[0]);
console.log("Redirect URLs:", allow);
