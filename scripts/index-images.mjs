// Scans public/images/products for files named  <slug>__<productId>__<NN>-<shot>.(jpg|jpeg|png|webp)
// and writes src/data/imageManifest.json  { "<productId>": ["/images/products/...", ...] } ordered by shot number.
import { readdirSync, writeFileSync, mkdirSync } from "node:fs";
const dir = "public/images/products"; const out = {};
for (const f of readdirSync(dir)) {
  const m = /^.+__([A-Za-z0-9-]+)__(\d{2})-[^/]+\.(jpe?g|png|webp)$/i.exec(f); if (!m) continue;
  (out[m[1]] ??= []).push({ n: Number(m[2]), f });
}
const manifest = Object.fromEntries(Object.entries(out).map(([id, l]) => [id, l.sort((a, b) => a.n - b.n || a.f.localeCompare(b.f)).map((x) => `/images/products/${x.f}`)]));
mkdirSync("src/data", { recursive: true }); writeFileSync("src/data/imageManifest.json", JSON.stringify(manifest, null, 1));
console.log(`image manifest: ${Object.keys(manifest).length} products, ${Object.values(manifest).flat().length} files`);
