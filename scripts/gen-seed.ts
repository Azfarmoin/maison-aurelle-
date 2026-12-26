// Generates supabase/seed.sql (inventory rows) from the catalog. Re-run after changing products:  npm run seed:sql
import { writeFileSync, mkdirSync } from "node:fs"; import { products } from "../src/data/catalog";
const rows = products.flatMap((p) => p.variants.map((v) => `('${v.sku.replace(/'/g, "''")}','${p.id}',${v.stock})`));
mkdirSync("supabase", { recursive: true });
writeFileSync("supabase/seed.sql", `-- Inventory seed generated from src/data/catalog.ts (${rows.length} SKUs). Existing rows are left untouched.\ninsert into public.inventory (sku, product_id, stock) values\n${rows.join(",\n")}\non conflict (sku) do nothing;\n`);
console.log(`wrote supabase/seed.sql with ${rows.length} SKUs`);
