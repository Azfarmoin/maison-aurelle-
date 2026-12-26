"use client";
// "Plate" system — the store's answer to missing photography.
// A real image is used when imageUrls exist (cover-fit, soft blur-up for low-res, falls back on error).
// Otherwise a typographic plate is composed from REAL product data only: name, category, colour, specs, materials.
// Nothing here pretends to depict the product.
import { useEffect, useRef, useState } from "react"; import { gsap, reduced } from "@/lib/motion";
import { Product } from "@/lib/types"; import { attributes, categories, getBrand } from "@/lib/catalog";

const hex2rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (h: string) => { const [r, g, b] = hex2rgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
const mix = (h: string, w: string, t: number) => { const a = hex2rgb(h), b = hex2rgb(w); return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
const grain = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;
export const VIEWS = ["Plate", "Specification", "Materials", "Options", "Details"] as const;

export function plateColour(p: Product, colour?: string | null) {
  const cat = categories.find((c) => c.id === p.categoryId)!;
  const chosen = colour ? p.colors.find((c) => c.name === colour)?.hex : p.colors[0]?.hex;
  const surface = mix(chosen ?? p.tone[0], cat.theme.bg, chosen ? 0.55 : 0.35);
  return { surface, deep: mix(surface, "#0d1411", 0.28), dark: lum(surface) < 0.45, accent: cat.theme.accent };
}

export function Art({ p, i = 0, ratio, colour, className = "", priority, noReveal }: { p: Product; i?: number; ratio: string; colour?: string | null; className?: string; priority?: boolean; noReveal?: boolean }) {
  const [broken, setBroken] = useState(false); const [loaded, setLoaded] = useState(false); const imgRef = useRef<HTMLImageElement>(null);
  // images can finish loading before hydration attaches onLoad, so check on mount too
  useEffect(() => { const el = imgRef.current; if (el && el.complete) { if (el.naturalWidth > 0) setLoaded(true); else setBroken(true); } });
  const url = p.imageUrls?.[i % (p.imageUrls?.length || 1)];
  const { surface, deep, dark, accent } = plateColour(p, colour);
  const fg = dark ? "#f3f3ef" : "#0d1411"; const soft = dark ? "rgba(243,243,239,.55)" : "rgba(13,20,17,.5)";
  const cat = categories.find((c) => c.id === p.categoryId)!;
  const sizes = Array.from(new Set(p.variants.map((v) => v.size).filter(Boolean))) as string[]; const prices = p.variants.map((v) => v.price ?? p.basePrice); const lo = Math.min(...prices), hi = Math.max(...prices);
  const more = attributes.filter((a) => p.attrs[a.key] !== undefined).slice(4, 8);
  const specs = attributes.filter((a) => p.attrs[a.key] !== undefined && a.type !== "text" || a.key === "dimensions" || a.key === "volume").filter((a) => p.attrs[a.key] !== undefined).slice(0, 4);
  const view = i % VIEWS.length;
  const last = useRef(`linear-gradient(165deg, ${surface}, ${deep})`); const [ghost, setGhost] = useState<string | null>(null);
  useEffect(() => { const now = `linear-gradient(165deg, ${surface}, ${deep})`; if (now !== last.current) { setGhost(last.current); last.current = now; } }, [surface, deep]);
  const wrap = useRef<HTMLDivElement>(null);
  // Below-the-fold photos are unveiled with a wipe + settle as they scroll into view (never for priority images or ones already visible at load).
  useEffect(() => { const el = wrap.current; if (!el || !url || priority || noReveal || reduced() || typeof IntersectionObserver === "undefined") return; const r = el.getBoundingClientRect(); if (r.top < innerHeight * 0.95) return;
    gsap.set(el, { clipPath: "inset(0 0 100% 0)" }); const im = el.querySelector("img");
    let done = false; const reveal = () => { if (done) return; done = true; io.disconnect(); clearInterval(poll); gsap.to(el, { clipPath: "inset(0 0 0% 0)", duration: 1.15, ease: "expo.out", clearProps: "clipPath" }); if (im) gsap.fromTo(im, { yPercent: 8, scale: 1.12 }, { yPercent: 0, scale: 1, duration: 1.5, ease: "expo.out", clearProps: "transform" }); };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) reveal(); }, { rootMargin: "0px 0px -8% 0px" });
    // safety net: if the observer never reports (clipped/transformed ancestors), reveal as soon as the box is on screen
    const poll = setInterval(() => { const q = el.getBoundingClientRect(); if (q.bottom > 0 && q.top < innerHeight * 0.92 && q.right > 0 && q.left < innerWidth) reveal(); }, 350);
    io.observe(el); return () => { done = true; io.disconnect(); clearInterval(poll); gsap.set(el, { clearProps: "clipPath" }); }; }, [url, priority, noReveal]);
  if (url && !broken) return (
    <div ref={wrap} className={`relative w-full overflow-hidden ${className}`} style={{ aspectRatio: ratio, background: surface }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={imgRef} src={url} alt={`${p.title} — ${VIEWS[view]}`} loading={priority ? "eager" : "lazy"} onLoad={() => setLoaded(true)} onError={() => setBroken(true)}
        className={`h-full w-full object-cover transition-all duration-700 ${loaded ? "scale-100 blur-0" : "scale-105 blur-md"}`} />
    </div>);
  return (
    <div className={`relative w-full overflow-hidden ${className}`} style={{ aspectRatio: ratio, background: `linear-gradient(165deg, ${surface}, ${deep})`, color: fg }} role="img" aria-label={`${p.title} — ${VIEWS[view]} plate`}>
      {ghost && <div className="absolute inset-0 z-10" style={{ background: ghost, animation: "ghost 700ms var(--ease) forwards" }} onAnimationEnd={() => setGhost(null)} />}
      <div className="absolute inset-0 opacity-[.12]" style={{ backgroundImage: grain }} />
      {/* registration marks */}
      {[["left-3 top-3", "border-l border-t"], ["right-3 top-3", "border-r border-t"], ["left-3 bottom-3", "border-l border-b"], ["right-3 bottom-3", "border-r border-b"]].map(([pos, b]) => <i key={pos} className={`absolute h-2.5 w-2.5 ${pos} ${b}`} style={{ borderColor: soft }} />)}
      {view === 0 && (<>
        <span className="num absolute -bottom-[.12em] -left-[.04em] select-none text-[min(58cqw,18rem)] leading-none" style={{ color: fg, opacity: .09, fontSize: "clamp(8rem, 30vw, 20rem)" }}>{p.title.charAt(0)}</span>
        <div className="absolute inset-x-5 bottom-6"><p className="t-micro mb-2 flex justify-between" style={{ color: soft }}><span>{cat.name}</span><span>{String((parseInt(p.id.replace(/\D/g, "") || "0") || 0) + 1).padStart(3, "0")}</span></p><p className="t-lg !text-[clamp(1.4rem,2.4vw,2.2rem)]" style={{ textWrap: "balance" } as React.CSSProperties}>{p.title}</p><p className="t-micro mt-2" style={{ color: soft }}>{getBrand(p.brandId).name}</p></div>
        <span className="absolute right-5 top-1/2 h-px w-10" style={{ background: accent }} />
      </>)}
      {view === 1 && (
        <dl className="absolute inset-x-5 bottom-6 top-12 flex flex-col justify-end gap-3">
          {specs.length ? specs.map((a) => <div key={a.key} className="border-t pt-2" style={{ borderColor: soft }}><dt className="t-micro" style={{ color: soft }}>{a.label}</dt><dd className="t-md">{String(p.attrs[a.key])}</dd></div>) : <div className="t-md">{p.title}</div>}
        </dl>)}
      {view === 2 && (
        <div className="absolute inset-x-5 bottom-6 top-12 flex flex-col justify-end gap-4">
          <p className="t-micro" style={{ color: soft }}>{p.colors.length ? `${p.colors.length} colourways` : "Material"}</p>
          <div className="flex flex-wrap gap-3">{(p.colors.length ? p.colors : [{ name: String(p.attrs.fabric ?? p.attrs.leather ?? p.attrs.wood ?? p.attrs.finish ?? cat.name), hex: deep }]).slice(0, 6).map((c) => <div key={c.name} className="text-center"><span className="block h-12 w-12 rounded-full border" style={{ background: c.hex, borderColor: soft }} /><span className="t-micro mt-1 block" style={{ color: soft }}>{c.name}</span></div>)}</div>
        </div>)}
      {view === 3 && (
        <div className="absolute inset-x-5 bottom-6 top-12 flex flex-col justify-end gap-4">
          <p className="t-micro" style={{ color: soft }}>{sizes.length ? "Available sizes" : "Options"}</p>
          {sizes.length ? <div className="flex flex-wrap gap-2">{sizes.slice(0, 10).map((s) => <span key={s} className="num border px-3 py-2 text-lg" style={{ borderColor: soft }}>{s}</span>)}</div> : <p className="t-md">{p.variants.length} {p.variants.length === 1 ? "variant" : "variants"}</p>}
          <p className="t-micro border-t pt-2" style={{ borderColor: soft, color: soft }}>{lo === hi ? `$${lo}` : `$${lo} to $${hi}`} · {p.variants.length} SKU{p.variants.length === 1 ? "" : "s"}</p>
        </div>)}
      {view === 4 && (
        <dl className="absolute inset-x-5 bottom-6 top-12 flex flex-col justify-end gap-3">
          {(more.length ? more : attributes.filter((a) => p.attrs[a.key] !== undefined).slice(0, 2)).map((a) => <div key={a.key} className="border-t pt-2" style={{ borderColor: soft }}><dt className="t-micro" style={{ color: soft }}>{a.label}</dt><dd className="t-md">{String(p.attrs[a.key])}</dd></div>)}
          <div className="border-t pt-2" style={{ borderColor: soft }}><dt className="t-micro" style={{ color: soft }}>Department</dt><dd className="t-md">{cat.name}</dd></div>
        </dl>)}
    </div>);
}
