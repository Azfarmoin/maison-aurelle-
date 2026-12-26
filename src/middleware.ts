import { createServerClient } from "@supabase/ssr"; import { NextResponse, type NextRequest } from "next/server";
// Keeps the Supabase auth cookie fresh. No-op when Supabase isn't configured.
const hits = new Map<string, { n: number; reset: number }>();
const WRITE = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const deny = (status: number, error: string) => NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
/** API guard: same-origin writes only, bounded bodies, coarse per-IP rate limit. */
function guardApi(req: NextRequest): NextResponse | null {
  if (WRITE.has(req.method)) {
    const origin = req.headers.get("origin"), host = req.headers.get("host");
    if (origin) { let ok = false; try { ok = new URL(origin).host === host; } catch {} if (!ok) return deny(403, "Cross-origin request blocked"); }
    else if (req.headers.get("sec-fetch-site") === "cross-site") return deny(403, "Cross-origin request blocked");
    if (req.nextUrl.pathname !== "/api/admin/products/image" && Number(req.headers.get("content-length") || 0) > 65536) return deny(413, "Request too large");
  }
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local", now = Date.now(), max = Number(process.env.API_RATE_MAX || 240);
  if (hits.size > 5000) for (const [k, v] of Array.from(hits)) if (v.reset < now) hits.delete(k);
  const h = hits.get(ip); if (!h || h.reset < now) hits.set(ip, { n: 1, reset: now + 60000 }); else if (++h.n > max) return deny(429, "Too many requests");
  return null;
}
export async function middleware(req: NextRequest) {
  if (req.nextUrl.pathname.startsWith("/api/")) { const blocked = guardApi(req); if (blocked) return blocked; }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  let res = NextResponse.next({ request: req });
  if (!url || !key) return res;
  const sb = createServerClient(url, key, { cookies: {
    getAll: () => req.cookies.getAll(),
    setAll: (list) => { list.forEach(({ name, value }) => req.cookies.set(name, value)); res = NextResponse.next({ request: req }); list.forEach(({ name, value, options }) => res.cookies.set(name, value, options)); },
  } });
  try { await sb.auth.getUser(); } catch { /* never block navigation on auth hiccups */ }
  return res;
}
export const config = { matcher: ["/((?!_next/static|_next/image|images/|favicon.ico).*)"] };
