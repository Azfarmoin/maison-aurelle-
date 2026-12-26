"use client";
import { useAuth } from "@/lib/auth"; import { Roll } from "./Roll";
import Link from "next/link"; import { useRouter, usePathname } from "next/navigation"; import { useEffect, useMemo, useRef, useState } from "react";
import { categories, topLevel, childrenOf, search, popularSearches, fmt, products, getBrand, inCategory } from "@/lib/catalog";
import { useStore, useCurrency } from "@/lib/store"; import { CURRENCIES, type CurrencyCode } from "@/lib/catalog"; import { Art } from "./Art"; import { fly } from "@/lib/motion"; import "./Motion";

const useLock = (on: boolean) => useEffect(() => { document.body.style.overflow = on ? "hidden" : ""; if (on) window.__lenis?.stop(); else window.__lenis?.start(); return () => { document.body.style.overflow = ""; window.__lenis?.start(); }; }, [on]);
const useEsc = (fn: () => void, on = true) => useEffect(() => { if (!on) return; const k = (e: KeyboardEvent) => e.key === "Escape" && fn(); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [fn, on]);

function CurrencySelect() { const { currency, set } = useCurrency(); return <label className="hidden sm:block"><span className="sr-only">Currency</span><select value={currency} onChange={(e) => set(e.target.value as CurrencyCode)} className="cursor-pointer bg-transparent py-2 t-micro outline-none hover:text-ink" aria-label="Currency">{(Object.keys(CURRENCIES) as CurrencyCode[]).map((c) => <option key={c} value={c}>{c}</option>)}</select></label>; }
export function Header() {
  const { count, wishlist, setCartOpen } = useStore(); const [open, setOpen] = useState<string | null>(null); const [s, setS] = useState(false); const [m, setM] = useState(false); const prevCount = useRef(count);
  useEffect(() => { if (count > prevCount.current) { const b = document.getElementById("bag-btn"); if (b) { b.classList.remove("bag-bump"); void b.offsetWidth; b.classList.add("bag-bump"); } } prevCount.current = count; }, [count]);
  const path = usePathname(); useEffect(() => { setOpen(null); setM(false); }, [path]);
  const active = categories.find((c) => c.id === open);
  return (
    <header className="site-hdr sticky top-0 z-40 border-b rule bg-chalk/[.97]" onMouseLeave={() => setOpen(null)}>
      <div className="wrap grid h-[68px] grid-cols-[1fr_auto_1fr] items-center">
        <nav className="hidden gap-7 md:flex" aria-label="Departments">
          {topLevel().map((c) => <Link key={c.id} href={`/c/${c.slug}`} onMouseEnter={() => setOpen(c.id)} onFocus={() => setOpen(c.id)} aria-current={path.startsWith(`/c/${c.slug}`) ? "page" : undefined} className={`t-micro ulink py-2 ${open === c.id ? "text-signal" : ""}`}>{c.name.split(" ")[0]}</Link>)}
        </nav>
        <button className="t-micro justify-self-start md:hidden" onClick={() => setM(true)} aria-label="Open menu" aria-expanded={m}>Menu</button>
        <Link href="/" className="vf text-[1.25rem] tracking-[.28em] sm:text-[1.65rem] sm:tracking-[.34em] [font-variation-settings:'opsz'_144,'wght'_300]" aria-label="Maison Aurelle — home">AURELLE</Link>
        <div className="flex items-center justify-end gap-4 whitespace-nowrap t-micro sm:gap-5">
          <button onClick={() => setS(true)} className="ulink py-2">Search</button>
          <Link href="/wishlist" className="ulink hidden py-2 sm:block">Saved{wishlist.length ? ` ${wishlist.length}` : ""}</Link>
          <CurrencySelect /><AccountLink /><button id="bag-btn" onClick={() => setCartOpen(true)} className="ulink py-2" aria-label={`Bag, ${count} items`}>Bag <Roll value={count} /></button>
        </div>
      </div>
      {active && childrenOf(active.id).length > 0 && (
        <div key={active.id} className="a-curtain absolute inset-x-0 top-full hidden border-b rule bg-chalk md:block" style={{ boxShadow: "0 30px 40px -30px rgba(13,20,17,.25)" }}>
          <div className="wrap grid grid-cols-[1.2fr_3fr] gap-12 py-10">
            <div><p className="t-micro mb-3 text-fog">{inCategory(active.id).length} pieces</p><Link href={`/c/${active.slug}`} className="vf t-xl block !text-5xl">{active.name}</Link><p className="mt-3 max-w-[22ch] text-sm text-fog">{active.intro}</p></div>
            <div className="grid grid-cols-3 gap-8">{childrenOf(active.id).map((c, i) => (
              <div key={c.id} className="a-rise" style={{ "--d": `${i * 60}ms` } as React.CSSProperties}><Link href={`/c/${c.slug}`} className="t-md ulink">{c.name}</Link><span className="t-micro ml-2 text-fog">{inCategory(c.id).length}</span>
                <ul className="mt-3 space-y-2 text-sm text-fog">{childrenOf(c.id).map((g) => <li key={g.id}><Link href={`/c/${g.slug}`} className="hover:text-ink">{g.name}</Link></li>)}</ul></div>))}</div>
          </div>
        </div>)}
      {s && <SearchOverlay close={() => setS(false)} />}
      {m && <MobileMenu close={() => setM(false)} openSearch={() => { setM(false); setS(true); }} />}
    </header>
  );
}

function MobileMenu({ close, openSearch }: { close: () => void; openSearch: () => void }) {
  useLock(true); useEsc(close); const [x, setX] = useState<string | null>(null);
  return (
    <div data-lenis-prevent className="a-curtain fixed inset-0 z-50 flex flex-col overflow-y-auto bg-chalk" role="dialog" aria-modal="true" aria-label="Menu">
      <div className="wrap flex h-[68px] shrink-0 items-center justify-between"><span className="t-micro text-fog">Departments</span><button className="t-micro" onClick={close}>Close</button></div>
      <ul className="wrap flex-1 pb-10">
        {topLevel().map((c, i) => (<li key={c.id} className="a-rise border-t rule" style={{ "--d": `${i * 50}ms` } as React.CSSProperties}>
          <div className="flex items-baseline justify-between"><Link href={`/c/${c.slug}`} className="t-xl block py-4 !text-[2.6rem]">{c.name}</Link>{childrenOf(c.id).length > 0 && <button className="t-micro p-3" aria-expanded={x === c.id} onClick={() => setX(x === c.id ? null : c.id)}>{x === c.id ? "−" : "+"}</button>}</div>
          {x === c.id && <ul className="a-fade space-y-3 pb-5 pl-1">{childrenOf(c.id).flatMap((s) => [s, ...childrenOf(s.id)]).map((s) => <li key={s.id}><Link href={`/c/${s.slug}`} className={`t-md ${s.parentId !== c.id ? "pl-4 text-fog" : ""}`}>{s.name}</Link></li>)}</ul>}</li>))}
        <li className="border-t rule pt-5"><button onClick={openSearch} className="t-micro block py-3">Search</button><Link href="/wishlist" className="t-micro block py-3">Saved</Link><Link href="/account" className="t-micro block py-3">Account & orders</Link><Link href="/about" className="t-micro block py-3">About</Link></li>
      </ul>
    </div>);
}

function SearchOverlay({ close }: { close: () => void }) {
  useLock(true); useEsc(close);
  const [q, setQ] = useState(""); const router = useRouter(); const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => { try { setRecent(JSON.parse(localStorage.getItem("searches") || "[]")); } catch {} }, []);
  const res = useMemo(() => search(q), [q]); const pop = useMemo(popularSearches, []);
  const go = (term: string) => { try { localStorage.setItem("searches", JSON.stringify([term, ...recent.filter((r) => r !== term)].slice(0, 5))); } catch {} close(); router.push(`/search?q=${encodeURIComponent(term)}`); };
  const sug = q.trim() ? [...new Set(res.products.map((p) => p.title.replace(/ II$/, "")))].slice(0, 4) : [];
  return (
    <div data-lenis-prevent className="a-iris fixed inset-0 z-50 overflow-y-auto bg-chalk" role="dialog" aria-modal="true" aria-label="Search">
      <div className="wrap max-w-[1100px] py-8 md:py-14">
        <div className="flex items-end gap-4 border-b border-ink pb-3">
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && q.trim() && go(q.trim())} placeholder="Search" className="t-xl w-full bg-transparent outline-none placeholder:text-ink/20" aria-label="Search the store" autoComplete="off" />
          <button onClick={close} className="t-micro pb-2">Esc</button>
        </div>
        {!q ? (
          <div className="a-rise mt-10 grid gap-10 md:grid-cols-2">
            {recent.length > 0 && <div><p className="t-micro mb-3 text-fog">Recent</p>{recent.map((r) => <button key={r} onClick={() => go(r)} className="t-lg block py-1 ulink">{r}</button>)}</div>}
            <div><p className="t-micro mb-3 text-fog">Popular — by units sold</p>{pop.map((r) => <button key={r} onClick={() => go(r)} className="t-lg block py-1 ulink">{r}</button>)}</div>
          </div>
        ) : res.products.length === 0 ? (
          <div className="a-rise mt-10"><p className="t-lg">Nothing for “{q}”.</p><p className="mt-2 text-fog">Try fewer words, or start from a department.</p>
            <div className="mt-5 flex flex-wrap gap-3">{topLevel().map((c) => <Link key={c.id} onClick={close} href={`/c/${c.slug}`} className="btn">{c.name}</Link>)}</div>
            <p className="t-micro mb-3 mt-10 text-fog">Popular right now</p>{pop.slice(0, 4).map((r) => <button key={r} onClick={() => go(r)} className="t-lg block py-1 ulink">{r}</button>)}</div>
        ) : (
          <div className="mt-8 grid gap-10 md:grid-cols-[220px_1fr]">
            <div className="space-y-7 text-sm">
              {res.corrected && <p className="t-micro text-signal">Close matches for “{q}”</p>}
              {sug.length > 0 && <div><p className="t-micro mb-2 text-fog">Suggestions</p>{sug.map((s) => <button key={s} onClick={() => go(s)} className="block py-1 text-left t-md ulink">{s}</button>)}</div>}
              {res.categories.length > 0 && <div><p className="t-micro mb-2 text-fog">Departments</p>{res.categories.map((c) => <Link key={c.id} onClick={close} className="block py-1 t-md ulink w-fit" href={`/c/${c.slug}`}>{c.name}</Link>)}</div>}
              {res.brands.length > 0 && <div><p className="t-micro mb-2 text-fog">Brands</p>{res.brands.map((b) => <button key={b.id} onClick={() => go(b.name)} className="block py-1 t-md ulink">{b.name}</button>)}</div>}
            </div>
            <div><ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">{res.products.slice(0, 8).map((p, i) => <li key={p.id} className="a-rise" style={{ "--d": `${i * 40}ms` } as React.CSSProperties}><Link onClick={close} href={`/product/${p.slug}`}><Art p={p} ratio="3 / 4" /><p className="t-md mt-2 !text-base leading-tight">{p.title}</p><p className="t-micro text-fog">{fmt(p.basePrice)}</p></Link></li>)}</ul>
              <button onClick={() => go(q)} className="btn mt-8">All {res.products.length} results</button></div>
          </div>)}
      </div>
    </div>
  );
}

export function CartDrawer() {
  const { cart, cartOpen, setCartOpen, setQty, subtotal } = useStore(); useLock(cartOpen); useEsc(() => setCartOpen(false), cartOpen);
  if (!cartOpen) return null;
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Shopping bag">
      <div className="a-fade absolute inset-0 bg-ink/45" onClick={() => setCartOpen(false)} />
      <aside className="a-drawer absolute right-0 top-0 flex h-full w-full max-w-[460px] flex-col bg-chalk p-6 max-md:a-sheet">
        <div className="flex items-baseline justify-between"><h2 className="t-lg">Bag <span className="t-micro text-fog">{cart.reduce((s, l) => s + l.qty, 0)}</span></h2><button onClick={() => setCartOpen(false)} className="t-micro">Close</button></div>
        <ul data-lenis-prevent className="mt-6 flex-1 space-y-6 overflow-y-auto">
          {cart.length === 0 && <li className="pt-10"><p className="t-lg">Your bag is empty.</p><Link href="/" onClick={() => setCartOpen(false)} className="btn mt-6">Continue browsing</Link></li>}
          {cart.map((l) => { const p = products.find((x) => x.id === l.productId)!; const v = p.variants.find((x) => x.sku === l.sku)!;
            return (<li key={l.sku} className="a-rise grid grid-cols-[84px_1fr_auto] gap-4"><Link href={`/product/${p.slug}`} onClick={() => setCartOpen(false)}><Art p={p} ratio="3 / 4" colour={v.color} /></Link>
              <div className="text-sm"><p className="t-micro text-fog">{getBrand(p.brandId).name}</p><p className="t-md">{p.title}</p><p className="mt-1 text-fog">{[v.color, v.size, v.material].filter(Boolean).join(" · ")}</p>
                <div className="mt-3 inline-flex items-center border rule"><button aria-label="Decrease quantity" className="h-9 w-9" onClick={() => setQty(l.sku, l.qty - 1)}>−</button><span className="w-8 text-center tabular-nums" aria-live="polite">{l.qty}</span><button aria-label="Increase quantity" disabled={l.qty >= v.stock} onClick={() => setQty(l.sku, l.qty + 1)} className="h-9 w-9 disabled:opacity-30">+</button></div>
                {l.qty >= v.stock && <p className="t-micro mt-1 text-signal">Maximum available</p>}</div>
              <p className="text-sm tabular-nums">{fmt((v.price ?? p.basePrice) * l.qty)}</p></li>); })}
        </ul>
        <div className="border-t border-ink pt-4"><p className="flex items-baseline justify-between"><span className="t-micro">Subtotal</span><span className="t-lg tabular-nums">{fmt(subtotal)}</span></p><p className="mt-1 text-xs text-fog">Shipping and taxes are shown at checkout.</p>
          <div className="mt-4 grid grid-cols-2 gap-2"><Link href="/cart" onClick={() => setCartOpen(false)} className="btn">View bag</Link><Link href={cart.length ? "/checkout" : "#"} onClick={() => setCartOpen(false)} aria-disabled={!cart.length} className={`btn btn-solid ${cart.length ? "" : "pointer-events-none opacity-40"}`}>Checkout</Link></div></div>
      </aside>
    </div>
  );
}

export function QuickView() {
  const { quick, setQuick, add } = useStore(); const [sel, setSel] = useState<Record<string, string>>({}); const [err, setErr] = useState<string | null>(null);
  const p = products.find((x) => x.id === quick); useEffect(() => { setSel({}); setErr(null); }, [quick]); useLock(!!p); useEsc(() => setQuick(null), !!p);
  const ref = useRef<HTMLDivElement>(null); useEffect(() => { if (p) ref.current?.focus(); }, [p]);
  if (!p) return null;
  const opts = (["color", "size", "material"] as const).map((k) => [k, [...new Set(p.variants.map((v) => v[k]).filter(Boolean))] as string[]] as const).filter(([, a]) => a.length);
  const match = p.variants.find((v) => opts.every(([k]) => v[k] === sel[k]));
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-0 md:p-6" role="dialog" aria-modal="true" aria-label={`Quick view: ${p.title}`}>
      <div className="a-fade absolute inset-0 bg-ink/50" onClick={() => setQuick(null)} />
      <div ref={ref} data-lenis-prevent tabIndex={-1} className="a-clipup relative grid max-h-full w-full max-w-4xl gap-0 overflow-y-auto bg-chalk outline-none max-md:self-end md:grid-cols-2">
        <Art p={p} ratio="4 / 5" colour={sel.color} className="max-md:hidden" />
        <div className="p-6 md:p-10"><div className="flex justify-between"><p className="t-micro text-fog">{getBrand(p.brandId).name}</p><button onClick={() => setQuick(null)} className="t-micro">Close</button></div>
          <h2 className="t-lg mt-2">{p.title}</h2><p className="mt-1 tabular-nums">{fmt(match?.price ?? p.basePrice)}</p>
          {opts.map(([k, vals]) => <fieldset key={k} className="mt-6"><legend className="t-micro mb-2 text-fog">{k}{sel[k] ? ` — ${sel[k]}` : ""}</legend><div className="flex flex-wrap gap-2">{vals.map((v) => { const dead = !p.variants.some((x) => x[k] === v && x.stock > 0); return <button key={v} disabled={dead} aria-pressed={sel[k] === v} onClick={() => { setSel({ ...sel, [k]: v }); setErr(null); }} className={`border px-4 py-2.5 text-xs transition ${sel[k] === v ? "border-ink bg-ink text-paper" : "border-ink/25 hover:border-ink"} ${dead ? "line-through opacity-35" : ""}`}>{v}</button>; })}</div></fieldset>)}
          <button className="btn btn-solid mt-8 w-full" onClick={(ev) => { const btn = ev.currentTarget; const miss = opts.filter(([k]) => !sel[k]).map(([k]) => k); if (miss.length) return setErr(`Choose ${miss.map((m) => (m === "color" ? "colour" : m)).join(" and ")}`); if (!match) return setErr("That combination is unavailable"); const e = add(p.id, match.sku); setErr(e); if (!e) { fly(btn, match.color ? p.colors.find((c) => c.name === match.color)?.hex : undefined); setQuick(null); } }}>Add to bag</button>
          <p role="alert" className="t-micro mt-3 min-h-4 text-signal">{err}</p>
          <Link href={`/product/${p.slug}`} onClick={() => setQuick(null)} className="t-micro ulink mt-4 inline-block">Full details →</Link></div>
      </div>
    </div>);
}

export function Footer() {
  return (
    <footer className="mt-40 bg-ink text-paper">
      <div data-draw className="draw-top draw-light wrap" aria-hidden />
      <div className="wrap grid gap-14 py-20 md:grid-cols-[2fr_1fr_1fr_1fr]">
        <div><p data-draw className="wm-reveal t-xl !text-[clamp(2.4rem,5vw,4.4rem)]">Aurelle<em className="ital text-signal">.</em></p><p className="mt-4 max-w-sm text-sm text-paper/70">A fictional multi-category house, built as a design and engineering prototype. No products here are real and no payments are taken.</p></div>
        {[["Departments", topLevel().map((c) => [c.name, `/c/${c.slug}`])], ["Service", [["Delivery & returns", "/help"], ["FAQ", "/help"], ["Track an order", "/account"], ["Shipping & returns", "/legal/shipping-returns"], ["Privacy", "/legal/privacy"], ["Terms", "/legal/terms"]]], ["House", [["About", "/about"], ["Saved", "/wishlist"], ["Account", "/account"]]]].map(([h, l]) => (
          <div key={h as string}><p className="t-micro mb-4 text-paper/70">{h as string}</p><ul className="space-y-2.5 text-sm">{(l as string[][]).map(([n, href]) => <li key={n}><Link href={href} className="ulink">{n}</Link></li>)}</ul></div>))}
      </div>
      <div data-draw className="draw-top draw-light wrap flex justify-between py-5 t-micro text-paper/70"><span>© Maison Aurelle (fictional)</span><span>{products.length} pieces · {categories.length} departments</span></div>
    </footer>);
}

function AccountLink() { const { user, name, configured } = useAuth(); if (!configured) return null; return user ? <Link href="/account" className="ulink hidden py-2 md:inline">{name.split(" ")[0]}</Link> : <Link href="/login" className="ulink hidden py-2 md:inline">Sign in</Link>; }
