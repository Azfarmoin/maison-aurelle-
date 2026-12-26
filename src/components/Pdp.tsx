"use client";
import Link from "next/link"; import { useEffect, useRef, useState } from "react";
import { Product } from "@/lib/types"; import { attributes, fmt, getBrand, categories, products, breadcrumb, inCategory, collections } from "@/lib/catalog"; import { useStore } from "@/lib/store"; import { runMorph } from "@/lib/morph"; import { Lightbox } from "./Lightbox"; import { PriceTween } from "./Roll"; import { Reviews, ReviewSummary } from "./Reviews"; import { SizeGuide } from "./SizeGuide"; import { NotifyMe } from "./NotifyMe"; import { Art, VIEWS } from "./Art"; import { Reveal } from "./Reveal"; import { Words } from "./Motion"; import { fly } from "@/lib/motion";

const profiles: Record<string, { sections: { title: string; groups: string[] }[]; options: ("color" | "size" | "material")[]; extra: { title: string; body: string }[]; lead: string }> = {
  fashion: { lead: "Fabric, fit and care", sections: [{ title: "Fabric & fit", groups: ["spec", "fit"] }, { title: "Care", groups: ["care"] }], options: ["color", "size"], extra: [] },
  accessories: { lead: "Materials and dimensions", sections: [{ title: "Materials & hardware", groups: ["spec"] }, { title: "Dimensions", groups: ["dimensions"] }], options: ["color"], extra: [] },
  furniture: { lead: "Timber, dimensions, assembly", sections: [{ title: "Materials & finish", groups: ["spec"] }, { title: "Dimensions & assembly", groups: ["dimensions"] }], options: ["material", "color"], extra: [{ title: "Delivery & assembly", body: "Large-item delivery options are configured per product type; placeholder copy." }] },
  home: { lead: "Measurements and finish", sections: [{ title: "Measurements & finish", groups: ["dimensions", "spec"] }, { title: "Care", groups: ["care"] }], options: ["color"], extra: [] },
  beauty: { lead: "Ingredients and use", sections: [{ title: "Ingredients", groups: ["ingredients"] }, { title: "Suitable for", groups: ["spec"] }], options: [], extra: [{ title: "How to use", body: "Usage instructions come from the product record; none have been entered for this prototype." }] },
  electronics: { lead: "Technical specification", sections: [{ title: "Technical specification", groups: ["tech"] }], options: ["color"], extra: [{ title: "Compatibility", body: "See specification above." }] },
};

function Dimensions({ text }: { text: string }) {
  const m = text.match(/(\d+)\s*×\s*(\d+)(?:\s*×\s*(\d+))?/); if (!m) return null;
  const w = +m[1], h = +m[2], d = m[3] ? +m[3] : 0; const S = 150 / Math.max(w, h); const W = w * S, H = h * S;
  return (<figure className="bg-paper p-6" aria-label={`Drawn to scale: ${w} wide by ${h} high${d ? ` by ${d} deep` : ""} centimetres`}>
    <svg viewBox={`-26 -22 ${W + 80} ${H + 60}`} className="w-full max-w-[360px]" role="img"><rect x="0" y="0" width={W} height={H} fill="#cdd2cb" stroke="#0d1411" strokeWidth=".8" />{d > 0 && <path d={`M${W} 0 l${d * S * .5} -${d * S * .35} v${H} l-${d * S * .5} ${d * S * .35}`} fill="#b9c0b8" stroke="#0d1411" strokeWidth=".8" />}
      <path d={`M0 ${H + 12} H${W}`} stroke="#c4452b" strokeWidth=".8" /><text x={W / 2} y={H + 26} textAnchor="middle" fontSize="8" fontFamily="IBM Plex Mono" fill="#0d1411">{w} cm</text>
      <path d={`M-12 0 V${H}`} stroke="#c4452b" strokeWidth=".8" /><text x="-17" y={H / 2} fontSize="8" fontFamily="IBM Plex Mono" textAnchor="middle" transform={`rotate(-90 -17 ${H / 2})`} fill="#0d1411">{h} cm</text></svg>
    <figcaption className="t-micro mt-3 text-fog">Front elevation, to scale{d ? ` · depth ${d} cm` : ""}</figcaption></figure>);
}
function PricePosition({ p }: { p: Product }) {
  const ps = inCategory(p.categoryId).map((x) => x.basePrice); const lo = Math.min(...ps), hi = Math.max(...ps); const pos = hi === lo ? 50 : ((p.basePrice - lo) / (hi - lo)) * 100; const cat = categories.find((c) => c.id === p.categoryId)!;
  return (<div><p className="t-micro text-fog">Price within {cat.name}</p><div className="relative mt-5 h-px bg-ink"><span className="absolute -top-[5px] h-[11px] w-[11px] -translate-x-1/2 rounded-full bg-signal" style={{ left: `${pos}%` }} /></div><div className="t-micro mt-3 flex justify-between tabular-nums text-fog"><span>{fmt(lo)}</span><span className="text-ink">{fmt(p.basePrice)}</span><span>{fmt(hi)}</span></div></div>);
}

export function Pdp({ p, children }: { p: Product; children?: React.ReactNode }) {
  const cat = categories.find((c) => c.id === p.categoryId)!; const prof = profiles[cat.pdp];
  const { add, toggleWish, wishlist, view } = useStore(); const [sel, setSel] = useState<Record<string, string>>({}); const [err, setErr] = useState<string | null>(null); const [added, setAdded] = useState(false); const [slide, setSlide] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState<{ i: number; from: DOMRect | null } | null>(null);
  const spin = () => { if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; document.querySelectorAll<HTMLElement>("[data-morph-target]").forEach((el) => { el.classList.remove("pdp-spin"); void el.offsetWidth; el.classList.add("pdp-spin"); setTimeout(() => el.classList.remove("pdp-spin"), 1700); }); };
  useEffect(() => { const t = setTimeout(spin, 1300); return () => clearTimeout(t); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { let a = 0, b = 0; a = requestAnimationFrame(() => { b = requestAnimationFrame(() => { const el = Array.from(document.querySelectorAll<HTMLElement>("[data-morph-target]")).find((n) => n.getBoundingClientRect().width > 0) ?? null; runMorph(p.slug, el); }); }); return () => { cancelAnimationFrame(a); cancelAnimationFrame(b); }; }, [p.slug]);
  useEffect(() => view(p.id), [p.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // options with a single value (e.g. one colour) are preselected
  useEffect(() => { const pre: Record<string, string> = {}; for (const k of prof.options) { const vals = [...new Set(p.variants.map((v) => v[k]).filter(Boolean))] as string[]; if (vals.length === 1) pre[k] = vals[0]; } setSel(pre); }, [p.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const opts = prof.options.map((k) => [k, [...new Set(p.variants.map((v) => v[k]).filter(Boolean))] as string[]] as const).filter(([, a]) => a.length);
  const match = p.variants.find((v) => opts.every(([k]) => v[k] === sel[k]));
  const price = match?.price ?? p.basePrice; const sale = p.compareAt ? Math.round((1 - p.basePrice / p.compareAt) * 100) : 0;
  const bundle = p.bundleOf?.map((id) => products.find((x) => x.id === id)!).filter(Boolean);
  const buyRef = useRef<HTMLButtonElement>(null); const [stick, setStick] = useState(false);
  useEffect(() => { let raf = 0; const upd = () => { raf = 0; const el = document.querySelector("[data-buy]"); if (el) setStick(el.getBoundingClientRect().bottom < 0); }; const on = () => { if (!raf) raf = requestAnimationFrame(upd); }; addEventListener("scroll", on, { passive: true }); addEventListener("resize", on); on(); return () => { removeEventListener("scroll", on); removeEventListener("resize", on); if (raf) cancelAnimationFrame(raf); }; }, [p.id]);
  const submit = (ev?: React.MouseEvent<HTMLElement>) => { const miss = opts.filter(([k]) => !sel[k]).map(([k]) => k); if (miss.length) return setErr(`Choose ${miss.map((m) => (m === "color" ? "colour" : m)).join(" and ")} first`); if (!match) return setErr("That combination is unavailable"); const e = add(p.id, match.sku); setErr(e); if (!e) { fly(ev?.currentTarget ?? null, p.colors.find((c) => c.name === sel.color)?.hex); setAdded(true); setTimeout(() => setAdded(false), 1800); } };
  const attrsFor = (groups: string[]) => attributes.filter((a) => groups.includes(a.group) && p.attrs[a.key] !== undefined);
  const ratio = cat.theme.ratio.replace("/", " / ");
  const totalStock = p.variants.reduce((s, v) => s + v.stock, 0);
  const ld = { "@context": "https://schema.org", "@type": "Product", name: p.title, brand: { "@type": "Brand", name: getBrand(p.brandId).name }, category: cat.name, offers: { "@type": "Offer", priceCurrency: p.currency, price: p.basePrice, availability: totalStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" }, ...(p.rating ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p.rating.avg, reviewCount: p.rating.count } } : {}) };
  const dim = p.attrs.dimensions ? String(p.attrs.dimensions) : "";
  const bar = (<div data-sticky-bar aria-hidden={!stick} className={`fixed inset-x-0 bottom-0 z-[60] flex items-center justify-between gap-3 border-t border-ink bg-paper py-3 pl-5 pr-20 transition-transform duration-500 ease-lux md:hidden ${stick ? "translate-y-0" : "translate-y-full"}`}><span className="min-w-0"><span className="t-micro block truncate text-fog">{p.title}</span><span className="tabular-nums">{fmt(price)}</span></span><button tabIndex={stick ? 0 : -1} onClick={(e) => (opts.every(([k]) => sel[k]) ? submit(e) : (document.querySelector("[data-buy]") as HTMLElement | null)?.scrollIntoView({ behavior: "smooth", block: "center" }))} className="btn btn-solid !px-5">{opts.every(([k]) => sel[k]) ? "Add to bag" : "Choose options"}</button></div>);
  return (<div className="wrap py-6 md:py-8">{bar}
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    <nav className="t-micro mb-6 text-fog" aria-label="Breadcrumb"><Link href="/" className="ulink">Home</Link>{breadcrumb(cat).map((c) => <span key={c.id}> / <Link href={`/c/${c.slug}`} className="ulink">{c.name}</Link></span>)}</nav>
    <div className="grid gap-x-12 gap-y-10 md:grid-cols-[1.35fr_1fr]">
      {/* Gallery: stacked plates on desktop, snap carousel on mobile */}
      <div>
        <button type="button" onClick={spin} data-cursor="Spin" className="t-micro mb-3 inline-flex items-center gap-2 border rule px-3 py-2 transition hover:bg-ink hover:text-paper"><span aria-hidden>↻</span> Spin 360°</button>
        <div ref={scroller} onScroll={(e) => setSlide(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} className="scroll-x -mx-5 md:hidden" aria-label="Product images">{Array.from({ length: p.imageUrls?.length || VIEWS.length }, (_, i) => i).map((i) => <div key={i} className="w-full shrink-0 snap-center"><div data-morph-target={i === 0 ? "" : undefined}><Art p={p} i={i} ratio={ratio} colour={sel.color} priority={i === 0} /></div></div>)}</div>
        <div className="mt-3 flex justify-between md:hidden t-micro text-fog"><span>{p.imageUrls?.length ? `${slide + 1} / ${p.imageUrls.length}` : VIEWS[slide] ?? ""}</span><span className="flex gap-1.5">{Array.from({ length: p.imageUrls?.length || VIEWS.length }, (_, i) => i).map((i) => <i key={i} className={`h-1.5 w-6 transition ${slide === i ? "bg-ink" : "bg-rule"}`} />)}</span></div>
        <div className="hidden gap-3 md:grid md:grid-cols-2">{Array.from({ length: p.imageUrls?.length || VIEWS.length }, (_, i) => i).map((i) => <div key={i} className={i === 0 ? "col-span-2" : ""}><Reveal mask delay={i === 0 ? 100 : 0}><div data-morph-target={i === 0 ? "" : undefined}>{p.imageUrls?.length ? <button type="button" className="zoom-in block w-full overflow-hidden text-left" data-cursor="Zoom" aria-label={`Zoom image ${i + 1} of ${p.imageUrls.length}`} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty("--mx", `${((e.clientX - r.left) / r.width) * 100}%`); e.currentTarget.style.setProperty("--my", `${((e.clientY - r.top) / r.height) * 100}%`); }} onClick={(e) => setZoom({ i, from: e.currentTarget.getBoundingClientRect() })}><div className="zoom-inner"><Art p={p} i={i} ratio={ratio} colour={sel.color} priority={i === 0} /></div></button> : <Art p={p} i={i} ratio={i === 0 ? "5 / 4" : ratio} colour={sel.color} priority={i === 0} />}</div></Reveal><p className="t-micro mt-2 flex justify-between text-fog"><span>Plate 0{i + 1} / 0{p.imageUrls?.length || VIEWS.length}</span><span>{p.imageUrls?.length ? ["Front", "Back", "Side", "Detail", "Texture", "Label"][i] ?? "View" : VIEWS[i]}</span></p></div>)}</div>
      </div>
      {/* Purchase panel */}
      <div className="md:sticky md:top-24 md:self-start">
        <p className="t-micro text-fog">{getBrand(p.brandId).name}{p.kind === "bundle" || p.kind === "set" ? ` · ${p.kind}` : ""}</p>
        <h1 className="t-xl mt-3"><Words text={p.title} delay={150} /></h1>
        <p className="mt-5 flex items-baseline gap-3 tabular-nums"><span className="t-lg !text-[2.2rem]"><PriceTween value={price} /></span>{p.compareAt && <><s className="text-fog">{fmt(p.compareAt)}</s><span className="t-micro bg-signal px-2 py-1 text-paper">−{sale}%</span></>}</p>
        <ReviewSummary productId={p.id} />
        {bundle && <ul className="mt-6 border-t rule">{bundle.map((b) => <li key={b.id}><Link href={`/product/${b.slug}`} className="flex justify-between border-b rule py-3 text-sm"><span className="ulink">{b.title}</span><span className="tabular-nums text-fog">{fmt(b.basePrice)}</span></Link></li>)}<li className="t-micro py-3 text-signal">Bundle price saves {fmt(bundle.reduce((s, b) => s + b.basePrice, 0) - p.basePrice)}</li></ul>}
        {opts.map(([k, vals]) => (<fieldset key={k} className="mt-7"><legend className="t-micro mb-3 flex w-full justify-between"><span>{k === "color" ? "Colour" : k}</span><span className="text-fog">{sel[k]}</span></legend><div className="flex flex-wrap gap-2">{vals.map((v) => {
          const dead = !p.variants.some((x) => x[k] === v && x.stock > 0 && opts.every(([kk]) => kk === k || !sel[kk] || x[kk] === sel[kk]));
          const sw = k === "color" ? p.colors.find((c) => c.name === v)?.hex : undefined;
          return <button key={v} disabled={dead} onClick={() => { setSel({ ...sel, [k]: v }); setErr(null); }} aria-pressed={sel[k] === v} title={dead ? "Unavailable" : v} className={`relative border px-4 py-3 text-xs transition duration-300 ${sel[k] === v ? "border-ink bg-ink text-paper" : "border-ink/25 hover:border-ink"} ${dead ? "text-fog line-through opacity-50" : ""}`}>{sw && <span className="mr-2 inline-block h-3 w-3 rounded-full border border-ink/20 align-[-1px]" style={{ background: sw }} />}{v}</button>; })}</div></fieldset>))}
        {opts.some(([k]) => k === "size") && <SizeGuide />}
        <p className="t-micro mt-4 min-h-4 text-fog" aria-live="polite">{match ? (match.stock === 0 ? "Out of stock" : match.stock <= 5 ? `Only ${match.stock} left` : "In stock") : totalStock === 0 ? "Out of stock" : ""}</p>
        <div className="mt-3 grid grid-cols-[1fr_auto] gap-2"><button ref={buyRef} data-buy onClick={(e) => submit(e)} className={`btn btn-solid ${added ? "!bg-moss !border-moss" : ""}`}>{added ? <span className="inline-flex items-center gap-2">Added to bag <svg className="tick h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span> : "Add to bag"}</button><button onClick={() => toggleWish(p.id)} aria-pressed={wishlist.includes(p.id)} aria-label="Save to wishlist" className="btn !px-4"><svg viewBox="0 0 24 24" className="h-4 w-4" fill={wishlist.includes(p.id) ? "#c4452b" : "none"} stroke={wishlist.includes(p.id) ? "#c4452b" : "currentColor"} strokeWidth="1.4"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg></button></div>
        <p role="alert" className="t-micro mt-3 min-h-4 text-signal">{err}</p>
        {(match ? match.stock === 0 : totalStock === 0) && <NotifyMe productId={p.id} />}
        <div className="mt-8 border-t border-ink">
          {prof.sections.map((s, n) => { const rows = attrsFor(s.groups); if (!rows.length) return null; return <details key={s.title} open={n === 0} className="group border-b rule py-4"><summary className="t-micro flex cursor-pointer list-none justify-between">{s.title}<span className="transition group-open:rotate-45">+</span></summary><dl className="mt-4 grid grid-cols-[120px_1fr] gap-y-3 text-sm">{rows.map((a) => [<dt key={a.key + "k"} className="text-fog">{a.label}</dt>, <dd key={a.key}>{String(p.attrs[a.key])}</dd>])}</dl></details>; })}
          {prof.extra.map((x) => <details key={x.title} className="group border-b rule py-4"><summary className="t-micro flex cursor-pointer list-none justify-between">{x.title}<span className="transition group-open:rotate-45">+</span></summary><p className="mt-3 text-sm text-fog">{x.body}</p></details>)}
          <details className="group border-b rule py-4"><summary className="t-micro flex cursor-pointer list-none justify-between">Reference<span className="transition group-open:rotate-45" aria-hidden>+</span></summary>
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
              {([
                ["Reference", (match ?? p.variants[0])?.sku], ["Brand", getBrand(p.brandId).name], ["Department", breadcrumb(categories.find((c) => c.id === p.categoryId)!).map((c) => c.name).join(" / ")],
                ["Collections", p.collectionIds.map((id) => collections.find((c) => c.id === id)?.name).filter(Boolean).join(", ") || "—"],
                ["Colours", p.colors.length ? p.colors.map((c) => c.name).join(", ") : "—"], ["Sizes", [...new Set(p.variants.map((v) => v.size).filter(Boolean))].join(" · ") || "One size"],
                ["Materials", [...new Set(p.variants.map((v) => v.material).filter(Boolean))].join(", ") || "—"],
                ["Availability", `${p.variants.filter((v) => v.stock > 0).length} of ${p.variants.length} variants in stock`], ["Added", new Date(p.createdAt).toLocaleDateString("en-GB", { month: "long", year: "numeric" })],
                ["Tags", p.tags.join(", ") || "—"],
              ] as [string, string | undefined][]).map(([k, v]) => <div key={k} className="contents"><dt className="t-micro text-fog">{k}</dt><dd className="tabular-nums">{v}</dd></div>)}
            </dl>
            <p className="t-micro mt-4 text-fog">Prototype data — specifications are placeholders.</p></details>
          <details className="group border-b rule py-4"><summary className="t-micro flex cursor-pointer list-none justify-between">Delivery & returns<span className="transition group-open:rotate-45">+</span></summary><p className="mt-3 text-sm text-fog">Prototype placeholder: delivery times, costs and the returns policy are set by the store and are not defined in this demo. See <Link href="/help" className="underline">Help</Link>.</p></details>
        </div>
      </div>
    </div>

    {/* Specification showroom: real data, drawn */}
    <section className="mt-24 grid gap-10 border-t border-ink pt-6 md:mt-36 md:grid-cols-12" aria-label="Specification">
      <p className="t-micro text-fog md:col-span-3">{prof.lead}</p>
      <dl className="md:col-span-5">{attributes.filter((a) => p.attrs[a.key] !== undefined).map((a) => <div key={a.key} className="grid grid-cols-[1fr_1.4fr] gap-4 border-b rule py-3"><dt className="t-micro text-fog">{a.label}</dt><dd className="t-md">{String(p.attrs[a.key])}</dd></div>)}</dl>
      <div className="space-y-8 md:col-span-4">{dim && <Dimensions text={dim} />}<PricePosition p={p} /></div>
    </section>
    <Reviews productId={p.id} title={p.title} />
    {children}
    {/* mobile sticky purchase bar */}
    <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t rule bg-chalk/[.98] p-3 md:hidden"><div className="min-w-0 flex-1"><p className="t-md truncate !text-base">{p.title}</p><p className="t-micro tabular-nums text-fog">{fmt(price)}</p></div><button onClick={(e) => submit(e)} className="btn btn-solid !px-6">{opts.length && !match ? "Choose options" : "Add to bag"}</button></div>
    <div className="h-16 md:hidden" />
    {zoom && p.imageUrls && <Lightbox urls={p.imageUrls} index={zoom.i} from={zoom.from} title={p.title} onIndex={(i) => setZoom({ i, from: null })} onClose={() => setZoom(null)} />}
  </div>);
}
