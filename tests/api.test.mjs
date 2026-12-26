import assert from "node:assert/strict";
const B = "http://127.0.0.1:3111", M = "http://127.0.0.1:4010"; let n = 0; const ok = (x) => { n++; console.log("PASS", x); };
const post = (p, b, h = {}) => fetch(B + p, { method: "POST", headers: { "content-type": "application/json", ...h }, body: JSON.stringify(b) });
const sess = { access_token: "good-token", refresh_token: "r", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, token_type: "bearer", user: { id: "11111111-1111-1111-1111-111111111111", email: "ada@example.com", aud: "authenticated", app_metadata: {}, user_metadata: { name: "Ada" }, created_at: "2026-01-01T00:00:00Z" } };
const cookie = "sb-127-auth-token=base64-" + Buffer.from(JSON.stringify(sess)).toString("base64url");
const { products } = await import("./cat.mjs");
const [A, Bv] = [products[0], products[1]]; const sa = A.variants[0].sku, sb = Bv.variants[0].sku;
const setStock = (sku, stock) => fetch(M + "/__stock", { method: "POST", body: JSON.stringify({ sku, stock }) });
await setStock(sa, 5); await setStock(sb, 1);
const co = { email: "guest@example.com", name: "Guest Person", address: "10 Long Street, London", shipping: "standard" };

let r = await post("/api/orders", { ...co, lines: [{ sku: sa, qty: 2, unit_price: 1 }] }); let j = await r.json();
assert.equal(r.status, 201); assert.match(j.id, /^AUR-[A-Z0-9]{8}$/); assert.ok(j.total > 1); ok("guest order placed; client-sent price ignored; id format ok");
const guestId = j.id;
r = await post("/api/orders", { ...co, lines: [{ sku: sa, qty: 4 }] }); assert.equal(r.status, 409); assert.match((await r.json()).error, /sold out|fewer/); ok("insufficient stock -> 409 friendly message");
r = await post("/api/orders", { ...co, email: "nope", lines: [{ sku: sa, qty: 1 }] }); assert.equal(r.status, 400); ok("bad email -> 400");
r = await post("/api/orders", { ...co, lines: [{ sku: "FAKE", qty: 1 }] }); assert.equal(r.status, 400); ok("unknown sku -> 400");
r = await fetch(`${B}/api/orders/${guestId}`); assert.equal(r.status, 404); ok("guest order hidden without email/session");
r = await fetch(`${B}/api/orders/${guestId}?email=other@x.com`); assert.equal(r.status, 404); ok("wrong email -> 404");
r = await fetch(`${B}/api/orders/${guestId}?email=GUEST@example.com`); assert.equal(r.status, 200); assert.equal((await r.json()).order.id, guestId); ok("right email (case-insens.) -> order");
r = await fetch(`${B}/api/orders`); assert.equal(r.status, 401); ok("GET /api/orders anonymous -> 401");
r = await fetch(`${B}/api/orders`, { headers: { cookie } }); assert.equal(r.status, 200); ok("GET /api/orders with session -> 200");
r = await post("/api/orders", { ...co, lines: [{ sku: sb, qty: 1 }] }, { cookie }); j = await r.json(); assert.equal(r.status, 201);
const last = await (await fetch(M + "/__last")).json(); assert.equal(last.orders.at(-1).user_id, "11111111-1111-1111-1111-111111111111"); ok("signed-in order attributed to the user server-side");
r = await fetch(`${B}/api/orders/${j.id}`, { headers: { cookie } }); assert.equal(r.status, 200); ok("owner reads own order via session");
r = await fetch(`${B}/api/me/state`); assert.equal(r.status, 401); ok("state anonymous -> 401");
r = await fetch(`${B}/api/me/state`, { method: "PUT", headers: { cookie, "content-type": "application/json" }, body: JSON.stringify({ cart: [{ sku: sa, qty: 99 }, { sku: "BAD", qty: 1 }], wishlist: [A.id, "evil"] }) }); assert.equal(r.status, 200);
const st = (await (await fetch(M + "/__last")).json()).states[0][1]; assert.deepEqual(st.cart.map((l) => [l.sku, l.qty]), [[sa, 10]]); assert.deepEqual(st.wishlist, [A.id]); ok("state PUT sanitises sku/qty/wishlist");

// chat
const chat = (messages, h = {}) => post("/api/chat", { messages }, h);
const sse = async (res) => { const t = await res.text(); const evs = t.split("\n\n").filter(Boolean).map((l) => l.slice(5).trim()); const objs = evs.filter((e) => e !== "[DONE]").map((e) => JSON.parse(e)); return { evs, objs, text: objs.map((o) => o.t ?? "").join(""), meta: objs.filter((o) => o.meta).pop()?.meta, products: objs.find((o) => o.products)?.products }; };
const lastG = async () => JSON.stringify((await (await fetch(M + "/__last")).json()).gemini);
const g0 = await lastG();
r = await chat([{ role: "user", content: "do you have a trench coat?" }]); assert.equal(r.status, 200); let o = await sse(r);
assert.ok(o.products.length > 0 && /trench/i.test(o.products[0].title) && o.meta.src === "local" && o.meta.tokens === 0); assert.equal(o.evs.at(-1), "[DONE]"); assert.equal(await lastG(), g0); ok("simple product question answered locally: 0 tokens, Gemini not called");
r = await chat([{ role: "user", content: "a gift under $300" }]); o = await sse(r); assert.ok(o.products.length > 0 && o.products.every((c) => c.price <= 300)); assert.equal(await lastG(), g0); ok("budget search respects the price limit, locally");
r = await chat([{ role: "user", content: "how much is shipping?" }]); o = await sse(r); assert.match(o.text, /\$20/); assert.equal(await lastG(), g0); ok("shipping FAQ answered locally");
r = await chat([{ role: "user", content: "where is my order?" }]); o = await sse(r); assert.match(o.text, /Sign in/); assert.equal(await lastG(), g0); ok("order question while signed out -> sign-in prompt, no model");
r = await chat([{ role: "user", content: "where is my order?" }], { cookie }); o = await sse(r); assert.match(o.text, /Your latest order/); assert.equal(await lastG(), g0); ok("signed-in order question answered from the user's own orders, no model");
const q = "What should I wear to a winter wedding?";
r = await chat([{ role: "user", content: q }]); assert.equal(r.status, 200); o = await sse(r); assert.equal(o.text, "The Longline Trench is $1,000."); assert.equal(o.meta.src, "ai"); assert.equal(o.evs.at(-1), "[DONE]"); ok("open-ended question goes to Gemini; split chunks reassembled");
const g = JSON.parse(await lastG()); assert.equal(g.key, "test-gemini-key"); assert.match(g.path, /test-model:streamGenerateContent/); const sys = g.body.systemInstruction.parts[0].text; assert.match(sys, /CATALOG/); assert.ok(sys.length < 420, "system prompt compact: " + sys.length); assert.equal(g.body.generationConfig.maxOutputTokens, 90); assert.equal(g.body.contents.length, 1); assert.equal(g.body.contents[0].role, "user"); ok("model call: key header, model path, compact prompt (" + sys.length + " chars), 1 turn, 90 max tokens");
r = await chat([{ role: "user", content: q }]); o = await sse(r); assert.equal(o.meta.src, "cache"); assert.equal(o.text, "The Longline Trench is $1,000."); ok("repeat question served from cache (0 tokens)");
r = await chat([{ role: "user", content: "FORCE_ERROR" }]); j = await r.json(); assert.equal(r.status, 502); assert.ok(!JSON.stringify(j).includes("secret upstream")); ok("upstream failure -> 502 without leaking upstream detail");
r = await chat([{ role: "assistant", content: "x" }]); assert.equal(r.status, 400); ok("invalid history -> 400");
const lim = []; for (let i = 0; i < 25; i++) lim.push((await chat([{ role: "user", content: "hi" }])).status); assert.ok(lim.includes(429)); ok("chat rate limit engages (429)");
// admin
const mk = (tok, uid, email) => "sb-127-auth-token=base64-" + Buffer.from(JSON.stringify({ ...sess, access_token: tok, user: { ...sess.user, id: uid, email } })).toString("base64url");
const other = mk("other-token", "33333333-3333-3333-3333-333333333333", "eve@example.com");
assert.equal((await fetch(B + "/api/admin/orders")).status, 401); assert.equal((await fetch(B + "/api/admin/orders", { headers: { cookie: other } })).status, 403); assert.equal((await fetch(B + "/api/admin/inventory", { headers: { cookie: other } })).status, 403);
assert.equal((await fetch(B + "/api/admin/orders/AUR-X", { method: "PATCH", headers: { cookie: other, "content-type": "application/json" }, body: JSON.stringify({ status: "delivered" }) })).status, 403); ok("admin endpoints: anonymous 401, non-admin 403");
r = await fetch(B + "/api/admin/orders", { headers: { cookie } }); assert.equal(r.status, 200); const adm = (await r.json()).orders; assert.ok(adm.length >= 1); ok("admin lists all orders");
const tgt = adm[0].id; r = await fetch(`${B}/api/admin/orders/${tgt}`, { method: "PATCH", headers: { cookie, "content-type": "application/json" }, body: JSON.stringify({ status: "dispatched" }) }); assert.equal(r.status, 200);
assert.equal((await (await fetch(M + "/__last")).json()).orders.find((o) => o.id === tgt).status, "dispatched"); r = await fetch(`${B}/api/admin/orders/${tgt}`, { method: "PATCH", headers: { cookie, "content-type": "application/json" }, body: JSON.stringify({ status: "hacked" }) }); assert.equal(r.status, 400); ok("admin can set valid status; invalid rejected");
r = await fetch(B + "/api/admin/inventory", { method: "PATCH", headers: { cookie, "content-type": "application/json" }, body: JSON.stringify({ sku: sa, stock: -3 }) }); assert.equal(r.status, 400); r = await fetch(B + "/api/admin/inventory", { method: "PATCH", headers: { cookie, "content-type": "application/json" }, body: JSON.stringify({ sku: sa, stock: 7 }) }); assert.equal(r.status, 200); ok("admin stock edit validated");

// ---------- feature set: promo, gift, reviews, cancel/return, addresses, alerts, email preview ----------
const get = (p, h = {}) => fetch(B + p, { headers: h }); const jpost = (p, b, h = {}) => post(p, b, h);
await setStock(sa, 40); await setStock(sb, 40);
r = await get(`/api/promo?code=welcome10&subtotal=1000`); j = await r.json(); assert.equal(r.status, 200); assert.equal(j.discount, 100); ok("promo WELCOME10 previews 10% off (case-insensitive)");
r = await get(`/api/promo?code=SAVE50&subtotal=100`); assert.equal(r.status, 404); assert.match((await r.json()).error, /at least/); ok("promo minimum subtotal enforced");
r = await get(`/api/promo?code=OLD&subtotal=100`); assert.equal(r.status, 404); r = await get(`/api/promo?code=NOPE&subtotal=100`); assert.equal(r.status, 404); ok("inactive/unknown promo rejected");
r = await jpost("/api/orders", { ...co, promo: "WELCOME10", giftWrap: true, giftNote: "Happy birthday", lines: [{ sku: sa, qty: 1 }] }); j = await r.json(); assert.equal(r.status, 201);
assert.equal(j.discount, Math.round(j.subtotal * 10) / 100); assert.equal(j.gift_fee, 8); assert.equal(j.total, Math.round((j.subtotal - j.discount + j.shipping_cost + 8) * 100) / 100); ok("order total = subtotal - promo + shipping + gift wrap, computed server-side");
const lastO = (await (await fetch(M + "/__last")).json()).orders.at(-1); assert.equal(lastO.promo_code, "WELCOME10"); assert.equal(lastO.gift_note, "Happy birthday"); ok("promo + gift note stored with the order");
r = await jpost("/api/orders", { ...co, promo: "NOPE", lines: [{ sku: sa, qty: 1 }] }); assert.equal(r.status, 400); ok("unknown promo at checkout -> 400, no order");
r = await jpost("/api/orders", { ...co, promo: "FREESHIP", lines: [{ sku: sa, qty: 1 }] }); j = await r.json(); assert.equal(j.shipping_cost, 0); ok("FREESHIP zeroes standard shipping");
r = await jpost("/api/orders", { ...co, giftNote: "x".repeat(201), lines: [{ sku: sa, qty: 1 }] }); assert.equal(r.status, 400); ok("gift note limited to 200 chars");
// reviews
r = await jpost("/api/reviews", { product_id: Bv.id, rating: 5, body: "Wonderful quality, truly." }); assert.equal(r.status, 401); ok("review: anonymous -> 401");
r = await jpost("/api/orders", { ...co, lines: [{ sku: sb, qty: 1 }] }, { cookie }); const ord = (await r.json()).id; assert.equal(r.status, 201);
r = await jpost("/api/reviews", { product_id: Bv.id, rating: 5, body: "Wonderful quality, truly." }, { cookie: other }); assert.equal(r.status, 403); ok("review: user who never bought it -> 403");
r = await jpost("/api/reviews", { product_id: Bv.id, rating: 9, body: "Wonderful quality, truly." }, { cookie }); assert.equal(r.status, 400); r = await jpost("/api/reviews", { product_id: Bv.id, rating: 5, body: "short" }, { cookie }); assert.equal(r.status, 400); ok("review: rating range and length validated");
r = await jpost("/api/reviews", { product_id: Bv.id, rating: 4, title: "Lovely", body: "Wonderful quality, truly." }, { cookie }); assert.equal(r.status, 201); ok("review: verified buyer can post");
r = await jpost("/api/reviews", { product_id: Bv.id, rating: 4, body: "Posting a second time now." }, { cookie }); assert.equal(r.status, 409); ok("review: one per product per user");
r = await get(`/api/reviews?product=${Bv.id}`); j = await r.json(); assert.equal(j.count, 1); assert.equal(j.average, 4); assert.equal(j.reviews[0].author, "Ada"); assert.ok(!("user_id" in j.reviews[0])); ok("reviews list + average; no user ids exposed");
// cancel / return
r = await jpost(`/api/orders/${ord}/request`, { kind: "cancel", reason: "Changed my mind" }, { cookie: other }); assert.equal(r.status, 404); ok("cancel: someone else's order -> 404");
r = await jpost(`/api/orders/${ord}/request`, { kind: "return", reason: "Does not fit" }, { cookie }); assert.equal(r.status, 409); ok("return: not allowed before delivery");
const st1 = (await (await fetch(M + "/__last")).json()); r = await jpost(`/api/orders/${ord}/request`, { kind: "cancel", reason: "Changed my mind" }, { cookie }); assert.equal(r.status, 200); assert.equal((await (await fetch(M + "/__last")).json()).orders.find((o) => o.id === ord).status, "cancelled"); ok("cancel: owner cancels a received order");
r = await jpost(`/api/orders/${ord}/request`, { kind: "cancel", reason: "Again please" }, { cookie }); assert.equal(r.status, 409); ok("cancel: cannot cancel twice");
r = await jpost("/api/orders", { ...co, lines: [{ sku: sb, qty: 1 }] }, { cookie }); const ord2 = (await r.json()).id; await fetch(M + "/__order", { method: "POST", body: JSON.stringify({ id: ord2, status: "dispatched" }) });
r = await jpost(`/api/orders/${ord2}/request`, { kind: "cancel", reason: "Too late?" }, { cookie }); assert.equal(r.status, 409); ok("cancel: blocked once dispatched");
await fetch(M + "/__order", { method: "POST", body: JSON.stringify({ id: ord2, status: "delivered" }) });
r = await jpost(`/api/orders/${ord2}/request`, { kind: "return", reason: "Does not fit" }, { cookie }); assert.equal(r.status, 201); ok("return: requested after delivery");
r = await jpost(`/api/orders/${ord2}/request`, { kind: "return", reason: "Does not fit" }, { cookie }); assert.equal(r.status, 409); ok("return: duplicate request rejected");
r = await get("/api/admin/returns", { cookie: other }); assert.equal(r.status, 403); r = await get("/api/admin/returns", { cookie }); j = await r.json(); const rq = j.requests.find((x) => x.order_id === ord2); assert.ok(rq); ok("admin returns: non-admin 403, admin lists requests");
r = await fetch(B + "/api/admin/returns", { method: "PATCH", headers: { cookie, "content-type": "application/json" }, body: JSON.stringify({ id: rq.id, status: "approved" }) }); assert.equal(r.status, 200); assert.equal((await (await fetch(M + "/__last")).json()).orders.find((o) => o.id === ord2).status, "returned"); ok("admin approves return -> order marked returned");
r = await fetch(B + "/api/admin/returns", { method: "PATCH", headers: { cookie, "content-type": "application/json" }, body: JSON.stringify({ id: rq.id, status: "approved" }) }); assert.equal(r.status, 409); ok("admin: a decided request cannot be decided twice");
// addresses
r = await get("/api/addresses"); assert.equal(r.status, 401); r = await jpost("/api/addresses", { name: "Ada L", address: "1 Long Street, London", label: "Home" }, { cookie }); assert.equal(r.status, 201); const ad = (await r.json()).address; assert.equal(ad.is_default, true); ok("addresses: sign-in required; first one becomes default");
r = await jpost("/api/addresses", { name: "A", address: "x" }, { cookie }); assert.equal(r.status, 400); r = await get("/api/addresses", { cookie }); assert.equal((await r.json()).addresses.length, 1); r = await fetch(`${B}/api/addresses?id=${ad.id}`, { method: "DELETE", headers: { cookie } }); assert.equal(r.status, 200); ok("addresses: validated, listed, deleted");
// alerts + email preview
r = await jpost("/api/alerts", { product_id: A.id, email: "me@example.com" }); assert.equal(r.status, 201); r = await jpost("/api/alerts", { product_id: A.id, email: "bad" }); assert.equal(r.status, 400); r = await jpost("/api/alerts", { product_id: "nope", email: "me@example.com" }); assert.equal(r.status, 400); ok("back-in-stock alerts: saved; bad email/product rejected");
r = await get(`/api/admin/email-preview?order=${ord}`, { cookie: other }); assert.equal(r.status, 403); r = await get(`/api/admin/email-preview?order=${ord}`, { cookie }); const em = await r.text(); assert.equal(r.status, 200); assert.ok(em.includes(ord) && em.includes("prototype") && /content-security-policy/.test([...r.headers.keys()].join())); ok("order email preview: admin only, CSP-locked, contains order");
const html = await (await fetch(B + "/")).text(); assert.ok(!html.includes("test-gemini-key") && !html.includes("service-test")); const files = [...html.matchAll(/\/_next\/static\/[^"]+\.js/g)].map((m) => m[0]); let leak = false; for (const f of new Set(files)) { const s = await (await fetch(B + f)).text(); if (s.includes("test-gemini-key") || s.includes("service-test")) leak = true; } assert.ok(!leak); ok("secrets absent from HTML and client JS bundles");
console.log(`\n${n} API checks passed`);
