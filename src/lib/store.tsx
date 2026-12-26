"use client";
import { toast } from "@/lib/toast"; import { createContext, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import { products } from "@/data/catalog"; import { setCurrency, CURRENCIES, type CurrencyCode } from "@/lib/catalog";
export interface CartLine { sku: string; productId: string; qty: number }
interface Store {
  cart: CartLine[]; wishlist: string[]; recent: string[]; compare: string[]; toggleCompare: (id: string) => string | null; clearCompare: () => void; cartOpen: boolean; quick: string | null;
  add: (productId: string, sku: string, qty?: number) => string | null; setQty: (sku: string, qty: number) => void;
  toggleWish: (id: string) => void; view: (id: string) => void; setCartOpen: (b: boolean) => void; setQuick: (id: string | null) => void;
  subtotal: number; count: number; ready: boolean; clearCart: () => void; replace: (cart: CartLine[], wishlist: string[]) => void;
}
const Ctx = createContext<Store>(null as never);
export const useStore = () => useContext(Ctx);
const load = <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) || "") as T; } catch { return d; } };

export function StoreProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartLine[]>([]); const [wishlist, setWish] = useState<string[]>([]); const [recent, setRecent] = useState<string[]>([]); const [compare, setCompare] = useState<string[]>([]);
  const [cartOpen, setCartOpen] = useState(false); const [quick, setQuick] = useState<string | null>(null); const [ready, setReady] = useState(false);
  useEffect(() => { setCart(load("cart", [])); setWish(load("wish", [])); setRecent(load("recent", [])); setCompare(load("compare", [])); setReady(true); }, []);
  useEffect(() => { if (!ready) return; try { localStorage.setItem("cart", JSON.stringify(cart)); localStorage.setItem("wish", JSON.stringify(wishlist)); localStorage.setItem("recent", JSON.stringify(recent)); localStorage.setItem("compare", JSON.stringify(compare)); } catch {} }, [cart, wishlist, recent, compare, ready]);
  const find = (sku: string) => { for (const p of products) { const v = p.variants.find((x) => x.sku === sku); if (v) return { p, v }; } };
  const value = useMemo<Store>(() => ({
    cart, wishlist, recent, compare, clearCompare: () => setCompare([]),
    toggleCompare(id) { if (compare.includes(id)) { setCompare(compare.filter((x) => x !== id)); toast("Removed from compare"); return null; } if (compare.length >= 3) return "You can compare up to 3 pieces"; setCompare([...compare, id]); toast("Added to compare"); return null; },
    cartOpen, quick, setCartOpen, setQuick, ready,
    clearCart: () => setCart([]), replace: (c, w) => { setCart(c); setWish(w); },
    add(productId, sku, qty = 1) {
      const f = find(sku); if (!f) return "Unavailable";
      const have = cart.find((l) => l.sku === sku)?.qty ?? 0;
      if (have + qty > f.v.stock) return f.v.stock ? `Only ${f.v.stock} left` : "Out of stock";
      setCart((c) => c.some((l) => l.sku === sku) ? c.map((l) => l.sku === sku ? { ...l, qty: l.qty + qty } : l) : [...c, { sku, productId, qty }]);
      setCartOpen(true); return null;
    },
    setQty(sku, qty) { const f = find(sku); const q = Math.min(qty, f?.v.stock ?? qty); setCart((c) => q <= 0 ? c.filter((l) => l.sku !== sku) : c.map((l) => l.sku === sku ? { ...l, qty: q } : l)); },
    toggleWish: (id) => { toast(wishlist.includes(id) ? "Removed from saved" : "Saved to your wishlist"); setWish((w) => w.includes(id) ? w.filter((x) => x !== id) : [...w, id]); },
    view: (id) => setRecent((r) => [id, ...r.filter((x) => x !== id)].slice(0, 12)),
    subtotal: cart.reduce((s, l) => { const f = find(l.sku); return s + (f ? (f.v.price ?? f.p.basePrice) * l.qty : 0); }, 0),
    count: cart.reduce((s, l) => s + l.qty, 0),
  }), [cart, wishlist, recent, compare, cartOpen, quick, ready]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Display currency. fmt() reads a module-level value set during render; the keyed boundary re-renders every price when it changes. */
const CurCtx = createContext<{ currency: CurrencyCode; set: (c: CurrencyCode) => void }>({ currency: "USD", set: () => {} });
export const useCurrency = () => useContext(CurCtx);
export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setC] = useState<CurrencyCode>("USD"); setCurrency(currency);
  useEffect(() => { try { const c = localStorage.getItem("currency"); if (c && c in CURRENCIES) setC(c as CurrencyCode); } catch {} }, []);
  const set = (c: CurrencyCode) => { setCurrency(c); setC(c); try { localStorage.setItem("currency", c); } catch {} };
  return <CurCtx.Provider value={{ currency, set }}>{children}</CurCtx.Provider>;
}
import { Fragment } from "react";
export function CurrencyBoundary({ children }: { children: ReactNode }) { const { currency } = useCurrency(); return <Fragment key={currency}>{children}</Fragment>; }
