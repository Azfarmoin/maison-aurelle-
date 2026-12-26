export type AttrType = "text" | "enum" | "number" | "boolean";
export interface AttributeDef { key: string; label: string; type: AttrType; filterable: boolean; group: "spec" | "care" | "fit" | "dimensions" | "ingredients" | "tech" }
export interface Category {
  id: string; slug: string; name: string; parentId?: string; intro: string;
  theme: { bg: string; fg: string; accent: string; ratio: string; layout: "portrait" | "square" | "landscape" };
  pdp: "fashion" | "electronics" | "furniture" | "beauty" | "accessories" | "home";
  attributes: string[]; // keys of AttributeDef
}
export interface Brand { id: string; name: string; story: string }
export interface Variant { sku: string; color?: string; size?: string; material?: string; price?: number; stock: number }
export interface Product {
  id: string; slug: string; title: string; brandId: string; categoryId: string;
  kind: "simple" | "variant" | "configurable" | "bundle" | "set" | "digital";
  basePrice: number; compareAt?: number; currency: "USD";
  tone: [string, string]; // placeholder art gradient until real images are attached
  images: number; imageUrls?: string[]; colors: { name: string; hex: string }[];
  variants: Variant[]; attrs: Record<string, string | number | boolean>;
  collectionIds: string[]; tags: string[]; createdAt: string; sales: number; views: number;
  rating?: { avg: number; count: number }; bundleOf?: string[]; related?: string[];
  seo: { title: string; description: string };
}
export interface Collection { id: string; slug: string; name: string; kind: "seasonal" | "featured" | "limited"; blurb: string }
export type Facets = Record<string, Record<string, number>>;
