"use client";
import Link from "next/link"; import { useCallback, useEffect, useRef, useState } from "react"; import { Art } from "@/components/Art"; import type { Product } from "@/lib/types";
export interface Dept { name: string; slug: string; count: number; product: Product }
/** Departments as a native, user-controlled horizontal strip: swipe, drag the scrollbar, use the arrows or Tab through the links. No scroll hijacking. */
export function Showcase({ items }: { items: Dept[] }) {
  const strip = useRef<HTMLDivElement>(null); const [pos, setPos] = useState({ start: true, end: false, i: 0 });
  const update = useCallback(() => { const el = strip.current; if (!el) return; const max = el.scrollWidth - el.clientWidth; const first = el.firstElementChild as HTMLElement | null; const step = first ? first.offsetWidth + 20 : 1;
    setPos({ start: el.scrollLeft < 4, end: el.scrollLeft > max - 4, i: Math.min(items.length - 1, Math.round(el.scrollLeft / step)) }); }, [items.length]);
  useEffect(() => { update(); const el = strip.current; if (!el) return; const ro = new ResizeObserver(update); ro.observe(el); return () => ro.disconnect(); }, [update]);
  const go = (dir: 1 | -1) => { const el = strip.current; if (!el) return; const first = el.firstElementChild as HTMLElement | null; el.scrollBy({ left: dir * ((first?.offsetWidth ?? 300) + 20) * 2, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
  return (<section aria-label="Departments" className="wrap">
    <div data-draw className="draw-top mb-6 flex items-end justify-between pt-4"><div><p className="t-micro text-fog">The departments</p><h2 className="t-xl mt-2">Every department</h2></div>
      <div className="flex items-center gap-4"><p className="t-micro tabular-nums text-fog" aria-hidden>{String(pos.i + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}</p>
        <button onClick={() => go(-1)} disabled={pos.start} aria-label="Previous departments" className="btn !px-4 disabled:opacity-30">←</button><button onClick={() => go(1)} disabled={pos.end} aria-label="Next departments" className="btn !px-4 disabled:opacity-30">→</button></div></div>
    <div ref={strip} onScroll={update} tabIndex={-1} className="scroll-x !snap-proximity gap-5">
      {items.map((d, i) => (<Link key={d.slug} href={`/c/${d.slug}`} data-cursor="View" className="group block w-[68vw] shrink-0 snap-start sm:w-[42vw] md:w-[28vw] md:max-w-[420px]">
        <div className="relative aspect-[4/5] overflow-hidden bg-ink/5"><div className="absolute inset-0 transition-transform duration-[1200ms] ease-lux group-hover:scale-[1.04]"><Art p={d.product} i={0} ratio="4 / 5" /></div></div>
        <div className="mt-3 flex items-baseline justify-between border-t border-ink pt-3"><span className="t-micro tabular-nums text-fog">{String(i + 1).padStart(2, "0")}</span><span className="t-lg vf group-hover:italic">{d.name}</span><span className="t-micro text-fog">{d.count}</span></div></Link>))}
    </div></section>);
}
