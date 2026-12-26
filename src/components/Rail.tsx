"use client";
import { useEffect, useRef } from "react"; import { Product } from "@/lib/types"; import { ProductCard } from "./ProductCard"; import { useStore } from "@/lib/store"; import { products } from "@/data/catalog"; import { Reveal } from "./Reveal"; import { Words } from "./Motion";

export function Rail({ title, eyebrow, index, items, width = 280, ratio }: { title: string; eyebrow?: string; index?: string; items: Product[]; width?: number; ratio?: string }) {
  const ref = useRef<HTMLDivElement>(null); const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return; let down = false, sx = 0, sl = 0, moved = 0;
    const prog = () => { const max = el.scrollWidth - el.clientWidth; if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? Math.max(.08, el.scrollLeft / max) : 1})`; };
    const pd = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; down = true; moved = 0; sx = e.clientX; sl = el.scrollLeft; el.style.scrollSnapType = "none"; el.style.cursor = "grabbing"; };
    const pm = (e: PointerEvent) => { if (!down) return; const dx = e.clientX - sx; moved = Math.max(moved, Math.abs(dx)); el.scrollLeft = sl - dx; };
    const pu = () => { if (!down) return; down = false; el.style.cursor = ""; el.style.scrollSnapType = ""; };
    const click = (e: MouseEvent) => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); moved = 0; } };
    el.addEventListener("pointerdown", pd); addEventListener("pointermove", pm); addEventListener("pointerup", pu); el.addEventListener("click", click, true); el.addEventListener("scroll", prog, { passive: true }); prog();
    el.addEventListener("dragstart", (e) => e.preventDefault());
    return () => { el.removeEventListener("pointerdown", pd); removeEventListener("pointermove", pm); removeEventListener("pointerup", pu); el.removeEventListener("click", click, true); el.removeEventListener("scroll", prog); };
  }, [items.length]);
  if (!items.length) return null;
  const by = (d: number) => ref.current?.scrollBy({ left: d * (width + 16) * 2, behavior: "smooth" });
  return (<section className="wrap mt-28 md:mt-40" aria-label={title}><Reveal><div className="mb-8 flex items-end justify-between gap-6 border-t border-ink pt-4"><div className="grid gap-2 md:grid-cols-[120px_1fr] md:gap-0"><p className="t-micro text-fog">{index && <span className="mr-3 text-ink">{index}</span>}{eyebrow}</p><h2 className="t-xl"><Words text={title} /></h2></div>
    <div className="hidden gap-2 md:flex">{[-1, 1].map((d) => <button key={d} aria-label={d < 0 ? "Scroll left" : "Scroll right"} onClick={() => by(d)} className="grid h-11 w-11 place-items-center border border-ink transition hover:bg-ink hover:text-paper">{d < 0 ? "←" : "→"}</button>)}</div></div></Reveal>
    <div ref={ref} data-cursor="Drag" className="scroll-x -mx-5 select-none px-5 md:mx-0 md:px-0">{items.map((p) => <div key={p.id} className="shrink-0 snap-start" style={{ width: `min(${width}px, 72vw)` }}><ProductCard p={p} ratio={ratio} /></div>)}</div>
    <div className="mt-4 h-px bg-rule" aria-hidden><div ref={bar} className="h-px origin-left bg-ink transition-transform duration-300" style={{ transform: "scaleX(.2)" }} /></div></section>);
}
export function RecentlyViewed({ exclude }: { exclude?: string }) {
  const { recent } = useStore(); const items = recent.filter((i) => i !== exclude).map((i) => products.find((p) => p.id === i)!).filter(Boolean);
  return <Rail title="Recently viewed" eyebrow="Your last pieces" items={items} width={220} ratio="3 / 4" />;
}
