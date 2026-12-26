"use client";
import Link from "next/link"; import { useLayoutEffect, useMemo, useRef, useState } from "react"; import { gsap, Flip, setupGsap, reduced } from "@/lib/motion"; import { Words } from "./Motion";
import { Category, Product } from "@/lib/types"; import { applyFilters, buildFacets, sortProducts, Filters, Sort, attributes, fmt, inCategory } from "@/lib/catalog";
import { ProductCard } from "./ProductCard";

const sorts: [Sort, string][] = [["featured", "Featured"], ["new", "Newest"], ["popular", "Best selling"], ["price-asc", "Price, low to high"], ["price-desc", "Price, high to low"]];
const dark = (hex: string) => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 < 0.45; };

function Group({ title, data, sel, onToggle }: { title: string; data: Record<string, number>; sel: string[]; onToggle: (v: string) => void }) {
  const keys = Object.keys(data).sort(); if (keys.length < 2) return null;
  return (<details open={sel.length > 0 || title === "Colour" || title === "Brand"} className="group border-b rule py-4"><summary className="t-micro flex cursor-pointer list-none justify-between">{title}<span className="transition group-open:rotate-45">+</span></summary>
    <ul className="mt-3 space-y-2.5 text-sm">{keys.map((k) => <li key={k}><label className="flex cursor-pointer items-center gap-3"><input type="checkbox" checked={sel.includes(k)} onChange={() => onToggle(k)} className="h-4 w-4 appearance-none border border-ink/40 checked:border-ink checked:bg-ink checked:shadow-[inset_0_0_0_3px_#e9eae5]" />{k}<span className="t-micro ml-auto text-fog">{data[k]}</span></label></li>)}</ul></details>);
}

const lum = (h: string) => { const v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const ratio = (a: string, b: string) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const readable = (c: string | undefined, bg: string | undefined, fg: string | undefined) => (c && bg && /^#[0-9a-f]{6}$/i.test(c) && /^#[0-9a-f]{6}$/i.test(bg) && ratio(c, bg) >= 4.5 ? c : fg);
export function Listing({ title, intro, products, subs = [], crumbs, theme, attrKeys, eyebrow }: { title: string; intro?: string; products: Product[]; subs?: Category[]; crumbs: Category[]; theme?: Category["theme"]; attrKeys?: string[]; eyebrow?: string }) {
  const [f, setFRaw] = useState<Filters>({}); const [sort, setSortRaw] = useState<Sort>("featured");
  const grid = useRef<HTMLDivElement>(null); const snap = useRef<ReturnType<typeof Flip.getState> | null>(null); const first = useRef(true);
  const capture = () => { setupGsap(); if (grid.current && !reduced()) snap.current = Flip.getState(grid.current.children); };
  const setF = (v: Filters | ((s: Filters) => Filters)) => { capture(); setFRaw(v); }; const setSort = (v: Sort) => { capture(); setSortRaw(v); }; const [drawer, setDrawer] = useState(false); const [visible, setVisibleRaw] = useState(24); const setVisible = (n: number) => { capture(); setVisibleRaw(n); };
  const { facets, attrFacets, price } = useMemo(() => buildFacets(products), [products]);
  const list = useMemo(() => sortProducts(applyFilters(products, f), sort), [products, f, sort]);
  const toggle = (k: "brand" | "color" | "size" | "material", v: string) => setF((s) => ({ ...s, [k]: s[k]?.includes(v) ? s[k]!.filter((x) => x !== v) : [...(s[k] ?? []), v] }));
  const toggleAttr = (k: string, v: string) => setF((s) => { const cur = s.attrs?.[k] ?? []; return { ...s, attrs: { ...s.attrs, [k]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] } }; });
  useLayoutEffect(() => {
    const g = grid.current; if (!g || reduced()) return; setupGsap();
    if (first.current) { first.current = false; gsap.from(g.children, { opacity: 0, y: 40, duration: 1.1, ease: "expo.out", stagger: { each: .05, amount: .6 }, clearProps: "all" }); return; }
    if (snap.current) { Flip.from(snap.current, { duration: .9, ease: "expo.inOut", stagger: { each: .012, amount: .25 }, onEnter: (els) => gsap.fromTo(els, { opacity: 0, y: 30, scale: .96 }, { opacity: 1, y: 0, scale: 1, duration: .8, delay: .35, ease: "expo.out", clearProps: "all" }), onLeave: (els) => gsap.to(els, { opacity: 0, duration: .2 }) }); snap.current = null; }
  }, [list, visible]);
  const chips: [string, () => void][] = [
    ...(["brand", "color", "size", "material"] as const).flatMap((k) => (f[k] ?? []).map((v) => [v, () => toggle(k, v)] as [string, () => void])),
    ...Object.entries(f.attrs ?? {}).flatMap(([k, vs]) => vs.map((v) => [v, () => toggleAttr(k, v)] as [string, () => void])),
    ...(f.avail ? [["In stock", () => setF({ ...f, avail: false })] as [string, () => void]] : []),
    ...(f.min !== undefined ? [[`From ${fmt(f.min)}`, () => setF({ ...f, min: undefined })] as [string, () => void]] : []), ...(f.max !== undefined ? [[`Up to ${fmt(f.max)}`, () => setF({ ...f, max: undefined })] as [string, () => void]] : []),
  ];
  const ratio = theme?.ratio.replace("/", " / "); const bg = theme?.bg ?? "#d9dcd6"; const isDark = dark(bg); const fg = isDark ? "#f3f3ef" : "#0d1411";
  const prices = products.map((p) => p.basePrice);
  const cols = theme?.layout === "landscape" ? "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3" : "grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";
  const panel = (<div>
    <div className="border-b rule py-4"><p className="t-micro mb-3">Price</p><div className="flex items-center gap-3 text-sm"><input type="number" inputMode="numeric" aria-label="Minimum price" placeholder={String(price[0])} value={f.min ?? ""} onChange={(e) => setF({ ...f, min: e.target.value ? +e.target.value : undefined })} className="field !py-2" /><span>–</span><input type="number" inputMode="numeric" aria-label="Maximum price" placeholder={String(price[1])} value={f.max ?? ""} onChange={(e) => setF({ ...f, max: e.target.value ? +e.target.value : undefined })} className="field !py-2" /></div></div>
    <Group title="Brand" data={facets.brand} sel={f.brand ?? []} onToggle={(v) => toggle("brand", v)} />
    <Group title="Colour" data={facets.color} sel={f.color ?? []} onToggle={(v) => toggle("color", v)} />
    <Group title="Size" data={facets.size} sel={f.size ?? []} onToggle={(v) => toggle("size", v)} />
    <Group title="Material" data={facets.material} sel={f.material ?? []} onToggle={(v) => toggle("material", v)} />
    {attributes.filter((a) => a.filterable && attrFacets[a.key] && (!attrKeys || attrKeys.includes(a.key))).map((a) => <Group key={a.key} title={a.label} data={attrFacets[a.key]} sel={f.attrs?.[a.key] ?? []} onToggle={(v) => toggleAttr(a.key, v)} />)}
    <div className="space-y-4 py-4 text-sm"><label className="flex cursor-pointer items-center gap-3"><input type="checkbox" checked={!!f.avail} onChange={() => setF({ ...f, avail: !f.avail })} className="h-4 w-4 appearance-none border border-ink/40 checked:border-ink checked:bg-ink checked:shadow-[inset_0_0_0_3px_#e9eae5]" />In stock only</label></div>
  </div>);
  const tile = (<div key="tile" className="col-span-2 flex flex-col justify-between border-t border-ink p-0 pt-4 sm:col-span-1 md:min-h-[320px]"><p className="t-micro text-fog">In this selection</p>
    <div><p className="num text-[clamp(3.5rem,7vw,6rem)]">{list.length}</p><p className="mt-3 text-sm text-fog">{list.length === 1 ? "piece" : "pieces"}, {fmt(Math.min(...list.map((p) => p.basePrice)))} to {fmt(Math.max(...list.map((p) => p.basePrice)))}</p></div></div>);
  return (<div>
    <header className="relative overflow-hidden" style={{ background: bg, color: fg }}>
      <div className="wrap grid gap-10 pb-12 pt-8 md:grid-cols-[7fr_5fr] md:pb-16 md:pt-12">
        <div className="flex flex-col justify-between"><nav className="t-micro mb-10 opacity-70" aria-label="Breadcrumb"><Link href="/" className="ulink">Home</Link>{crumbs.map((c) => <span key={c.id}> / <Link href={`/c/${c.slug}`} className="ulink">{c.name}</Link></span>)}</nav>
          <div><p className="t-micro mb-4" style={{ color: readable(theme?.accent, theme?.bg, theme?.fg) }}>{eyebrow ?? `${products.length} pieces`}</p><h1 className="t-mega" style={{ fontSize: "clamp(3.4rem,11vw,10rem)" }}><Words text={title} step={90} /></h1></div></div>
        <div className="flex flex-col justify-end gap-8"><p className="max-w-sm text-lg leading-snug opacity-85">{intro}</p>
          {subs.length > 0 && <ul className="border-t" style={{ borderColor: fg + "55" }}>{subs.map((s) => <li key={s.id} className="border-b" style={{ borderColor: fg + "33" }}><Link href={`/c/${s.slug}`} className="vf t-md group flex justify-between py-3"><span className="t-lg">{s.name}</span><span className="t-micro self-center opacity-80">{inCategory(s.id).length} →</span></Link></li>)}</ul>}</div>
      </div>
    </header>
    <div className="wrap grid gap-12 py-8 md:grid-cols-[250px_1fr]">
      <aside className="hidden md:sticky md:top-24 md:block md:max-h-[calc(100vh-7rem)] md:self-start md:overflow-y-auto" aria-label="Filters">{panel}</aside>
      <section aria-label="Products">
        <div className="mb-3 flex items-center justify-between gap-4"><p className="t-micro tabular-nums" aria-live="polite">{list.length} {list.length === 1 ? "piece" : "pieces"}</p>
          <div className="flex items-center gap-5"><button className="t-micro border border-ink px-4 py-2.5 md:hidden" onClick={() => setDrawer(true)}>Filter{chips.length ? ` · ${chips.length}` : ""}</button>
            <label className="flex items-center gap-3"><span className="t-micro text-fog max-sm:hidden">Sort</span><select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="t-micro cursor-pointer border-b border-ink py-1.5">{sorts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label></div></div>
        {chips.length > 0 && <div className="mb-6 flex flex-wrap items-center gap-2">{chips.map(([l, rm]) => <button key={l} onClick={rm} className="t-micro a-fade flex items-center gap-2 border border-ink/30 px-3 py-1.5 hover:border-ink">{l}<span aria-hidden>×</span><span className="sr-only">remove filter</span></button>)}<button onClick={() => setF({})} className="t-micro ulink ml-2">Clear all</button></div>}
        {list.length === 0 ? <div className="a-rise py-24"><p className="t-xl">Nothing matches.</p><p className="mt-3 text-fog">Loosen a filter to see more of the {products.length} pieces here.</p><button className="btn mt-8" onClick={() => setF({})}>Clear filters</button></div> :
          <div ref={grid} className={`grid gap-x-4 gap-y-12 md:gap-x-6 ${cols}`}>
            {list.slice(0, visible).flatMap((p, i) => { const card = <div key={p.id}><ProductCard p={p} ratio={ratio} priority={i < 4} /></div>; return i === 5 && list.length > 8 ? [tile, card] : [card]; })}</div>}
        {visible < list.length && <div className="mt-16 text-center"><p className="t-micro mb-4 text-fog">{Math.min(visible, list.length)} of {list.length}</p><div className="mx-auto mb-6 h-px w-40 bg-rule"><div className="h-px bg-ink transition-all duration-700" style={{ width: `${(Math.min(visible, list.length) / list.length) * 100}%` }} /></div><button className="btn" onClick={() => setVisible(visible + 24)}>Show more</button></div>}
      </section></div>
    {drawer && <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Filters"><div className="a-fade absolute inset-0 bg-ink/45" onClick={() => setDrawer(false)} /><div className="a-sheet absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col bg-chalk"><div className="flex items-center justify-between border-b rule p-5"><span className="t-lg">Filters</span><button className="t-micro" onClick={() => setDrawer(false)}>Close</button></div><div className="flex-1 overflow-y-auto px-5">{panel}</div><div className="grid grid-cols-2 gap-2 border-t rule p-4"><button className="btn" onClick={() => setF({})}>Clear</button><button className="btn btn-solid" onClick={() => setDrawer(false)}>Show {list.length}</button></div></div></div>}
  </div>);
}
