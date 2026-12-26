"use client";
import { useEffect, useRef } from "react"; import { createPortal } from "react-dom";
import { gsap, reduced, setupGsap } from "@/lib/motion";
interface Props { urls: string[]; index: number; from: DOMRect | null; title: string; onIndex: (i: number) => void; onClose: () => void }
/** Full-screen image viewer. The picture grows out of its thumbnail and returns to it on close. */
export function Lightbox({ urls, index, from, title, onIndex, onClose }: Props) {
  const img = useRef<HTMLImageElement>(null); const back = useRef<HTMLDivElement>(null); const closeBtn = useRef<HTMLButtonElement>(null); const first = useRef(true); const opener = useRef<Element | null>(null); const closing = useRef(false); const zoomed = useRef(false); const drag = useRef<{ x: number; y: number; ox: number; oy: number; moved: boolean } | null>(null);
  const go = (d: number) => { zoomed.current = false; onIndex((index + d + urls.length) % urls.length); };
  const toggleZoom = (e: React.MouseEvent) => { const el = img.current; if (!el || reduced()) return; zoomed.current = !zoomed.current; const r = el.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    gsap.to(el, zoomed.current ? { scale: 2.4, x: (cx - e.clientX) * 1.4, y: (cy - e.clientY) * 1.4, duration: .7, ease: "expo.out" } : { scale: 1, x: 0, y: 0, duration: .6, ease: "expo.out" }); };
  const down = (e: React.PointerEvent) => { drag.current = { x: e.clientX, y: e.clientY, ox: Number(gsap.getProperty(img.current, "x")), oy: Number(gsap.getProperty(img.current, "y")), moved: false }; (e.target as Element).setPointerCapture?.(e.pointerId); };
  const move = (e: React.PointerEvent) => { const d = drag.current; if (!d || !img.current) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true;
    if (zoomed.current) gsap.set(img.current, { x: d.ox + dx, y: d.oy + dy }); else gsap.set(img.current, { x: dx, rotation: dx * .02, opacity: 1 - Math.min(.5, Math.abs(dx) / 700) }); };
  const up = (e: React.PointerEvent) => { const d = drag.current; drag.current = null; if (!d || !img.current) return; const dx = e.clientX - d.x;
    if (zoomed.current) return; if (urls.length > 1 && Math.abs(dx) > 90) go(dx < 0 ? 1 : -1); else gsap.to(img.current, { x: 0, rotation: 0, opacity: 1, duration: .6, ease: "elastic.out(1,.6)" }); };
  const geom = () => { const el = img.current; if (!el || !from) return null; const r = el.getBoundingClientRect(); if (!r.width) return null; const s = Math.max(from.width / r.width, from.height / r.height); return { x: from.left + from.width / 2 - (r.left + r.width / 2), y: from.top + from.height / 2 - (r.top + r.height / 2), s }; };
  useEffect(() => { opener.current = document.activeElement; window.__lenis?.stop(); document.documentElement.style.overflow = "hidden"; closeBtn.current?.focus();
    return () => { window.__lenis?.start(); document.documentElement.style.overflow = ""; (opener.current as HTMLElement | null)?.focus?.(); }; }, []);
  // entrance (first image) or crossfade (navigation)
  useEffect(() => { const el = img.current; if (!el) return; setupGsap();
    const run = () => { if (reduced()) { gsap.set(el, { opacity: 1 }); return; }
      if (first.current) { first.current = false; const g = geom(); gsap.to(back.current, { opacity: 1, duration: .45 }); if (g) gsap.fromTo(el, { x: g.x, y: g.y, scale: g.s, opacity: 1 }, { x: 0, y: 0, scale: 1, duration: .85, ease: "expo.inOut" }); else gsap.fromTo(el, { opacity: 0, scale: .96 }, { opacity: 1, scale: 1, duration: .5 }); }
      else gsap.fromTo(el, { opacity: 0, x: 40, rotation: 0, scale: 1 }, { opacity: 1, x: 0, duration: .55, ease: "expo.out" }); };
    if (el.complete && el.naturalWidth) run(); else el.onload = run; }, [index]);
  const close = () => { if (closing.current) return; closing.current = true; const el = img.current; if (el && zoomed.current) { zoomed.current = false; gsap.set(el, { scale: 1, x: 0, y: 0, rotation: 0 }); } const g = reduced() ? null : geom();
    if (!el || reduced()) return onClose(); gsap.to(back.current, { opacity: 0, duration: .5 }); if (g) gsap.to(el, { x: g.x, y: g.y, scale: g.s, duration: .7, ease: "expo.inOut", onComplete: onClose }); else gsap.to(el, { opacity: 0, duration: .3, onComplete: onClose }); };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") close(); else if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1); else if (e.key === "Tab") { e.preventDefault(); closeBtn.current?.focus(); } }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); });
  return createPortal(<div role="dialog" aria-modal="true" aria-label={`${title} image viewer`} className="fixed inset-0 z-[120] grid place-items-center" data-lenis-prevent>
    <div ref={back} className="absolute inset-0 bg-ink/95" style={{ opacity: reduced() ? 1 : 0 }} onClick={close} />
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img ref={img} src={urls[index]} alt={`${title}, image ${index + 1} of ${urls.length}`} className="relative max-h-[86vh] max-w-[92vw] cursor-grab touch-none select-none object-contain active:cursor-grabbing" draggable={false} onDoubleClick={toggleZoom} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
    <button ref={closeBtn} onClick={close} className="t-micro absolute right-5 top-5 border border-paper/40 px-4 py-3 text-paper transition hover:bg-paper hover:text-ink">Close</button>
    {urls.length > 1 && <>
      <button onClick={() => go(-1)} aria-label="Previous image" className="t-micro absolute left-4 top-1/2 -translate-y-1/2 border border-paper/40 px-3 py-4 text-paper transition hover:bg-paper hover:text-ink">←</button>
      <button onClick={() => go(1)} aria-label="Next image" className="t-micro absolute right-4 top-1/2 -translate-y-1/2 border border-paper/40 px-3 py-4 text-paper transition hover:bg-paper hover:text-ink">→</button></>}
    <p className="t-micro absolute bottom-5 left-5 text-paper/80" aria-live="polite">{String(index + 1).padStart(2, "0")} / {String(urls.length).padStart(2, "0")} · {title} · double-click to zoom, drag to browse</p>
  </div>, document.body);
}
