import { NextResponse } from "next/server"; import { requireAdmin } from "@/lib/admin";
export const dynamic = "force-dynamic";
export async function GET() { const a = await requireAdmin(); if (a.error) return a.error;
  const { data, error } = await a.db.from("orders").select("*, order_lines(*)").order("created_at", { ascending: false }).limit(200);
  return error ? NextResponse.json({ error: "Failed" }, { status: 500 }) : NextResponse.json({ orders: data }); }
