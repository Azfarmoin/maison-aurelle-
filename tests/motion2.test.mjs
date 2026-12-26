import { createRequire } from "node:module"; const { chromium } = createRequire(import.meta.url)("playwright");
const B = "http://127.0.0.1:3111"; const br = await chromium.launch(); let fails = 0; const ck = (n, c) => { console.log(c ? "PASS" : "FAIL", n); if (!c) fails++; };
const ctx = await br.newContext({ viewport: { width: 1360, height: 900 } }); const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
await p.goto(B + "/c/women/coats", { waitUntil: "networkidle" });
// tilt
const card = p.locator("article a[data-cursor='View']").first(); await card.scrollIntoViewIfNeeded(); const bb = await card.boundingBox();
await p.mouse.move(bb.x + bb.width * .85, bb.y + bb.height * .2, { steps: 6 }); await p.waitForTimeout(500);
const tf = await card.evaluate((e) => getComputedStyle(e).transform); ck("card tilts toward pointer (3D transform applied)", tf !== "none" && /matrix3d/.test(tf));
await p.mouse.move(5, 5); await p.waitForTimeout(1400); const tf2 = await card.evaluate((e) => getComputedStyle(e).transform); ck("card settles flat after pointer leaves", tf2 === "none" || /matrix3d\(1, 0, 0, 0, 0, 1/.test(tf2) || /matrix\(1, 0, 0, 1, 0, 0\)/.test(tf2));
// morph: go to a real-photo product listing
await p.goto(B + "/c/women/coats", { waitUntil: "networkidle" }); const c2 = p.locator("article a[data-cursor='View']", { has: p.locator("img[src*='belted-wool-coat']") }).first();
ck("real-photo coat card present", await c2.count() > 0); await c2.scrollIntoViewIfNeeded(); await p.waitForTimeout(1200);
await c2.click(); await p.waitForTimeout(250);
const midFlag = await p.evaluate(() => document.documentElement.dataset.morph); const flyer = await p.evaluate(() => [...document.body.children].some((n) => n.style && n.style.zIndex === "80"));
await p.waitForURL(/\/product\//); await p.waitForTimeout(300);
const flying = await p.evaluate(() => [...document.body.children].some((n) => n.style && n.style.zIndex === "80"));
ck("morph overlay appears on product page", flying || flyer); await p.waitForTimeout(1600);
const done = await p.evaluate(() => ({ overlay: [...document.body.children].some((n) => n.style && n.style.zIndex === "80"), flag: document.documentElement.dataset.morph || null, op: getComputedStyle(document.querySelector("[data-morph-target]")).opacity }));
ck("morph cleans up (no overlay, flag removed, target visible)", !done.overlay && !done.flag && done.op === "1");
// curtain on normal nav
await p.goto(B + "/", { waitUntil: "networkidle" }); await p.locator("header a", { hasText: /^Saved$/ }).first().click(); await p.waitForTimeout(150);
const cur = await p.locator(".curtain3").count(); ck("route curtain shows on normal navigation", cur > 0); await p.waitForTimeout(1000); ck("curtain removed after", (await p.locator(".curtain3").count()) === 0);
// bag roll
await p.goto(B + "/", { waitUntil: "networkidle" }); await p.evaluate(() => localStorage.setItem("cart", JSON.stringify([]))); await p.reload({ waitUntil: "networkidle" });
const before = await p.locator("#bag-btn .roll").innerText();
await p.evaluate(() => { const s = JSON.parse(localStorage.getItem("cart") || "[]"); });
ck("bag counter renders with roll markup", before.trim() === "0");
ck("no page errors " + errs.join("|"), !errs.length);
// reduced motion
const rc = await br.newContext({ viewport: { width: 1360, height: 900 }, reducedMotion: "reduce" }); const rp = await rc.newPage(); await rp.goto(B + "/c/women/coats", { waitUntil: "networkidle" }); const rcard = rp.locator("article a[data-cursor='View']").first(); await rcard.scrollIntoViewIfNeeded(); const rb = await rcard.boundingBox(); await rp.mouse.move(rb.x + rb.width * .9, rb.y + 10, { steps: 4 }); await rp.waitForTimeout(400);
ck("reduced motion: no tilt", (await rcard.evaluate((e) => getComputedStyle(e).transform)) === "none");
await rcard.click(); await rp.waitForURL(/\/product\//); await rp.waitForTimeout(300); ck("reduced motion: no morph overlay or curtain", !(await rp.evaluate(() => [...document.body.children].some((n) => n.style && n.style.zIndex === "80"))) && (await rp.locator(".curtain3").count()) === 0);
await br.close(); console.log(fails ? `${fails} FAILED` : "ALL MOTION PASS"); process.exit(fails ? 1 : 0);
