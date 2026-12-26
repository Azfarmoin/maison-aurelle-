import { createRequire } from "node:module"; const { chromium } = createRequire(import.meta.url)("playwright");
const br = await chromium.launch(); let f = 0; const ck = (n, c) => { console.log(c ? "PASS" : "FAIL", n); if (!c) f++; };
const p = await (await br.newContext({ viewport: { width: 1360, height: 860 } })).newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
await p.goto("http://127.0.0.1:3111/c/women", { waitUntil: "networkidle" }); await p.waitForTimeout(2200);
ck("card images wiped in", await p.evaluate(() => document.querySelectorAll("[data-wipe].wiped").length >= 4));
// scramble
const a = p.locator("header nav a").first(); const orig = await a.textContent(); await p.mouse.move(5, 400); await a.hover(); await p.waitForTimeout(150);
const mid = await a.textContent(); await p.waitForTimeout(700); const end = await a.textContent();
ck("nav link scrambles then restores", mid !== orig && end === orig);
// skew
await p.mouse.move(680, 500); await p.mouse.wheel(0, 1800); let sk = false; for (let i = 0; i < 25 && !sk; i++) { await p.waitForTimeout(40); sk = await p.evaluate(() => [...document.querySelectorAll(".skew-card")].some((e) => /skew/.test(e.style.transform))); }
ck("cards skew while scrolling", sk);
let gone = false; for (let i = 0; i < 40 && !gone; i++) { await p.waitForTimeout(250); gone = await p.evaluate(() => ![...document.querySelectorAll(".skew-card")].some((e) => /skew/.test(e.style.transform))); } ck("skew settles to none", gone);
ck("no page errors", errs.length === 0); await br.close(); console.log(f ? "FAILED" : "ALL V40 PASS"); process.exit(f ? 1 : 0);
