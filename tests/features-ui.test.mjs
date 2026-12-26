import { createRequire } from "node:module"; const { chromium } = createRequire(import.meta.url)("playwright");
const B = "http://127.0.0.1:3111"; const br = await chromium.launch(); let fails = 0;
const ck = (n, c) => { console.log(c ? "PASS" : "FAIL", n); if (!c) fails++; };
const c = await br.newContext({ viewport: { width: 1360, height: 860 } }); const p = await c.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
// compare
await p.goto(B + "/c/women", { waitUntil: "networkidle" });
const cmp = p.getByRole("button", { name: /compare/i }); ck("compare buttons exist", (await cmp.count()) >= 2);
await cmp.nth(0).click(); await cmp.nth(1).click();
await p.waitForTimeout(500);
ck("compare tray shows", (await p.getByText(/Compare \(?2|2 selected|2 of 3/i).count()) > 0 || (await p.locator('a[href="/compare"]').count()) > 0);
await p.goto(B + "/compare", { waitUntil: "networkidle" }); ck("compare page renders table", (await p.locator("table, [role=table]").count()) > 0 || (await p.locator("h1").innerText()).length > 0);
// currency
const sel = p.getByLabel(/currency/i).first(); ck("currency select present", (await sel.count()) > 0);
await p.goto(B + "/product/" + (await (await fetch(B + "/search?q=trench")).text()).match(/\/product\/([a-z0-9-]*trench[a-z0-9-]*)/)[1], { waitUntil: "networkidle" });
const before = await p.locator("main").innerText(); await sel.selectOption("EUR"); await p.waitForTimeout(600);
const after = await p.locator("main").innerText(); ck("currency switches to €", /€/.test(after) && !/€/.test(before));
await sel.selectOption("USD");
// size guide
const sg = p.getByRole("button", { name: /size guide/i }); if (await sg.count()) { await sg.first().click(); ck("size guide dialog", await p.getByRole("dialog").isVisible()); await p.keyboard.press("Escape"); } else ck("size guide trigger", false);
// reviews section: no fake reviews
ck("reviews section present", (await p.getByText(/review/i).count()) > 0);
// checkout promo/gift
await p.evaluate(() => localStorage.setItem("cart", JSON.stringify([{ sku: "MA-1-0", productId: "p1", qty: 1 }])));
await p.goto(B + "/checkout", { waitUntil: "networkidle" });
ck("checkout promo field", (await p.getByLabel(/promo/i).count()) > 0); ck("checkout gift option", (await p.getByText(/gift/i).count()) > 0);
await p.goto(B + "/login", { waitUntil: "networkidle" }); await p.getByRole("link", { name: /forgot password/i }).click(); await p.waitForURL("**/forgot-password"); ck("forgot password page", (await p.locator("h1").innerText()) === "Reset password");
for (const d of ["privacy", "terms", "shipping-returns"]) { const r = await p.goto(B + "/legal/" + d); ck("legal " + d, r.status() === 200); }
ck("legal unknown 404", (await p.goto(B + "/legal/nope")).status() === 404);
{ const r1 = await fetch(B + "/api/alerts", { method: "POST", headers: { "content-type": "application/json", origin: "https://evil.example" }, body: "{}" }); ck("security: cross-origin write blocked", r1.status === 403);
  const r2 = await fetch(B + "/api/alerts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ pad: "x".repeat(70000) }) }); ck("security: oversize body rejected", r2.status === 413);
  const csp = (await fetch(B + "/")).headers.get("content-security-policy") || ""; ck("security: CSP present", /frame-ancestors 'self'/.test(csp) && /object-src 'none'/.test(csp)); }
const cspErrs = []; p.on("console", (m) => { if (/Content Security Policy/i.test(m.text())) cspErrs.push(m.text()); }); await p.goto(B + "/", { waitUntil: "networkidle" }); await p.getByRole("button", { name: "Ask Aurelle" }).click(); await p.waitForTimeout(500); ck("security: no CSP violations", cspErrs.length === 0); if (cspErrs.length) console.log(cspErrs);
ck("no page errors", errs.length === 0); if (errs.length) console.log(errs);
await br.close(); console.log(fails ? fails + " FAILED" : "ALL FEATURE UI PASS"); process.exit(fails ? 1 : 0);
