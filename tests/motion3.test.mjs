import { createRequire } from "module"; const { chromium } = createRequire(import.meta.url)("playwright");
const b = await chromium.launch(); let fail = 0; const ok = (n, c) => { console.log(c ? "PASS" : "FAIL", n); if (!c) fail++; };
const pg = await b.newPage({ viewport: { width: 1400, height: 900 } }); const errs = []; pg.on("pageerror", e => errs.push(e.message));
await pg.goto("http://localhost:3111/c/women", { waitUntil: "networkidle" }).catch(() => {});
await pg.evaluate(() => scrollTo(0, 1800)); await pg.waitForTimeout(300);
const hidden = await pg.evaluate(() => [...document.querySelectorAll("article img")].some(i => { const w = i.parentElement; return w && getComputedStyle(w).clipPath !== "none" && getComputedStyle(w).clipPath.includes("100%"); }));
await pg.waitForTimeout(2200);
const left = await pg.evaluate(() => [...document.querySelectorAll("article img")].filter(i => { const r = i.getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight && r.left >= 0 && r.right <= innerWidth && getComputedStyle(i.parentElement).clipPath.includes("100%"); }).length);
ok("on-screen images finish revealing (clip cleared)", left === 0); console.log("  (mid-reveal seen:", hidden, ")");
// glow vars follow pointer
const card = pg.locator("article a[data-cursor=View]").first(); await card.scrollIntoViewIfNeeded(); const bx = await card.boundingBox(); await pg.mouse.move(bx.x + bx.width * .25, bx.y + bx.height * .5, { steps: 4 }); await pg.waitForTimeout(150);
ok("card light follows pointer", (await card.evaluate(e => e.style.getPropertyValue("--mx"))).startsWith("2"));
// price tween ends on right value
await pg.goto("http://localhost:3111/product/belted-wool-coat-0", { waitUntil: "networkidle" }).catch(() => {}); await pg.waitForTimeout(500);
const txt = await pg.locator("h1").first().textContent(); ok("pdp loads", /Coat/.test(txt));
const sz = pg.getByRole("button", { name: "L", exact: true }).first(); if (await sz.count()) { await sz.click(); await pg.waitForTimeout(1200); }
const shown = await pg.locator("p.mt-5 span[aria-hidden]").first().textContent(); const sr = await pg.locator("p.mt-5 span.sr-only").first().textContent(); ok("price tween settles on final price " + shown, shown === sr);
const r = await b.newPage({ viewport: { width: 1400, height: 900 }, reducedMotion: "reduce" }); await r.goto("http://localhost:3111/c/women", { waitUntil: "networkidle" }).catch(() => {}); await r.evaluate(() => scrollTo(0, 1800)); await r.waitForTimeout(300);
ok("reduced motion: no clip-path hiding", await r.evaluate(() => ![...document.querySelectorAll("article img")].some(i => getComputedStyle(i.parentElement).clipPath.includes("100%"))));
ok("no page errors " + errs.join("|"), !errs.length); await b.close(); process.exit(fail ? 1 : 0);
