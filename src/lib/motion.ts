"use client";
import gsap from "gsap"; import { ScrollTrigger } from "gsap/ScrollTrigger"; import { Flip } from "gsap/Flip";
let registered = false;
export function setupGsap() { if (!registered && typeof window !== "undefined") { gsap.registerPlugin(ScrollTrigger, Flip); registered = true; } return gsap; }
export const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const finePointer = () => typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
export const EASE = "expo.out";
export { gsap, ScrollTrigger, Flip };

/** Flies a small coloured plate from `from` to the bag button, then bumps the bag. */
export function fly(from: Element | null, colour = "#0d1411") {
  if (!from || reduced()) return; const bag = document.getElementById("bag-btn"); if (!bag) return; setupGsap();
  const a = from.getBoundingClientRect(), b = bag.getBoundingClientRect(); const el = document.createElement("div");
  Object.assign(el.style, { position: "fixed", left: a.left + a.width / 2 - 28 + "px", top: a.top + a.height / 2 - 36 + "px", width: "56px", height: "72px", background: colour, zIndex: "90", pointerEvents: "none", border: "1px solid rgba(13,20,17,.35)" });
  document.body.appendChild(el);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const tl = gsap.timeline({ onComplete: () => { el.remove(); gsap.fromTo(bag, { y: 0 }, { keyframes: [{ y: -4, duration: .12 }, { y: 0, duration: .5, ease: "elastic.out(1,.4)" }] }); } });
  tl.fromTo(el, { scale: 1.3, opacity: .0 }, { scale: 1, opacity: 1, duration: .18, ease: "power2.out" })
    .to(el, { x: dx * .5, y: dy * .5 - 60, scale: .8, rotate: -6, duration: .35, ease: "power2.out" })
    .to(el, { x: dx, y: dy, scale: .12, rotate: 0, opacity: .9, duration: .45, ease: "power3.in" });
}
