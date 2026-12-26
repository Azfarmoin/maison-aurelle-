"use client";
import { createContext, useContext, useEffect, useRef, useState, ReactNode } from "react";
import type { User, Session } from "@supabase/supabase-js";
import { browserClient } from "@/lib/supabase/client"; import { useStore, type CartLine } from "@/lib/store";
interface Auth { user: User | null; name: string; loading: boolean; configured: boolean; signOut: () => Promise<void> }
const Ctx = createContext<Auth>({ user: null, name: "", loading: true, configured: false, signOut: async () => {} });
export const useAuth = () => useContext(Ctx);

const merge = (a: CartLine[], b: CartLine[]) => { const m = new Map<string, CartLine>(); for (const l of [...a, ...b]) { const e = m.get(l.sku); m.set(l.sku, e ? { ...e, qty: Math.max(e.qty, l.qty) } : l); } return Array.from(m.values()); };

export function AuthProvider({ children }: { children: ReactNode }) {
  const sb = browserClient(); const { cart, wishlist, ready, replace } = useStore();
  const [user, setUser] = useState<User | null>(null); const [loading, setLoading] = useState(!!sb);
  const synced = useRef<string | null>(null); const [mergedFor, setMergedFor] = useState<string | null>(null); const latest = useRef({ cart, wishlist }); latest.current = { cart, wishlist };
  useEffect(() => { if (!sb) return; sb.auth.getUser().then(({ data }: { data: { user: User | null } }) => { setUser(data.user); setLoading(false); }).catch(() => setLoading(false));
    const { data: sub } = sb.auth.onAuthStateChange((_e: string, s: Session | null) => setUser(s?.user ?? null)); return () => sub.subscription.unsubscribe(); }, [sb]);
  // On sign-in: merge server + local cart/wishlist once, then keep the server copy updated.
  useEffect(() => { if (!ready || !user || synced.current === user.id) return; const uid = user.id; synced.current = uid;
    (async () => { try { const r = await fetch("/api/me/state"); if (!r.ok) throw 0; const s = await r.json(); if (synced.current !== uid) return;
      const c = merge(s.cart ?? [], latest.current.cart), w = Array.from(new Set([...(s.wishlist ?? []), ...latest.current.wishlist])); replace(c, w); setMergedFor(uid); } catch { synced.current = null; } })(); }, [ready, user, replace]);
  useEffect(() => { if (!user || mergedFor !== user.id) return; const t = setTimeout(() => { fetch("/api/me/state", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ cart, wishlist }) }).catch(() => {}); }, 800); return () => clearTimeout(t); }, [cart, wishlist, user, mergedFor]);
  const signOut = async () => { await sb?.auth.signOut(); synced.current = null; setMergedFor(null); setUser(null); replace([], []); }; // clear local copies: shared-computer safety
  return <Ctx.Provider value={{ user, name: (user?.user_metadata?.name as string) || user?.email?.split("@")[0] || "", loading, configured: !!sb, signOut }}>{children}</Ctx.Provider>;
}
