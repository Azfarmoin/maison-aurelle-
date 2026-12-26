"use client";
import Link from "next/link"; import { useEffect, useRef, useState } from "react"; import { startMorph } from "@/lib/morph"; import { gsap, finePointer, reduced } from "@/lib/motion";
import { Product } from "@/lib/types"; import { fmt, getBrand, isNew, inStock, categories } from "@/lib/catalog";
import { useStore } from "@/lib/store"; import { fly } from "@/lib/motion"; import { Art } from "./Art";

type Variant = "plate" | "type" | "row";
export function ProductCard({ p, ratio, compact, variant = "plate", priority }: { p: Product; ratio?: string; compact?: boolean; variant?: Variant; priority?: boolean }) {
  const { wishlist, toggleWish, setQuick, add, compare, toggleCompare } = useStore();
  const linkRef = useRef<HTMLAnchorElement>(null); const wipeRef = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = wipeRef.current; if (!el) return; const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add("wiped"); io.disconnect(); } }, { rootMargin: "0px 0px -6% 0px" }); io.observe(el); return () => io.disconnect(); }, []);
  const tilt = (e: React.PointerEvent<HTMLAnchorElement>) => { if (e.pointerType !== "mouse" || reduced() || !finePointer() || !linkRef.current) return; const r = linkRef.current.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; gsap.to(linkRef.current, { rotateY: x * 5, rotateX: -y * 5, transformPerspective: 900, duration: .6, ease: "power3.out", overwrite: "auto" }); };
  const glow = (e: React.PointerEvent<HTMLElement>) => { if (e.pointerType !== "mouse" || reduced()) return; const el = e.currentTarget as HTMLElement; const r = el.getBoundingClientRect(); el.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%"); el.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%"); };
  const untilt = () => { if (linkRef.current) gsap.to(linkRef.current, { rotateY: 0, rotateX: 0, duration: .9, ease: "elastic.out(1,.6)", overwrite: "auto" }); };
  const [hover, setHover] = useState(false); const [colour, setColour] = useState<string | null>(null); const [msg, setMsg] = useState<string | null>(null); const [pop, setPop] = useState(0);
  const cat = categories.find((c) => c.id === p.categoryId)!; const r = ratio ?? cat.theme.ratio.replace("/", " / ");
  const out = !inStock(p); const wished = wishlist.includes(p.id);
  const sizes = [...new Set(p.variants.map((v) => v.size).filter(Boolean))] as string[];
  const needsChoice = sizes.length > 0 || new Set(p.variants.map((v) => v.material).filter(Boolean)).size > 1;
  const live = (s: string) => p.variants.some((v) => v.size === s && v.stock > 0);
  const sale = p.compareAt ? Math.round((1 - p.basePrice / p.compareAt) * 100) : 0;
  const stockLeft = p.variants.reduce((s, v) => s + v.stock, 0);
  const badges = [out && "Sold out", sale > 0 && `−${sale}%`, isNew(p) && "New", p.collectionIds.includes("numbered") && "Numbered edition"].filter(Boolean).slice(0, 2) as string[];
  const quickAdd = (ev?: React.MouseEvent<HTMLElement>) => {
    if (needsChoice) return setQuick(p.id);
    const v = p.variants.find((x) => x.stock > 0 && (!colour || x.color === colour)); if (!v) return;
    const e = add(p.id, v.sku); setMsg(e); if (!e) { setPop((n) => n + 1); fly(ev?.currentTarget ?? null, p.colors.find((c) => c.name === v.color)?.hex); }
  };
  const wish = () => { toggleWish(p.id); setPop((n) => n + 1); };
  const price = (<p className="flex items-baseline gap-2 tabular-nums">{p.compareAt && <s className="text-fog">{fmt(p.compareAt)}</s>}<span className={p.compareAt ? "text-signal" : ""}>{fmt(p.basePrice)}</span></p>);
  const heart = <button onClick={wish} aria-pressed={wished} aria-label={wished ? `Remove ${p.title} from wishlist` : `Add ${p.title} to wishlist`} className="heart-btn relative grid h-9 w-9 place-items-center bg-paper/90 text-ink transition hover:bg-paper"><svg key={pop} viewBox="0 0 24 24" className={`h-4 w-4 ${wished ? "a-pop" : ""}`} fill={wished ? "#c4452b" : "none"} stroke={wished ? "#c4452b" : "currentColor"} strokeWidth="1.4"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.600-7 10-7 10z" /></svg></button>;

  if (variant === "type") return (
    <article className="group relative flex h-full flex-col justify-between border-t border-ink pt-4" style={{ minHeight: 260 }}>
      <div className="flex justify-between t-micro text-fog"><span>{getBrand(p.brandId).name}</span><span>{cat.name}</span></div>
      <Link href={`/product/${p.slug}`} className="vf t-xl !text-[clamp(2rem,4vw,3.6rem)] my-6 block">{p.title}</Link>
      <div className="flex items-end justify-between"><div className="t-md">{price}</div><div className="flex gap-2 opacity-0 transition group-hover:opacity-100 max-md:opacity-100">{heart}<button onClick={() => setQuick(p.id)} className="btn !px-4 !py-2">View</button></div></div>
    </article>);

  if (variant === "row") return (
    <article className="group grid grid-cols-[96px_1fr_auto] items-center gap-5 border-t rule py-4">
      <Link href={`/product/${p.slug}`} aria-label={p.title}><Art p={p} ratio="3 / 4" /></Link>
      <div><p className="t-micro text-fog">{getBrand(p.brandId).name}</p><Link href={`/product/${p.slug}`} className="t-md ulink">{p.title}</Link></div>
      <div className="text-right text-sm">{price}</div>
    </article>);

  return (
    <article className="skew-card group relative flex h-full w-full flex-col" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} onFocus={() => setHover(true)} onBlur={() => setHover(false)}>
      <div ref={wipeRef} data-wipe className="relative overflow-hidden bg-mist">
        <Link ref={linkRef} href={`/product/${p.slug}`} className="block will-change-transform" aria-label={p.title} data-cursor="View" onPointerMove={(e) => { tilt(e); glow(e); }} onPointerLeave={untilt} onClick={(e) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey) startMorph(p.slug, linkRef.current); }}>
          <div className="card-glow relative transition-transform duration-[1200ms] ease-lux group-hover:scale-[1.025]">
            <Art p={p} i={0} ratio={r} colour={colour} priority={priority} />
            <div className={`absolute inset-0 transition-[clip-path] duration-[900ms] ease-lux ${hover ? "[clip-path:inset(0)]" : "[clip-path:inset(100%_0_0_0)]"}`} aria-hidden><Art p={p} i={1} ratio={r} colour={colour} noReveal /></div>
          </div>
        </Link>
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1">{badges.map((b) => <span key={b} className={`t-micro px-2 py-1 ${b.startsWith("−") ? "bg-signal text-paper" : "bg-paper/95 text-ink"}`}>{b}</span>)}</div>
        <div className="absolute right-3 top-3">{heart}</div>
        <div className={`absolute inset-x-0 bottom-0 flex translate-y-full transition-transform duration-500 ease-lux group-hover:translate-y-0 group-focus-within:translate-y-0 max-md:hidden`}>
          <button onClick={() => setQuick(p.id)} className="t-micro flex-1 bg-paper/95 py-3.5 text-ink transition hover:bg-paper">Quick view</button>
          <button disabled={out} onClick={(e) => quickAdd(e)} className="t-micro flex-1 bg-ink py-3.5 text-paper transition hover:bg-signal disabled:opacity-40">{out ? "Sold out" : needsChoice ? "Choose options" : "Add to bag"}</button>
        </div>
      </div>
      <div className="mt-3 flex flex-1 flex-col gap-1">
        <div className="flex justify-between gap-3"><p className="t-micro text-fog">{getBrand(p.brandId).name}</p>{!compact && <button onClick={() => { const e = toggleCompare(p.id); setMsg(e); }} aria-pressed={compare.includes(p.id)} className={`t-micro transition ${compare.includes(p.id) ? "text-ink underline" : "text-fog hover:text-ink"}`}>{compare.includes(p.id) ? "In compare ✓" : "+ Compare"}</button>}</div>
        <Link href={`/product/${p.slug}`} className="t-md ulink w-fit">{p.title}</Link>
        <div className="flex items-baseline justify-between text-sm">{price}{!out && stockLeft <= 5 && <span className="t-micro text-signal">{stockLeft} left</span>}</div>
        {p.colors.length > 1 && <div className="flex items-center gap-2 pt-1" role="group" aria-label="Preview colour">{p.colors.slice(0, 5).map((c) => <button key={c.name} onMouseEnter={() => setColour(c.name)} onFocus={() => setColour(c.name)} onClick={() => setColour(c.name)} aria-label={c.name} title={c.name} className={`h-3.5 w-3.5 rounded-full border transition ${colour === c.name ? "scale-110 ring-1 ring-ink ring-offset-2 ring-offset-chalk" : "border-ink/20"}`} style={{ background: c.hex }} />)}{p.colors.length > 5 && <span className="t-micro text-fog">+{p.colors.length - 5}</span>}</div>}
        {!compact && sizes.length > 0 && <p className="t-micro text-fog">{sizes.map((s, i) => <span key={s} className={live(s) ? "" : "line-through opacity-40"}>{s}{i < sizes.length - 1 ? "  " : ""}</span>)}</p>}
        {msg && <p role="status" className="t-micro text-signal">{msg}</p>}
        <button disabled={out} onClick={(e) => quickAdd(e)} className="t-micro mt-2 border border-ink py-3 md:hidden">{out ? "Sold out" : needsChoice ? "Choose options" : "Add to bag"}</button>
      </div>
    </article>
  );
}
