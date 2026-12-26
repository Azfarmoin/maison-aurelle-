import { createRequire } from "node:module"; import { readFileSync } from "node:fs"; const { chromium } = createRequire(import.meta.url)("playwright");
const axe = readFileSync("node_modules/axe-core/axe.min.js", "utf8"); const B = "http://127.0.0.1:3111"; const br = await chromium.launch(); let total = 0;
const pages = ["/", "/c/women", "/c/bags/backpacks", "/product/belted-wool-coat-0", "/search?q=trench", "/cart", "/checkout", "/login", "/register", "/account", "/wishlist", "/about", "/help", "/compare", "/offline.html", "/forgot-password", "/reset-password", "/legal/privacy"];
for (const u of pages) { const p = await (await br.newContext({ viewport: { width: 1280, height: 800 } })).newPage(); await p.goto(B + u, { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
  await p.evaluate(axe); const r = await p.evaluate(() => axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa"], resultTypes: ["violations"] }));
  console.log(u, r.violations.length ? "" : "clean"); for (const v of r.violations) { total += v.nodes.length; console.log("  -", v.id, `(${v.impact})`, v.nodes.length, "e.g.", v.nodes[0].target.join(" "), "|", (v.nodes[0].failureSummary || "").split("\n")[1]?.trim().slice(0, 140)); } }
await br.close(); console.log("violating nodes:", total);
