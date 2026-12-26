// Pure validation + Product construction for dashboard-created products.
import { brands, categories, collections } from "@/data/catalog";
import { attributes } from "@/data/attributes";
import type { Product, Variant } from "@/lib/types";

export interface AdminProductInput {
  title?: unknown; brandId?: unknown; categoryId?: unknown; basePrice?: unknown; compareAt?: unknown;
  description?: unknown; seoTitle?: unknown; stock?: unknown; kind?: unknown;
  sizes?: unknown; colors?: unknown; materials?: unknown; attrs?: unknown;
  collectionIds?: unknown; imageUrls?: unknown;
}
export type ValidInput = {
  title: string; brandId: string; categoryId: string; basePrice: number; compareAt?: number;
  description: string; seoTitle: string; stock: number; kind: Product["kind"];
  sizes: string[]; colors: { name: string; hex: string }[]; materials: string[];
  attrs: Record<string, string>; collectionIds: string[]; imageUrls: string[];
};
const brandIds = new Set(brands.map((b) => b.id));
const categoryIds = new Set(categories.map((c) => c.id));
const collectionIds = new Set(collections.map((c) => c.id));
const attrKeys = new Set(attributes.map((a) => a.key));
const KINDS = new Set<Product["kind"]>(["simple", "variant", "configurable", "bundle", "set", "digital"]);
const str = (v: unknown, max: number) => typeof v === "string" ? v.trim().slice(0, max) : "";
const list = (v: unknown, max: number, len: number) => Array.isArray(v) ? v.slice(0, max).map((x) => str(x, len)).filter(Boolean) : [];

export function validateAdminProduct(b: AdminProductInput): { ok: true; value: ValidInput } | { ok: false; error: string } {
  const title = str(b.title, 120), brandId = str(b.brandId, 60), categoryId = str(b.categoryId, 60);
  if (title.length < 2) return { ok: false, error: "Enter a product title (at least 2 characters)." };
  if (!brandIds.has(brandId)) return { ok: false, error: "Choose a valid brand." };
  if (!categoryIds.has(categoryId)) return { ok: false, error: "Choose a valid department." };
  const basePrice = Number(b.basePrice);
  if (!Number.isFinite(basePrice) || basePrice < 1 || basePrice > 100000) return { ok: false, error: "Enter a price between $1 and $100,000." };
  let compareAt: number | undefined;
  if (b.compareAt !== undefined && b.compareAt !== null && b.compareAt !== "") {
    compareAt = Number(b.compareAt);
    if (!Number.isFinite(compareAt) || compareAt <= basePrice || compareAt > 100000) return { ok: false, error: "Compare-at price must be higher than the price." };
  }
  const stock = Number(b.stock ?? 0);
  if (!Number.isInteger(stock) || stock < 0 || stock > 100000) return { ok: false, error: "Enter a whole-number stock level (0–100,000)." };

  const sizes = Array.from(new Set(list(b.sizes, 12, 20)));
  const materials = Array.from(new Set(list(b.materials, 6, 40)));
  const colors: { name: string; hex: string }[] = [];
  if (Array.isArray(b.colors)) for (const c of b.colors.slice(0, 8)) {
    const name = str((c as any)?.name, 40), hex = str((c as any)?.hex, 7);
    if (!name || !/^#[0-9a-f]{6}$/i.test(hex)) return { ok: false, error: "Each colour needs a name and a 6-digit hex code (e.g. #b4694f)." };
    colors.push({ name, hex });
  }
  const attrs: Record<string, string> = {};
  if (b.attrs && typeof b.attrs === "object" && !Array.isArray(b.attrs)) {
    for (const [k, v] of Object.entries(b.attrs as Record<string, unknown>)) {
      if (!attrKeys.has(k)) continue;
      const val = str(v, 200); if (val) attrs[k] = val;
    }
  }
  const colIds = list(b.collectionIds, 10, 40).filter((id) => collectionIds.has(id));
  const imageUrls = Array.isArray(b.imageUrls) ? b.imageUrls.slice(0, 8).map((u) => str(u, 240)) : [];
  for (const u of imageUrls) {
    if (!/^\/(uploads|images)\/products\/[A-Za-z0-9._-]+$/.test(u) || u.includes("..")) return { ok: false, error: "Images must be uploaded through the dashboard." };
  }
  const kind: Product["kind"] = typeof b.kind === "string" && KINDS.has(b.kind as Product["kind"]) ? b.kind as Product["kind"]
    : materials.length > 1 ? "configurable" : (sizes.length > 1 || colors.length > 1 || materials.length > 0) ? "variant" : "simple";
  return { ok: true, value: { title, brandId, categoryId, basePrice, compareAt, description: str(b.description, 500), seoTitle: str(b.seoTitle, 160), stock, kind, sizes, colors, materials, attrs, collectionIds: colIds, imageUrls } };
}

export function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

/** Builds a catalog Product + its variant SKUs from validated form input. */
export function buildAdminProduct(input: ValidInput, id: string, skuPrefix: string): Product {
  const cat = categories.find((c) => c.id === input.categoryId)!;
  const variants: Variant[] = [];
  const cols = input.colors.length ? input.colors : [undefined];
  const sizes = input.sizes.length ? input.sizes : [undefined];
  const mats = input.materials.length ? input.materials : [undefined];
  for (const c of cols) for (const s of sizes) for (const m of mats) {
    if (variants.length >= 60) break;
    variants.push({ sku: `ADM-${skuPrefix}-${variants.length}`, color: c?.name, size: s, material: m, stock: input.stock });
  }
  const seo = { title: input.seoTitle || `${input.title} | Maison Aurelle`, description: input.description || `${input.title} — ${cat.name}.` };
  const tone: [string, string] = [cat.theme.bg, cat.theme.accent];
  return {
    id, slug: `${slugify(input.title)}-${id}`, title: input.title, brandId: input.brandId, categoryId: input.categoryId,
    kind: input.kind, basePrice: input.basePrice, compareAt: input.compareAt, currency: "USD", tone,
    images: input.imageUrls.length, imageUrls: input.imageUrls.length ? input.imageUrls : undefined,
    colors: input.colors, variants, attrs: input.attrs, collectionIds: input.collectionIds, tags: [],
    createdAt: new Date().toISOString(), sales: 0, views: 0, seo,
  };
}
