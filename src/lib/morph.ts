"use client";
// Shared-element transition: product card image -> first product-page image.
import { gsap, reduced, setupGsap } from "@/lib/motion";
const KEY = "aurelle-morph";
export function startMorph(slug: string, link: HTMLElement | null) {
  try { if (reduced() || !link) return; const img = link.querySelector("img[src]") as HTMLImageElement | null; if (!img || !img.complete || !img.naturalWidth) return;
    const r = img.getBoundingClientRect(); if (r.width < 40 || r.bottom < 0 || r.top > innerHeight) return;
    sessionStorage.setItem(KEY, JSON.stringify({ slug, src: img.currentSrc || img.src, x: r.left, y: r.top, w: r.width, h: r.height, t: Date.now() }));
    document.documentElement.dataset.morph = "1"; } catch {}
}
export function endMorphFlag() { delete document.documentElement.dataset.morph; try { sessionStorage.removeItem(KEY); } catch {} }
/** Call on the product page once the gallery exists. `target` = the element the image should land on. */
export function runMorph(slug: string, target: HTMLElement | null) {
  let d: any = null; try { d = JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch {}
  if (!d || d.slug !== slug || Date.now() - d.t > 6000 || !target || reduced()) return endMorphFlag();
  const t = target.getBoundingClientRect(); if (!t.width) return endMorphFlag();
  setupGsap(); const holder = document.createElement("div"); holder.setAttribute("aria-hidden", "true");
  Object.assign(holder.style, { position: "fixed", left: d.x + "px", top: d.y + "px", width: d.w + "px", height: d.h + "px", zIndex: "80", overflow: "hidden", pointerEvents: "none", background: "#e9eae5" });
  const im = document.createElement("img"); im.src = d.src; im.alt = ""; Object.assign(im.style, { width: "100%", height: "100%", objectFit: "cover", display: "block" }); holder.appendChild(im); document.body.appendChild(holder);
  gsap.set(target, { opacity: 0 });
  gsap.to(holder, { left: t.left, top: t.top, width: t.width, height: t.height, duration: 0.9, ease: "expo.inOut",
    onComplete: () => { gsap.set(target, { opacity: 1 }); gsap.to(holder, { opacity: 0, duration: 0.25, onComplete: () => holder.remove() }); endMorphFlag(); } });
}
