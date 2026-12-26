import type { MetadataRoute } from "next"; import { products, categories } from "@/data/catalog";
const base = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
export default function sitemap(): MetadataRoute.Sitemap {
  return [...["", "/about", "/help", "/legal/privacy", "/legal/terms", "/legal/shipping-returns"].map((p) => ({ url: base + p })), ...categories.map((c) => ({ url: `${base}/c/${c.slug}` })), ...products.map((p) => ({ url: `${base}/product/${p.slug}`, lastModified: new Date(p.createdAt) }))];
}
