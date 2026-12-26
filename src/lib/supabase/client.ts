"use client";
import { createBrowserClient } from "@supabase/ssr"; import { SUPABASE_URL, SUPABASE_ANON } from "./env";
let c: ReturnType<typeof createBrowserClient> | null = null;
export const browserClient = () => (SUPABASE_URL && SUPABASE_ANON ? (c ??= createBrowserClient(SUPABASE_URL, SUPABASE_ANON)) : null);
