"use client";
import Link from "next/link"; import { useEffect, useRef, useState } from "react"; import { Product, Category } from "@/lib/types"; import { Art } from "./Art"; import { fmt } from "@/lib/catalog";
import { gsap, ScrollTrigger, setupGsap, reduced, finePointer } from "@/lib/motion";
export interface HeroItem { cat: Category; product: Product; count: number }

export function Hero({ items, total }: { items: HeroItem[]; total: number }) {
  const [k, setK] = useState(0); const cur = items[k]; const root = useRef<HTMLElement>(null); const tilt = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setupGsap(); const el = root.current; if (!el || reduced()) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
      tl.from(".h-line", { yPercent: 115, rotate: 4, transformOrigin: "0 100%", duration: 1.5, stagger: .12 }, .1)
        .from(".h-plate", { clipPath: "inset(100% 0 0 0)", duration: 1.6 }, 0)
        .from(".h-plate-in", { scale: 1.35, duration: 2.2 }, 0)
        .from(".h-meta > *", { opacity: 0, y: 14, duration: 1, stagger: .08 }, .5)
        .from(".h-row", { opacity: 0, y: 26, duration: 1.1, stagger: .07 }, .6)
        .from(".h-hair", { scaleX: 0, duration: 1.4, stagger: .07 }, .6)
        .from(".h-cap", { opacity: 0, y: 10, duration: 1 }, 1.1);
      // scroll exit: headline lifts slower than the plate, plate eases back
      gsap.to(".h-title", { yPercent: -14, ease: "none", scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true } });
      gsap.to(".h-plate-wrap", { yPercent: 8, scale: .94, ease: "none", scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true } });
    }, el);
    // pointer-driven 3D tilt on the plate (fine pointers only)
    let off = () => {};
    if (finePointer() && tilt.current) { const t = tilt.current; const rx = gsap.quickTo(t, "rotationX", { duration: .9, ease: "power3" }), ry = gsap.quickTo(t, "rotationY", { duration: .9, ease: "power3" });
      const mv = (e: PointerEvent) => { const r = el.getBoundingClientRect(); ry(((e.clientX - r.left) / r.width - .5) * 7); rx(-((e.clientY - r.top) / r.height - .5) * 5); };
      const lv = () => { rx(0); ry(0); }; el.addEventListener("pointermove", mv); el.addEventListener("pointerleave", lv); off = () => { el.removeEventListener("pointermove", mv); el.removeEventListener("pointerleave", lv); }; }
    return () => { ctx.revert(); off(); };
  }, []);
  return (
    <section ref={root} className="wrap relative grid min-h-[calc(100svh-68px)] gap-x-6 gap-y-8 pb-10 pt-8 md:grid-cols-12 md:pt-10" aria-label="Introduction">
      <div className="flex flex-col justify-between md:col-span-7 md:row-start-1">
        <p className="h-meta t-micro flex gap-6 text-fog"><span>Winter 2026</span><span>{total} pieces</span><span className="hidden sm:inline">{items.length} departments</span></p>
        <h1 className="h-title t-mega my-10 whitespace-nowrap !text-[16vw] md:my-0 md:!text-[clamp(3.1rem,8.6vw,9rem)]" aria-label="Fewer things, better chosen.">
          <span className="line" aria-hidden><span className="h-line">Fewer</span></span>
          <span className="line md:pl-[.9em]" aria-hidden><span className="h-line">things,</span></span>
          <span className="line" aria-hidden><span className="h-line"><em className="ital text-signal">better</em> chosen</span></span>
        </h1>
        <ol className="border-t border-ink relative">
          {items.map((it, i) => (
            <li key={it.cat.id} className="h-row relative">
              <i className="h-hair absolute inset-x-0 bottom-0 h-px bg-rule" />
              <Link href={`/c/${it.cat.slug}`} onMouseEnter={() => setK(i)} onFocus={() => setK(i)} onTouchStart={() => setK(i)} data-active={k === i} className="vf group flex items-baseline gap-4 py-2.5 md:py-3">
                <span className="t-micro w-7 text-fog">0{i + 1}</span><span className="t-lg !font-[inherit] flex-1 transition-transform duration-500 ease-lux group-hover:translate-x-2 group-data-[active=true]:translate-x-2" style={{ fontVariationSettings: "inherit" }}>{it.cat.name}</span>
                <span className="t-micro text-fog">{it.count}</span><span className="t-micro w-5 text-signal opacity-0 transition group-hover:opacity-100 group-data-[active=true]:opacity-100">→</span>
              </Link>
            </li>))}
        </ol>
      </div>
      <div className="h-plate-wrap relative md:col-span-5 md:row-start-1 [perspective:1400px]">
        <div ref={tilt} className="h-full [transform-style:preserve-3d]">
          <Link href={`/product/${cur.product.slug}`} className="h-plate block h-full" aria-label={`Featured: ${cur.product.title}`} data-cursor="Explore">
            <div className="h-plate-in relative h-full min-h-[420px] overflow-hidden">
              {items.map((it, i) => (<div key={it.cat.id} className={`absolute inset-0 transition-[clip-path,opacity] duration-[1100ms] ease-lux ${i === k ? "opacity-100 [clip-path:inset(0)]" : "opacity-0 [clip-path:inset(0_0_100%_0)]"}`} aria-hidden={i !== k}><Art p={it.product} ratio="auto" className="!h-full !aspect-auto" priority={i === 0} /></div>))}
            </div>
          </Link>
        </div>
        <div className="h-cap mt-3 flex items-end justify-between"><div><p className="t-micro text-fog">Featured in {cur.cat.name}</p><p key={cur.product.id} className="t-md a-rise">{cur.product.title}</p></div><p className="tabular-nums">{fmt(cur.product.basePrice)}</p></div>
      </div>
    </section>);
}
export const _st = ScrollTrigger;
