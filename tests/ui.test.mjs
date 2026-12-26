import { createRequire } from "node:module"; const { chromium } = createRequire(import.meta.url)("playwright"); import { products } from "./cat.mjs";
const B = "http://127.0.0.1:3111", M = "http://127.0.0.1:4010"; const br = await chromium.launch(); let fails = 0;
const ck = (n, c) => { console.log(c ? "PASS" : "FAIL", n); if (!c) fails++; };
const slug = "longline-trench"; const catalog = products;
for (const [label, ctx] of [["desktop", { viewport: { width: 1360, height: 860 } }], ["mobile", { viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true }]]) {
  const c = await br.newContext(ctx); const p = await c.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(B + "/product/" + (await (await fetch(B + "/search?q=trench")).text()).match(/\/product\/([a-z0-9-]*trench[a-z0-9-]*)/)[1], { waitUntil: "networkidle" });
  const h1 = await p.locator("h1").first().innerText(); ck(label + " PDP loads", /trench/i.test(h1));
  // stock for every sku of this product in mock
  const m = await p.evaluate(() => JSON.stringify([...document.querySelectorAll("script")].map((s) => s.textContent).join("").match(/MA-[0-9A-Za-z-]+/g) || []));
  for (const sku of new Set(JSON.parse(m))) await fetch(M + "/__stock", { method: "POST", body: JSON.stringify({ sku, stock: 50 }) });
  // chat
  const btn = p.getByRole("button", { name: "Ask Aurelle" }); ck(label + " chat button visible", await btn.isVisible());
  if (label === "mobile") { const a = await btn.boundingBox(), b = await p.locator(".fixed.inset-x-0.bottom-0").first().boundingBox(); ck("mobile chat button clear of sticky bar", !b || a.y + a.height <= b.y + 1); }
  await btn.click(); await p.locator("#chat-in").fill("do you have a trench coat?"); await p.keyboard.press("Enter");
  await p.waitForTimeout(300);   await p.getByText(/Instant · 0 tokens/).waitFor({ timeout: 8000 }).catch(() => {}); ck(label + " chat answered instantly (local, 0 tokens)", await p.getByText(/Instant · 0 tokens/).isVisible());
  ck(label + " product chip links shown", (await p.locator('#aurelle-chat a[href^="/product/"]').count()) > 0);
  const box = await p.locator("#aurelle-chat").boundingBox(); ck(label + " chat panel inside viewport", box.x >= 0 && box.y >= 0 && box.x + box.width <= ctx.viewport.width + 1);
  await p.keyboard.press("Escape"); ck(label + " Esc closes chat", !(await p.locator("#aurelle-chat").count()));
  // checkout as guest
  const colour = p.locator('[role="radiogroup"] button, fieldset button').first(); 
  await p.goto(B + "/", { waitUntil: "networkidle" });
  await p.evaluate((s) => localStorage.setItem("cart", JSON.stringify([{ sku: s.sku, productId: s.id, qty: 1 }])), { sku: products[0].variants[0].sku, id: products[0].id });
  await fetch(M + "/__stock", { method: "POST", body: JSON.stringify({ sku: products[0].variants[0].sku, stock: 50 }) });
  await p.goto(B + "/checkout", { waitUntil: "networkidle" });
  await p.getByLabel("Email").fill("guest@example.com"); await p.getByLabel("Full name").fill("Guest Person"); await p.getByLabel("Delivery address").fill("10 Long Street, London");
  await p.getByRole("button", { name: /Place demo order/ }).click(); await p.waitForURL(/\/orders\/AUR-/, { timeout: 10000 }).catch(() => {});
  ck(label + " checkout -> order page", /\/orders\/AUR-/.test(p.url())); await p.getByText("Thank you, Guest").waitFor({ timeout: 5000 }).catch(() => {});
  ck(label + " order confirmation rendered from API", await p.getByText("Thank you, Guest").isVisible());
  ck(label + " bag emptied after order", (await p.evaluate(() => JSON.parse(localStorage.getItem("cart") || "[]").length)) === 0);
  await p.goto(B + "/login"); ck(label + " login form", await p.getByRole("button", { name: "Sign in" }).isVisible());
  await p.goto(B + "/account"); await p.getByText("Sign in to see your orders").waitFor({ timeout: 5000 }).catch(() => {}); ck(label + " account prompts sign-in when anonymous", await p.getByText("Sign in to see your orders").isVisible());
  ck(label + " no horizontal overflow", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  ck(label + " no page errors " + errs.join("|"), !errs.length); await c.close();
}
await br.close(); console.log(fails ? `${fails} FAILED` : "ALL UI PASS"); process.exit(fails ? 1 : 0);
