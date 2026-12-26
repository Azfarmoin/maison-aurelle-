import { NextResponse } from "next/server";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { randomBytes } from "node:crypto";
import { isAdminUser } from "@/lib/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const json = (o: unknown, s = 200) => NextResponse.json(o, { status: s, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  const auth = await isAdminUser(); if ("error" in auth) return auth.error;
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return json({ error: "Choose an image file." }, 400);
  if (file.size > 4 * 1024 * 1024) return json({ error: "Image must be 4 MB or smaller." }, 400);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const ext = bytes[0] === 0xff && bytes[1] === 0xd8 ? "jpg"
    : bytes[0] === 0x89 && bytes[1] === 0x50 ? "png"
    : String(bytes.subarray(0, 4)) === "RIFF" && String(bytes.subarray(8, 12)) === "WEBP" ? "webp" : "";
  if (!ext) return json({ error: "Only JPEG, PNG and WebP images are accepted." }, 400);
  const name = randomBytes(10).toString("hex") + "." + ext;
  const dir = resolve("public/uploads/products");
  mkdirSync(dir, { recursive: true });
  writeFileSync(resolve(dir, name), bytes);
  return json({ url: `/uploads/products/${name}` }, 201);
}
