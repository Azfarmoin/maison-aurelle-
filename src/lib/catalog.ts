import { products, categories, brands, collections } from "@/data/catalog";
import { attributes } from "@/data/attributes";
import { Category, Facets, Product } from "./types";

export const getCategory = (slug: string) => categories.find((c) => c.slug === slug);
export const getBrand = (id: string) => brands.find((b) => b.id === id)!;
export const getProduct = (slug: string) => products.find((p) => p.slug === slug);
export const childrenOf = (id: string) => categories.filter((c) => c.parentId === id);
export const descendantIds = (id: string): string[] => [id, ...childrenOf(id).flatMap((c) => descendantIds(c.id))];
export const topLevel = () => categories.filter((c) => !c.parentId);
export const breadcrumb = (c: Category): Category[] => (c.parentId ? [...breadcrumb(categories.find((x) => x.id === c.parentId)!), c] : [c]);
export const inCategory = (id: string) => { const ids = new Set(descendantIds(id)); return products.filter((p) => ids.has(p.categoryId)); };
export const inStock = (p: Product) => p.variants.some((v) => v.stock > 0);
export const isNew = (p: Product) => Date.now() - +new Date(p.createdAt) < 45 * 864e5 || +new Date(p.createdAt) > Date.UTC(2026, 9, 25);

// ---- Dynamic facets: derived from the products in view, not hardcoded per category ----
export interface Filters { brand?: string[]; color?: string[]; size?: string[]; material?: string[]; avail?: boolean; rating?: number; min?: number; max?: number; attrs?: Record<string, string[]> }

export function buildFacets(list: Product[]): { facets: Facets; attrFacets: Record<string, Record<string, number>>; price: [number, number] } {
  const f: Facets = { brand: {}, color: {}, size: {}, material: {} };
  const attrFacets: Record<string, Record<string, number>> = {};
  const inc = (o: Record<string, number>, k?: string) => { if (k) o[k] = (o[k] || 0) + 1; };
  for (const p of list) {
    inc(f.brand, getBrand(p.brandId).name);
    new Set(p.variants.map((v) => v.color)).forEach((c) => inc(f.color, c));
    new Set(p.variants.map((v) => v.size)).forEach((s) => inc(f.size, s));
    new Set(p.variants.map((v) => v.material)).forEach((m) => inc(f.material, m));
    for (const def of attributes) if (def.filterable && p.attrs[def.key] !== undefined) { attrFacets[def.key] ??= {}; inc(attrFacets[def.key], String(p.attrs[def.key])); }
  }
  const prices = list.map((p) => p.basePrice);
  return { facets: f, attrFacets, price: [Math.min(...prices, 0) || 0, Math.max(...prices, 0)] };
}

export function applyFilters(list: Product[], f: Filters): Product[] {
  return list.filter((p) => {
    if (f.brand?.length && !f.brand.includes(getBrand(p.brandId).name)) return false;
    if (f.color?.length && !p.variants.some((v) => v.color && f.color!.includes(v.color))) return false;
    if (f.size?.length && !p.variants.some((v) => v.size && f.size!.includes(v.size) && v.stock > 0)) return false;
    if (f.material?.length && !p.variants.some((v) => v.material && f.material!.includes(v.material))) return false;
    if (f.avail && !inStock(p)) return false;
    if (f.rating && (p.rating?.avg ?? 0) < f.rating) return false;
    if (f.min !== undefined && p.basePrice < f.min) return false;
    if (f.max !== undefined && p.basePrice > f.max) return false;
    for (const [k, vals] of Object.entries(f.attrs ?? {})) if (vals.length && !vals.includes(String(p.attrs[k]))) return false;
    return true;
  });
}

export type Sort = "featured" | "new" | "price-asc" | "price-desc" | "rating" | "popular";
export function sortProducts(list: Product[], s: Sort): Product[] {
  const a = [...list];
  const cmp: Record<Sort, (x: Product, y: Product) => number> = {
    featured: (x, y) => (+!!y.imageUrls - +!!x.imageUrls) || (y.sales * 0.6 + y.views * 0.01 - (x.sales * 0.6 + x.views * 0.01)),
    new: (x, y) => +new Date(y.createdAt) - +new Date(x.createdAt),
    "price-asc": (x, y) => x.basePrice - y.basePrice, "price-desc": (x, y) => y.basePrice - x.basePrice,
    rating: (x, y) => (y.rating?.avg ?? 0) - (x.rating?.avg ?? 0), popular: (x, y) => y.sales - x.sales,
  };
  return a.sort(cmp[s]);
}

// ---- Recommendations from real relationships (same category/brand, price proximity, shared collections) ----
export function similar(p: Product, n = 8) {
  return products.filter((x) => x.id !== p.id && x.categoryId === p.categoryId)
    .sort((a, b) => Math.abs(a.basePrice - p.basePrice) - Math.abs(b.basePrice - p.basePrice)).slice(0, n);
}
export function alternativePricePoints(p: Product, n = 4) {
  return products.filter((x) => x.id !== p.id && x.categoryId === p.categoryId && Math.abs(x.basePrice / p.basePrice - 1) > 0.25)
    .sort((a, b) => Math.abs(a.basePrice - p.basePrice) - Math.abs(b.basePrice - p.basePrice)).slice(0, n);
}
const complements: Record<string, string[]> = { "women-coats": ["women-cashmere", "women-knitwear", "bags-handbags"], "women-cashmere": ["women-coats", "bags-small"], "women-knitwear": ["women-coats", "bags-handbags"], "bags-handbags": ["bags-small", "women-coats"], "bags-small": ["bags-handbags"], "home-furniture": ["home-decor"], "home-decor": ["home-furniture"], beauty: ["bags-small"], tech: ["home-decor"] };
export function complementary(p: Product, n = 4) {
  const cats = complements[p.categoryId] ?? [];
  return products.filter((x) => cats.includes(x.categoryId) && x.id !== p.id && x.collectionIds.some((c) => p.collectionIds.includes(c)) || (cats.includes(x.categoryId) && x.brandId === p.brandId))
    .sort((a, b) => b.sales - a.sales).slice(0, n);
}
export const bestsellers = (n = 10) => [...products].sort((a, b) => b.sales - a.sales).slice(0, n);
export const newArrivals = (n = 10) => [...products].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)).slice(0, n);
export const trending = (n = 8) => [...products].sort((a, b) => b.views / (1 + b.sales) - a.views / (1 + a.sales)).slice(0, n);
export const premium = (n = 6) => [...products].sort((a, b) => b.basePrice - a.basePrice).slice(0, n);
export const inCollection = (id: string) => products.filter((p) => p.collectionIds.includes(id));
export { products, categories, brands, collections, attributes };

// ---- Search: scoring + Levenshtein typo tolerance ----
function lev(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
const fuzzy = (term: string, word: string) => word.includes(term) ? 2 : term.length > 3 && word.split(/\s+/).some((w) => lev(term, w.slice(0, term.length + 1)) <= 1) ? 1 : 0;
export function search(q: string) {
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return { products: [] as Product[], categories: [] as Category[], brands: [] as typeof brands, corrected: false };
  const scored = products.map((p) => {
    const hay = `${p.title} ${getBrand(p.brandId).name} ${categories.find((c) => c.id === p.categoryId)!.name} ${Object.values(p.attrs).join(" ")} ${p.colors.map((c) => c.name).join(" ")}`.toLowerCase();
    let s = 0; for (const t of terms) { const m = fuzzy(t, hay); if (!m) return { p, s: 0 }; s += m; }
    return { p, s };
  }).filter((x) => x.s > 0).sort((a, b) => b.s - a.s || b.p.sales - a.p.sales);
  const exact = scored.some((x) => x.s >= terms.length * 2);
  return {
    products: scored.map((x) => x.p), corrected: !exact && scored.length > 0,
    categories: categories.filter((c) => terms.some((t) => fuzzy(t, c.name.toLowerCase()))),
    brands: brands.filter((b) => terms.some((t) => fuzzy(t, b.name.toLowerCase()))),
  };
}
export const popularSearches = () => {
  const bySales = new Map<string, number>();
  for (const p of products) { const k = p.title.replace(/ II$/, ""); bySales.set(k, (bySales.get(k) ?? 0) + p.sales); }
  return [...bySales.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k]) => k);
};
// Display currency (fixed demo rates; orders are always recorded in USD).
export const CURRENCIES = { USD: { rate: 1, locale: "en-US" }, EUR: { rate: 0.92, locale: "de-DE" }, GBP: { rate: 0.79, locale: "en-GB" }, PKR: { rate: 280, locale: "en-PK" } } as const;
export type CurrencyCode = keyof typeof CURRENCIES;
let curCode: CurrencyCode = "USD"; const nfs: Partial<Record<CurrencyCode, Intl.NumberFormat>> = {};
export const setCurrency = (c: string) => { if (c in CURRENCIES) curCode = c as CurrencyCode; }; export const getCurrency = () => curCode;
export const fmt = (n: number) => { const c = CURRENCIES[curCode]; const nf = (nfs[curCode] ??= new Intl.NumberFormat(c.locale, { style: "currency", currency: curCode, maximumFractionDigits: 0 })); return nf.format(n * c.rate); };
