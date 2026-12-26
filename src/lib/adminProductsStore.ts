import "server-only";
import { readFileSync, writeFileSync, renameSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { randomBytes } from "node:crypto";
import type { Product } from "@/lib/types";
import { adminClient } from "@/lib/supabase/admin";
import { products } from "@/data/catalog";

const FILE = resolve("src/data/adminProducts.json");
const existingSkus = new Set(products.flatMap((p) => p.variants.map((v) => v.sku)));

export function readAdminProducts(): Product[] {
  try { const j = JSON.parse(readFileSync(FILE, "utf8")); return Array.isArray(j) ? j : []; }
  catch { return []; }
}
export function writeAdminProducts(list: Product[]) {
  const tmp = FILE + ".tmp";
  writeFileSync(tmp, JSON.stringify(list, null, 2) + "\n", "utf8");
  renameSync(tmp, FILE);
}
export function newProductId() {
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let id: string;
  do { const b = randomBytes(6); id = "p-admin-" + Array.from(b, (x) => A[x % A.length]).join("").toLowerCase(); }
  while (products.some((p) => p.id === id) || readAdminProducts().some((p) => p.id === id));
  return id;
}
export function uniqueSkuPrefix() {
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s: string;
  do { s = Array.from(randomBytes(6), (x) => A[x % A.length]).join(""); }
  while (Array.from({ length: 60 }, (_, i) => `ADM-${s}-${i}`).some((sku) => existingSkus.has(sku)));
  return s;
}
/** Syncs a product's SKUs into Supabase inventory so checkout + place_order can see live stock. */
export async function syncInventory(p: Product): Promise<boolean> {
  const db = adminClient(); if (!db || !p.variants.length) return false;
  const { error } = await db.from("inventory").upsert(
    p.variants.map((v) => ({ sku: v.sku, product_id: p.id, stock: v.stock, updated_at: new Date().toISOString() })),
    { onConflict: "sku" }
  );
  return !error;
}
export async function removeInventory(p: Product): Promise<void> {
  const db = adminClient(); if (!db || !p.variants.length) return;
  await db.from("inventory").delete().in("sku", p.variants.map((v) => v.sku));
}
export function imagePathExists(url: string) {
  if (!/^\/uploads\/products\/[A-Za-z0-9._-]+$/.test(url)) return false;
  return existsSync(resolve("public" + url));
}
