import { createRequire } from "node:module"; const { chromium } = createRequire(import.meta.url)("playwright");
const B = "http://127.0.0.1:3111"; const br = await chromium.launch(); let f = 0; const ck = (n, c) => { console.log(c ? "PASS" : "FAIL", n); if (!c) f++; };
const p = await (await br.newContext({ viewport: { width: 1360, height: 860 } })).newPage(); await p.goto(B + "/c/women", { waitUntil: "networkidle" }); await p.waitForTimeout(800);
await p.getByRole("button", { name: /to wishlist/i }).first().click(); await p.waitForTimeout(500); ck("wishlist toast appears", /saved/i.test(await p.locator("[role=status] .toast").innerText()));
await p.screenshot({ path: "/tmp/toast.png" });
await p.getByRole("button", { name: /^Remove .* from wishlist/i }).first().click(); await p.waitForTimeout(400); ck("removal toast", /removed/i.test(await p.locator("[role=status] .toast").innerText()));
await p.getByRole("button", { name: /compare/i }).first().click(); await p.waitForTimeout(400); ck("compare toast", /compare/i.test(await p.locator('[role=status] .toast').innerText()));
await p.waitForTimeout(3200); ck("toast disappears", (await p.locator('[role=status] .toast').count()) === 0);
await br.close(); console.log(f ? "FAILED" : "ALL TOAST PASS"); process.exit(f ? 1 : 0);
