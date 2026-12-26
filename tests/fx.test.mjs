import { createRequire } from "node:module"; import fs from "node:fs"; const { chromium } = createRequire(import.meta.url)("playwright");
const br = await chromium.launch(); let f = 0; const ck = (n, c) => { console.log(c ? "PASS" : "FAIL", n); if (!c) f++; };
const css = fs.readFileSync("src/app/fx.css", "utf8"); const defined = new Set([...css.matchAll(/\.fx-([a-z-]+?)(?=[{:.>\s,])/g)].map((m) => m[1]).filter((n) => !["hold", "pre"].includes(n)));
ck("library defines 100 effects (" + defined.size + ")", defined.size === 100);
const p = await (await br.newContext({ viewport: { width: 1360, height: 900 } })).newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
const used = new Set();
for (const u of ["/", "/c/women", "/c/bags", "/c/home", "/c/beauty", "/c/tech", "/search?q=coat", "/login", "/register", "/cart", "/about", "/compare", "/wishlist", "/legal/privacy", "/nope-404", "/product/" + (await (await fetch("http://127.0.0.1:3111/c/women")).text()).match(/\/product\/([a-z0-9-]+)/)[1], "/help", "/checkout"]) {
  await p.goto("http://127.0.0.1:3111" + u, { waitUntil: "networkidle" }); await p.waitForTimeout(600);
  for (let y = 0; y < 40 && !(await p.evaluate(() => scrollY + innerHeight >= document.documentElement.scrollHeight - 4)); y++) { await p.mouse.wheel(0, 900); await p.waitForTimeout(200); }
  await p.waitForTimeout(1200);
  (await p.evaluate(() => [...document.querySelectorAll("[data-fx]")].map((e) => e.dataset.fx))).forEach((n) => used.add(n));
  ck(u + " nothing stuck hidden", await p.evaluate(() => [...document.querySelectorAll("main .fx-pre:not(.play)")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.left < innerWidth && r.right > 0 && !e.closest("details:not([open])"); }).length === 0));
}
console.log("distinct effects live on the site:", used.size, [...used].sort().join(" ")); ck("≥ 60 distinct effects live", used.size >= 60);
await p.goto("http://127.0.0.1:3111/", { waitUntil: "networkidle" }); await p.waitForTimeout(1500);
ck("no .fx-pre left hidden in view", await p.evaluate(() => [...document.querySelectorAll(".fx-pre:not(.play)")].every((e) => { const r = e.getBoundingClientRect(); return r.bottom < 0 || r.top > innerHeight * 0.95; })));
ck("waiting elements stay focusable (not visibility:hidden)", await p.evaluate(() => [...document.querySelectorAll(".fx-pre,.fx-hold>*")].every((e) => getComputedStyle(e).visibility !== "hidden")));
ck("no page errors", errs.length === 0); await br.close(); console.log(f ? "FAILED" : "ALL FX PASS"); process.exit(f ? 1 : 0);
