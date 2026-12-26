import "server-only";
import { createClient } from "@supabase/supabase-js"; import { SUPABASE_URL } from "./env";
/** Service-role client: bypasses RLS. Server only. Never import from client code. */
export function adminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !key) return null;
  return createClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
