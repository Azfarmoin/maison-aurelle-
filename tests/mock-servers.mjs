// Local stand-ins for Supabase REST/Auth and Gemini, so the real route code can be exercised offline.
import http from "node:http";
const stock = new Map(); const orders = []; let lastGemini = null; let lastOR = null; const states = new Map();
const USER = { id: "11111111-1111-1111-1111-111111111111", email: "ada@example.com", user_metadata: { name: "Ada" }, aud: "authenticated", role: "authenticated", app_metadata: {}, created_at: "2026-01-01T00:00:00Z", email_confirmed_at: "2026-01-01T00:00:00Z" };
const OTHER = { ...USER, id: "33333333-3333-3333-3333-333333333333", email: "eve@example.com" };
const body = (req) => new Promise((r) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => r(b)); });
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
const send = (res, s, o, h = {}) => { res.writeHead(s, { "content-type": "application/json", ...CORS, ...h }); res.end(JSON.stringify(o)); };

// ---- generic tables for the feature set (promo_codes, reviews, return_requests, addresses, stock_alerts) ----
const T = { promo_codes: [{ code: "WELCOME10", kind: "percent", value: 10, min_subtotal: 0, active: true }, { code: "SAVE50", kind: "fixed", value: 50, min_subtotal: 400, active: true }, { code: "FREESHIP", kind: "freeship", value: 0, min_subtotal: 0, active: true }, { code: "OLD", kind: "percent", value: 50, min_subtotal: 0, active: false }], reviews: [], return_requests: [], addresses: [], stock_alerts: [], order_lines: [] }; let seq = 1;
const match = (row, u) => { for (const [k, v] of u.searchParams) { if (["select", "order", "limit", "on_conflict", "columns"].includes(k)) continue; const m = /^(eq|neq)\.(.*)$/.exec(v); if (!m) continue; const eq = String(row[k]) === m[2]; if (m[1] === "eq" ? !eq : eq) return false; } return true; };
http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://x"); const b = await body(req); if (req.method === "OPTIONS") { res.writeHead(204, CORS); return res.end(); }
  if (u.pathname === "/__stock") { const j = JSON.parse(b); stock.set(j.sku, j.stock); return send(res, 200, {}); }
  if (u.pathname === "/__last") return send(res, 200, { openrouter: lastOR, gemini: lastGemini, orders, states: [...states] });
  if (u.pathname === "/auth/v1/token") { const j = JSON.parse(b || "{}"); if (j.password !== "correct-horse") return send(res, 400, { error: "invalid_grant", error_description: "Invalid login credentials" });
    return send(res, 200, { access_token: "good-token", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: "r", user: USER }); }
  if (u.pathname === "/auth/v1/signup") return send(res, 200, { ...USER, id: "22222222-2222-2222-2222-222222222222", email: JSON.parse(b || "{}").email, email_confirmed_at: null, identities: [{}] });
  if (u.pathname === "/auth/v1/user") { const a = req.headers.authorization || ""; return /Bearer good-token/.test(a) ? send(res, 200, USER) : /Bearer other-token/.test(a) ? send(res, 200, OTHER) : send(res, 401, { msg: "bad jwt" }); }
  if (u.pathname === "/__order") { const j = JSON.parse(b); const o = orders.find((x) => x.id === j.id); if (o) o.status = j.status; return send(res, 200, {}); }
  if (u.pathname === "/rest/v1/rpc/cancel_order") { const j = JSON.parse(b); const o = orders.find((x) => x.id === j.p_order); if (!o || o.user_id !== j.p_user) return send(res, 400, { message: "not_found" }); if (!["received", "preparing"].includes(o.status)) return send(res, 400, { message: "not_cancellable" });
    o.lines.forEach((l) => stock.set(l.sku, stock.get(l.sku) + l.qty)); o.status = "cancelled"; T.return_requests.push({ id: seq++, order_id: o.id, user_id: j.p_user, kind: "cancel", reason: j.p_reason, status: "approved", created_at: new Date().toISOString() }); return send(res, 200, { status: "cancelled" }); }
  { const m = /^\/rest\/v1\/(promo_codes|reviews|return_requests|addresses|stock_alerts)$/.exec(u.pathname); if (m) { const t = T[m[1]]; const obj = /pgrst\.object/.test(req.headers.accept || "");
    if (req.method === "GET") { if (/count=exact/.test(req.headers.prefer || "") && req.headers["range-unit"] !== undefined || u.searchParams.get("select") === "id" && req.method === "GET" && /head/i.test(req.headers["x-head"] || "")) {} const rows = t.filter((r) => match(r, u)); return send(res, 200, obj ? rows[0] ?? null : rows, { "content-range": `0-${Math.max(0, rows.length - 1)}/${rows.length}` }); }
    if (req.method === "HEAD") { const rows = t.filter((r) => match(r, u)); res.writeHead(200, { ...CORS, "content-range": `0-${Math.max(0, rows.length - 1)}/${rows.length}` }); return res.end(); }
    if (req.method === "POST") { const j = JSON.parse(b); const row = { id: seq++, created_at: new Date().toISOString(), ...(m[1] === "return_requests" ? { status: "requested" } : {}), ...(m[1] === "addresses" ? { is_default: false } : {}), ...j };
      const uniq = { reviews: ["product_id", "user_id"], return_requests: ["order_id", "kind"], stock_alerts: ["product_id", "email"] }[m[1]];
      if (uniq && t.some((r) => uniq.every((k) => r[k] === row[k]))) { if (/ignore-duplicates/.test(req.headers.prefer || "")) return send(res, 201, []); return send(res, 409, { code: "23505", message: "duplicate key value violates unique constraint" }); }
      t.push(row); return send(res, 201, obj ? row : [row]); }
    if (req.method === "PATCH") { const j = JSON.parse(b); t.filter((r) => match(r, u)).forEach((r) => Object.assign(r, j)); return send(res, 204, {}); }
    if (req.method === "DELETE") { for (let i = t.length - 1; i >= 0; i--) if (match(t[i], u)) t.splice(i, 1); return send(res, 204, {}); } } }
  if (u.pathname === "/rest/v1/rpc/place_order") { const o = JSON.parse(b).p_order;
    for (const l of o.lines) { if (!stock.has(l.sku)) return send(res, 400, { message: `unknown_sku:${l.sku}` }); if (stock.get(l.sku) < l.qty) return send(res, 400, { message: `insufficient_stock:${l.sku}` }); }
    o.lines.forEach((l) => stock.set(l.sku, stock.get(l.sku) - l.qty)); orders.push({ ...o, status: "received", order_lines: o.lines, created_at: new Date().toISOString() }); return send(res, 200, { id: o.id }); }
  if (u.pathname === "/rest/v1/orders" && req.method === "PATCH") { const id = u.searchParams.get("id")?.replace("eq.", ""); const o = orders.find((x) => x.id === id); if (o) o.status = JSON.parse(b).status; return send(res, 204, {}); }
  if (u.pathname === "/rest/v1/inventory") { if (req.method === "PATCH") { const sku = u.searchParams.get("sku")?.replace("eq.", ""); stock.set(sku, JSON.parse(b).stock); return send(res, 204, {}); } return send(res, 200, [...stock].map(([sku, st]) => ({ sku, product_id: "p", stock: st })).sort((a, c) => a.stock - c.stock)); }
  if (u.pathname === "/rest/v1/orders") { const id = u.searchParams.get("id")?.replace("eq.", ""); const me = /other-token/.test(req.headers.authorization || "") ? OTHER : USER; const rows = id ? orders.filter((o) => o.id === id && (o.user_id === me.id || true)) : orders.filter((o) => o.user_id === me.id); return send(res, 200, rows); }
  if (u.pathname === "/rest/v1/user_state") { if (req.method === "GET") { const s = states.get(USER.id); return send(res, 200, s ? [s] : []); } if (req.method === "POST") { const j = JSON.parse(b); states.set(j.user_id, j); return send(res, 201, {}); } }
  if (u.pathname.endsWith("/chat/completions")) { const body = JSON.parse(b); lastOR = { auth: req.headers.authorization, referer: req.headers["http-referer"], title: req.headers["x-title"], body };
    if (/FORCE_ERROR/.test(b)) return send(res, 429, { error: { message: "secret upstream detail" } });
    res.writeHead(200, { "content-type": "text/event-stream" }); const mk = (o) => `data: ${JSON.stringify(o)}\n\n`;
    for (const t of ["Via ", "OpenRouter: ", "the Trench."]) res.write(mk({ choices: [{ delta: { content: t } }] }));
    res.write(mk({ choices: [{ delta: {}, finish_reason: "stop" }], usage: { total_tokens: 42 } })); res.write("data: [DONE]\n\n"); return res.end(); }
  if (u.pathname.endsWith(":streamGenerateContent")) { lastGemini = { path: u.pathname, key: req.headers["x-goog-api-key"], body: JSON.parse(b) };
    if (/FORCE_ERROR/.test(b)) return send(res, 500, { error: { message: "secret upstream detail" } });
    res.writeHead(200, { "content-type": "text/event-stream" }); const chunks = ["The Longline ", "Trench is ", "$"]; // split mid-line on purpose below
    const ev = (t) => `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: t }] } }] })}\r\n\r\n`;
    const all = chunks.map(ev).join(""); res.write(all.slice(0, 40)); setTimeout(() => { res.write(all.slice(40)); res.end(ev("1,000.")); }, 60); return; }
  send(res, 404, {});
}).listen(4010, () => console.log("mock up"));
