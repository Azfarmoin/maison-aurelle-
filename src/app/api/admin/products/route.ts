import { NextResponse } from "next/server";
import { isAdminUser } from "@/lib/admin";
import { adminClient } from "@/lib/supabase/admin";
import { validateAdminProduct, buildAdminProduct } from "@/lib/adminProductInput";
import { readAdminProducts, writeAdminProducts, newProductId, uniqueSkuPrefix, syncInventory, removeInventory } from "@/lib/adminProductsStore";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const json = (o: unknown, s = 200) => NextResponse.json(o, { status: s, headers: { "Cache-Control": "no-store" } });

export async function GET() {
  const auth = await isAdminUser(); if ("error" in auth) return auth.error;
  return json({ items: readAdminProducts() });
}

export async function POST(req: Request) {
  const auth = await isAdminUser(); if ("error" in auth) return auth.error;
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") return json({ error: "Invalid request." }, 400);
  const v = validateAdminProduct(b); if (!v.ok) return json({ error: v.error }, 400);
  const id = newProductId(), prefix = uniqueSkuPrefix();
  const product = buildAdminProduct(v.value, id, prefix);
  const list = readAdminProducts(); list.unshift(product);
  try { writeAdminProducts(list); } catch { return json({ error: "Could not save the product." }, 500); }
  const inventorySynced = await syncInventory(product);
  return json({ product, inventorySynced, warning: inventorySynced ? undefined : "Product saved, but live stock was not synced (SUPABASE_SERVICE_ROLE_KEY missing). Run npm run seed:sql and import it into Supabase." }, 201);
}

export async function PATCH(req: Request) {
  const auth = await isAdminUser(); if ("error" in auth) return auth.error;
  const b = await req.json().catch(() => null);
  const id = typeof b?.id === "string" ? b.id : "";
  const list = readAdminProducts(); const idx = list.findIndex((p) => p.id === id);
  if (idx < 0) return json({ error: "Product not found." }, 404);
  const v = validateAdminProduct(b); if (!v.ok) return json({ error: v.error }, 400);
  const old = list[idx];
  const m = /^ADM-([A-Z0-9]+)-0$/.exec(old.variants[0]?.sku ?? "");
  const prefix = m ? m[1] : uniqueSkuPrefix();
  const product = buildAdminProduct(v.value, old.id, prefix);
  product.slug = old.slug; product.createdAt = old.createdAt; product.sales = old.sales; product.views = old.views;
  list[idx] = product;
  try { writeAdminProducts(list); } catch { return json({ error: "Could not save the product." }, 500); }
  const oldSkus = new Set(old.variants.map((x) => x.sku)), newSkus = new Set(product.variants.map((x) => x.sku));
  const db = adminClient();
  if (db) await db.from("inventory").delete().in("sku", [...oldSkus].filter((s) => !newSkus.has(s)));
  const inventorySynced = await syncInventory(product);
  return json({ product, inventorySynced });
}

export async function DELETE(req: Request) {
  const auth = await isAdminUser(); if ("error" in auth) return auth.error;
  const id = new URL(req.url).searchParams.get("id") || "";
  const list = readAdminProducts(); const found = list.find((p) => p.id === id);
  if (!found) return json({ error: "Product not found." }, 404);
  try { writeAdminProducts(list.filter((p) => p.id !== id)); } catch { return json({ error: "Could not delete the product." }, 500); }
  await removeInventory(found);
  return json({ ok: true });
}
