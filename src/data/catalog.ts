import { Brand, Category, Collection, Product, Variant } from "@/lib/types";

export const brands: Brand[] = [
  { id: "aurelle", name: "Maison Aurelle", story: "The house label: a small range of clothing and objects, edited rather than expanded." },
  { id: "verro", name: "Verro Atelier", story: "Bags and small leather goods, specified by leather, hardware and dimension." },
  { id: "nordhal", name: "Nordhal", story: "Solid-timber furniture, listed with exact dimensions and finishes." },
  { id: "lumen", name: "Lumen & Co.", story: "Audio and household objects with plainly stated specifications." },
  { id: "sylva", name: "Sylva Botanique", story: "Skincare with ingredients listed in full." },
];

const t = (bg: string, fg: string, accent: string, ratio: string, layout: Category["theme"]["layout"]) => ({ bg, fg, accent, ratio, layout });
export const categories: Category[] = [
  { id: "women", slug: "women", name: "Women", intro: "Tailoring, knitwear and evening pieces cut for movement.", theme: t("#d9dcd6", "#16130f", "#c4452b", "3/4", "portrait"), pdp: "fashion", attributes: ["fabric", "fit", "care", "origin"] },
  { id: "women-coats", slug: "women/coats", name: "Coats", parentId: "women", intro: "Wool, cashmere and technical outerwear.", theme: t("#d2d6cf", "#16130f", "#c4452b", "3/4", "portrait"), pdp: "fashion", attributes: ["fabric", "fit", "care", "origin"] },
  { id: "women-knitwear", slug: "women/knitwear", name: "Knitwear", parentId: "women", intro: "Fine-gauge knits in merino, alpaca and mohair.", theme: t("#dadcd5", "#16130f", "#c4452b", "3/4", "portrait"), pdp: "fashion", attributes: ["fabric", "fit", "care", "origin"] },
  { id: "women-cashmere", slug: "women/knitwear/cashmere", name: "Cashmere", parentId: "women-knitwear", intro: "Cashmere knits, fibre and care stated on every piece.", theme: t("#e0dfd8", "#16130f", "#c4452b", "3/4", "portrait"), pdp: "fashion", attributes: ["fabric", "fit", "care", "origin"] },
  { id: "bags", slug: "bags", name: "Bags & Accessories", intro: "Leather and technical bags, backpacks and small goods.", theme: t("#1c2420", "#f6f2ea", "#e0583a", "1/1", "square"), pdp: "accessories", attributes: ["leather", "dimensions", "hardware", "origin"] },
  { id: "bags-handbags", slug: "bags/handbags", name: "Handbags", parentId: "bags", intro: "Structured silhouettes, listed with leather, hardware and dimensions.", theme: t("#1c2420", "#f6f2ea", "#e0583a", "1/1", "square"), pdp: "accessories", attributes: ["leather", "dimensions", "hardware", "origin"] },
  { id: "bags-small", slug: "bags/small-leather", name: "Small Leather Goods", parentId: "bags", intro: "Wallets, cardholders and travel pieces.", theme: t("#202a25", "#f6f2ea", "#e0583a", "1/1", "square"), pdp: "accessories", attributes: ["leather", "dimensions", "hardware", "origin"] },
  { id: "bags-backpacks", slug: "bags/backpacks", name: "Backpacks", parentId: "bags", intro: "Everyday and travel backpacks, listed with fabric, hardware and dimensions.", theme: t("#202a25", "#f6f2ea", "#e0583a", "1/1", "square"), pdp: "accessories", attributes: ["fabric", "dimensions", "hardware"] },
  { id: "home", slug: "home", name: "Home", intro: "Furniture and objects with a long life ahead.", theme: t("#cdd3c7", "#16130f", "#3d5a48", "4/3", "landscape"), pdp: "furniture", attributes: ["wood", "dimensions", "assembly", "finish"] },
  { id: "home-furniture", slug: "home/furniture", name: "Furniture", parentId: "home", intro: "Tables, chairs, storage and seating.", theme: t("#cdd3c7", "#16130f", "#3d5a48", "4/3", "landscape"), pdp: "furniture", attributes: ["wood", "dimensions", "assembly", "finish"] },
  { id: "home-decor", slug: "home/objects", name: "Objects & Textiles", parentId: "home", intro: "Ceramics, throws and candles.", theme: t("#d8d9cd", "#16130f", "#6b5a46", "4/3", "landscape"), pdp: "home", attributes: ["dimensions", "finish", "care", "origin"] },
  { id: "beauty", slug: "beauty", name: "Beauty", intro: "Serums, creams and cleansers.", theme: t("#e6d6d0", "#2a1713", "#a8432e", "4/5", "portrait"), pdp: "beauty", attributes: ["skinType", "ingredients", "volume"] },
  { id: "tech", slug: "tech", name: "Tech", intro: "Audio and devices, beautifully engineered.", theme: t("#0f1318", "#f2f2ee", "#8ea0ff", "1/1", "square"), pdp: "electronics", attributes: ["connectivity", "battery", "warranty", "compatibility"] },
];

export const collections: Collection[] = [
  { id: "winter-26", slug: "winter-26", name: "Winter 2026", kind: "seasonal", blurb: "Weight, warmth, restraint." },
  { id: "icons", slug: "icons", name: "The Icons", kind: "featured", blurb: "The most consistently chosen pieces." },
  { id: "numbered", slug: "numbered", name: "Numbered Edition", kind: "limited", blurb: "Small runs, flagged as such." },
];

// deterministic PRNG so SSR and client agree
function rng(seed: number) { return () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296; }
const r = rng(42);
const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
const palette = [
  { name: "Chalk", hex: "#e4e4de" }, { name: "Clay", hex: "#b4694f" }, { name: "Graphite", hex: "#3a3d40" },
  { name: "Ink", hex: "#16202e" }, { name: "Forest", hex: "#2f4a3c" }, { name: "Oxblood", hex: "#5a1f26" }, { name: "Stone", hex: "#a9a79c" },
];

interface Tpl { cat: string; brand: string; names: string[]; price: [number, number]; sizes?: string[]; kind?: Product["kind"]; attrs: () => Product["attrs"]; colors: number; mats?: string[] }
const tpls: Tpl[] = [
  { cat: "women-coats", brand: "aurelle", names: ["Belted Wool Coat", "Double-Face Overcoat", "Cashmere Wrap Coat", "Technical Parka", "Shearling Aviator", "Longline Trench"], price: [1450, 3900], sizes: ["XS", "S", "M", "L", "XL"], attrs: () => ({ fabric: pick(["Virgin wool", "Cashmere", "Shearling", "Cotton gabardine"]), fit: pick(["Relaxed", "Tailored", "Oversized"]), care: "Dry clean only", origin: pick(["Italy", "Portugal"]) }), colors: 3 },
  { cat: "women-cashmere", brand: "aurelle", names: ["Crewneck Sweater", "Polo Cardigan", "Turtleneck", "Ribbed Vest", "Oversized Hoodie", "Cable Jumper"], price: [420, 990], sizes: ["XS", "S", "M", "L"], attrs: () => ({ fabric: "Cashmere", fit: pick(["Regular", "Relaxed", "Slim"]), care: "Hand wash cold", origin: pick(["Scotland", "Italy"]) }), colors: 5 },
  { cat: "women-knitwear", brand: "aurelle", names: ["Merino Dress", "Alpaca Scarf", "Silk-Wool Cardigan", "Mohair Stole"], price: [260, 780], sizes: ["S", "M", "L"], attrs: () => ({ fabric: pick(["Merino", "Alpaca", "Silk-wool", "Mohair"]), fit: pick(["Regular", "Relaxed"]), care: "Hand wash cold", origin: pick(["Scotland", "Peru"]) }), colors: 3 },
  { cat: "bags-handbags", brand: "verro", names: ["Tote 32", "Top Handle 24", "Bucket Bag", "Shoulder Hobo", "Weekender", "Crossbody Mini", "Envelope Clutch"], price: [1100, 4200], attrs: () => ({ leather: pick(["Calfskin", "Grained calf", "Lambskin", "Ostrich-embossed"]), dimensions: `${pick([22, 26, 32, 38])} × ${pick([16, 20, 24])} × ${pick([9, 12, 15])} cm`, hardware: pick(["Brass", "Palladium", "Gold-plated"]), origin: "Italy" }), colors: 4 },
  { cat: "bags-small", brand: "verro", names: ["Bifold Wallet", "Cardholder", "Passport Cover", "Key Pouch", "Zip Coin Purse", "Travel Organizer"], price: [180, 640], attrs: () => ({ leather: pick(["Calfskin", "Saffiano", "Grained calf"]), dimensions: `${pick([10, 11, 13, 19])} × ${pick([8, 9, 14])} × ${pick([1, 2, 3])} cm`, hardware: pick(["Brass", "Palladium"]), origin: "Italy" }), colors: 5 },
  { cat: "home-furniture", brand: "nordhal", names: ["Lounge Chair", "Dining Table 220", "Writing Desk", "Sideboard", "Three-Seat Sofa", "Bedside Table", "Bookcase", "Stool"], price: [690, 7800], attrs: () => ({ wood: pick(["Oak", "Walnut", "Ash"]), dimensions: `${pick([45, 80, 140, 220])} × ${pick([45, 75, 85])} × ${pick([45, 60, 90])} cm`, assembly: pick(["Fully assembled", "Light assembly", "Assembly service"]), finish: pick(["Oiled", "Smoked", "Lacquered"]) }), colors: 2, mats: ["Oak", "Walnut", "Ash"] },
  { cat: "home-decor", brand: "lumen", names: ["Stoneware Vase", "Wool Throw", "Beeswax Candle Set", "Linen Bedding Set", "Marble Tray", "Carafe Set"], price: [48, 520], kind: "set", attrs: () => ({ dimensions: `${pick([12, 20, 30, 140])} × ${pick([12, 20, 180])} cm`, finish: pick(["Matte glaze", "Natural", "Honed"]), care: "Wipe clean", origin: pick(["Portugal", "Japan", "Denmark"]) }), colors: 3 },
  { cat: "beauty", brand: "sylva", names: ["Night Serum", "Rich Cream", "Cleansing Oil", "Eye Concentrate", "Facial Mist", "Renewal Mask", "Lip Balm"], price: [38, 260], attrs: () => ({ skinType: pick(["All skin types", "Dry", "Combination", "Sensitive"]), ingredients: pick(["Squalane, rose hip", "Hyaluronic acid, lavender", "Jojoba, helichrysum", "Peptides, immortelle"]), volume: pick(["15 ml", "30 ml", "50 ml", "100 ml"]) }), colors: 0 },
  { cat: "tech", brand: "lumen", names: ["Wireless Headphones", "Bookshelf Speaker", "Turntable", "Smart Lamp", "Portable Speaker", "Earbuds Pro"], price: [190, 1800], attrs: () => ({ connectivity: pick(["Bluetooth 5.3", "Wi-Fi + Bluetooth", "Wired + Bluetooth"]), battery: pick(["32 hours", "12 hours", "Mains powered"]), warranty: pick(["2 years", "3 years", "5 years"]), compatibility: "iOS, Android, macOS, Windows" }), colors: 3 },
];

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const tones: [string, string][] = [["#cfd3cc", "#9aa49b"], ["#d3d0c8", "#a39f93"], ["#c3cbc4", "#8d9a91"], ["#cdc6c2", "#9b918c"], ["#c9ced4", "#939ba6"], ["#26302b", "#3b4943"], ["#1b2027", "#333c47"]];

function build(): Product[] {
  const out: Product[] = [];
  let n = 0;
  for (const tpl of tpls) {
    for (const name of tpl.names) {
      for (let v = 0; v < (tpl.names.length > 6 ? 1 : 2); v++) {
        const base = Math.round((tpl.price[0] + r() * (tpl.price[1] - tpl.price[0])) / 5) * 5;
        const cols = tpl.colors ? palette.slice(0, tpl.colors).map((_, i) => palette[(i + v * 2 + n) % palette.length]) : [];
        const variants: Variant[] = [];
        const sizes = tpl.sizes ?? [undefined];
        const mats = tpl.mats ?? [undefined];
        for (const c of cols.length ? cols : [undefined])
          for (const s of sizes) for (const m of mats)
            variants.push({ sku: `MA-${n}-${variants.length}`, color: c?.name, size: s, material: m, price: m === "Walnut" ? Math.round(base * 1.12) : undefined, stock: r() < 0.12 ? 0 : Math.floor(r() * 14) });
        const onSale = r() < 0.15;
        const reviewed = r() < 0.6;
        const title = v ? `${name} II` : name;
        out.push({
          id: `p${n}`, slug: `${slug(title)}-${n}`, title, brandId: tpl.brand, categoryId: tpl.cat,
          kind: tpl.kind ?? (tpl.mats ? "configurable" : variants.length > 1 ? "variant" : "simple"),
          basePrice: onSale ? Math.round(base * 0.8) : base, compareAt: onSale ? base : undefined, currency: "USD",
          tone: tones[(n + v) % tones.length], images: 5, colors: cols, variants, attrs: tpl.attrs(),
          collectionIds: [r() < 0.35 ? "winter-26" : "", r() < 0.2 ? "icons" : "", r() < 0.06 ? "numbered" : ""].filter(Boolean),
          tags: [], createdAt: new Date(Date.UTC(2026, 11, 1) - Math.floor(r() * 220) * 864e5).toISOString(),
          sales: Math.floor(r() * 400), views: Math.floor(r() * 4000),
          rating: reviewed ? { avg: Math.round((4 + r()) * 10) / 10, count: 3 + Math.floor(r() * 120) } : undefined,
          seo: { title: `${title} | Maison Aurelle`, description: `${title} — ${tpl.cat.replace("-", " ")}.` },
        });
        n++;
      }
    }
  }
  // sets/bundles: a complete-the-look bundle from existing product ids
  out.push({ id: "bundle1", slug: "the-winter-edit-bundle", title: "The Winter Edit", brandId: "aurelle", categoryId: "women", kind: "bundle", basePrice: 2390, compareAt: 2690, currency: "USD", tone: tones[0], images: 5, colors: [], variants: [{ sku: "MA-BUNDLE-1", stock: 5 }], attrs: { care: "See individual items" }, collectionIds: ["winter-26"], tags: [], createdAt: "2026-11-20T00:00:00Z", sales: 40, views: 900, bundleOf: [out[0].id, out[6].id, out[0 + 12].id], seo: { title: "The Winter Edit", description: "Coat, cashmere and scarf." } });
  return out;
}
const built = build();

// ---- Real photography. Matched by title; colours, specs and variants are aligned to what the photos show. ----
const img = (names: string[]) => names.map((n) => `/images/products/${n}.jpg`);
function realise(p: Product, o: { images: string[]; colour?: { name: string; hex: string }; attrs?: Product["attrs"]; sizes?: string[] }) {
  p.imageUrls = o.images; p.images = o.images.length; if (o.attrs) p.attrs = { ...p.attrs, ...o.attrs };
  p.colors = o.colour ? [o.colour] : [];
  const sizes = o.sizes ?? [undefined]; let n = 0;
  p.variants = sizes.map((sz) => ({ sku: `${p.id.toUpperCase()}-R${n++}`, color: o.colour?.name, size: sz, stock: 3 + (n * 4) % 9 }));
  p.kind = sizes.length > 1 ? "variant" : "simple";
}
const byTitle = (t: string) => built.find((p) => p.title === t)!;
realise(byTitle("Belted Wool Coat"), { images: img(["belted-wool-coat__p0__01-hero-front", "belted-wool-coat__p0__03-fabric-macro", "belted-wool-coat__p0__04-detail-closure-and-collar"]), colour: { name: "Ecru", hex: "#ebe5d6" }, sizes: ["XS", "S", "M", "L", "XL"], attrs: { fabric: "Wool", fit: "Relaxed", care: "Dry clean only" } });
realise(byTitle("Longline Trench"), { images: img(["trench-1-flat", "trench-2-button", "trench-3-worn", "trench-4-back"]), colour: { name: "Ecru", hex: "#e6dcc8" }, sizes: ["XS", "S", "M", "L", "XL"], attrs: { fabric: "Cotton gabardine", fit: "Tailored", care: "Dry clean only" } });
realise(byTitle("Crossbody Mini"), { images: img(["crossbody-1-front", "crossbody-2-back", "crossbody-3-worn"]), colour: { name: "Cognac", hex: "#a65a2c" }, attrs: { leather: "Calfskin", hardware: "Brass" } });
realise(byTitle("Tote 32"), { images: img(["tote-1-top", "tote-2-detail"]), colour: { name: "Tan", hex: "#b5642f" }, attrs: { leather: "Grained calf", hardware: "Brass" } });
realise(byTitle("Dining Table 220"), { images: img(["table-a-1-low", "table-a-2-detail"]), attrs: { wood: "Oak", finish: "Smoked" } });
{ // second table: its own product, since the photo shows a different design from the first
  const base = byTitle("Dining Table 220");
  const t: Product = { ...base, id: "p-dt180", slug: "dining-table-180-p-dt180", title: "Dining Table 180", basePrice: 3150, compareAt: undefined, createdAt: "2026-12-02T00:00:00Z", sales: 310, views: 2600, rating: { avg: 4.8, count: 21 }, attrs: { ...base.attrs, wood: "Walnut", finish: "Oiled", dimensions: "180 × 75 × 90 cm" }, seo: { title: "Dining Table 180", description: "Dining table, walnut, oiled finish." } };
  realise(t, { images: img(["table-b-1"]), attrs: { wood: "Walnut", finish: "Oiled" } }); t.kind = "configurable";
  t.variants = [{ sku: "P-DT180-R0", stock: 6 }]; built.push(t);
}
{ // backpack: new product in a new subcategory (photos show a woven technical fabric, not leather)
  const base = byTitle("Tote 32");
  const b: Product = { ...base, id: "p-bp1", slug: "daily-backpack-p-bp1", title: "Daily Backpack", brandId: "aurelle", categoryId: "bags-backpacks", basePrice: 380, compareAt: undefined, createdAt: "2026-12-05T00:00:00Z", sales: 360, views: 3100, rating: undefined, collectionIds: [], attrs: { fabric: "Woven nylon", hardware: "Gunmetal", dimensions: "30 × 44 × 14 cm" }, seo: { title: "Daily Backpack", description: "Black everyday backpack with padded straps, front zip pocket and side pockets." } };
  realise(b, { images: img(["backpack-1-front", "backpack-2-side", "backpack-3-zip", "backpack-4-worn", "backpack-5-held"]), colour: { name: "Black", hex: "#1b1b1d" }, attrs: b.attrs });
  b.variants = [{ sku: "P-BP1-R0", color: "Black", stock: 9 }]; built.push(b);
}
import manifest from "./imageManifest.json";
import adminProducts from "./adminProducts.json";
// Photos dropped into public/images/products with the shot-list naming (see README) are picked up automatically.
for (const p of built) { const m = (manifest as Record<string, string[]>)[p.id]; if (m?.length) { p.imageUrls = m; p.images = m.length; } }
// Products created in the /admin product dashboard (src/data/adminProducts.json).
export const products: Product[] = [...built, ...(adminProducts as Product[])];
