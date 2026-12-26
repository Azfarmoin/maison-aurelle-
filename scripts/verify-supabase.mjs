// Smoke test against YOUR Supabase project after setup:  npm run verify:supabase
import { readFileSync, existsSync } from "node:fs"; import { createClient } from "@supabase/supabase-js";
if (existsSync(".env.local")) for (const l of readFileSync(".env.local", "utf8").split("\n")) { const m = /^([A-Z_]+)=(.*?)(\s+#.*)?$/.exec(l.trim()); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ""); }
const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_ANON_KEY: anon, SUPABASE_SERVICE_ROLE_KEY: svc } = process.env;
if (!url || !anon || !svc) { console.error("Missing NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY in .env.local"); process.exit(1); }
let bad = 0; const ck = (n, c, h = "") => { console.log(c ? "PASS" : "FAIL", n, c ? "" : h); if (!c) bad++; };
const admin = createClient(url, svc, { auth: { persistSession: false } }), pub = createClient(url, anon, { auth: { persistSession: false } });
const inv = await admin.from("inventory").select("sku", { count: "exact", head: true }); ck("inventory table exists and is seeded", !inv.error && (inv.count ?? 0) > 0, inv.error?.message || "run supabase/seed.sql");
for (const t of ["orders", "order_lines", "profiles", "user_state"]) { const r = await admin.from(t).select("*", { head: true, count: "exact" }); ck(`table ${t} exists`, !r.error, r.error?.message); }
const a = await pub.from("inventory").select("sku").limit(1); ck("anon cannot read inventory", !a.error ? (a.data ?? []).length === 0 : true);
const o = await pub.from("orders").select("id").limit(1); ck("anon sees no orders", !o.error && (o.data ?? []).length === 0, o.error?.message);
const w = await pub.from("orders").insert({ id: "X", email: "a@b.co", name: "Xx", address: "12345678", shipping: "standard", subtotal: 0, shipping_cost: 0, total: 0 }); ck("anon cannot insert orders", !!w.error);
const f = await pub.rpc("place_order", { p_order: {} }); ck("anon cannot call place_order", !!f.error);
process.exit(bad ? 1 : 0);
