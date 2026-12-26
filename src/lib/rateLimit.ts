// Tiny fixed-window limiter. NOTE: in-memory => per server instance only. On serverless hosts use a shared store (Upstash/Redis) instead.
const hits = new Map<string, { n: number; reset: number }>();
export function limited(key: string, max: number, windowMs: number): boolean {
  const now = Date.now(); const h = hits.get(key);
  if (hits.size > 5000) for (const [k, v] of Array.from(hits)) if (v.reset < now) hits.delete(k);
  if (!h || h.reset < now) { hits.set(key, { n: 1, reset: now + windowMs }); return false; }
  return ++h.n > max;
}
export const clientIp = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
