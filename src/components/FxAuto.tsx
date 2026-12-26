"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
/** Puts the effects from src/app/fx.css onto the live site. Targets cycle through a pool, so neighbouring elements get different effects.
 *  Hover pools avoid elements GSAP transforms; entrance effects play once when the element scrolls into view. Skipped for reduced motion. */
type Rule = { sel: string; pool: string[]; mode: "hover" | "enter" | "stagger" };
const RULES: Rule[] = [
  // hover — text-safe or filter/shadow only, so nothing fights the GSAP transforms
  { sel: "header nav a", mode: "hover", pool: ["text-glow", "track-out", "text-extrude", "nudge-right", "skew-x"] },
  { sel: ".btn", mode: "hover", pool: ["glow", "ring-out", "brighten", "contrast"] },
  { sel: "[data-wipe]", mode: "hover", pool: ["saturate", "contrast", "brighten"] },
  { sel: "footer ul a", mode: "hover", pool: ["overline-sweep", "wake", "text-glow", "track-out", "text-extrude"] },
  { sel: "main a.t-micro", mode: "hover", pool: ["underline-sweep", "overline-sweep", "outline-grow", "wake", "text-glow", "track-out"] },
  { sel: "main aside label, main aside summary, main aside > div > button", mode: "hover", pool: ["fill-left", "fill-up", "fill-diagonal", "inset-flood", "spot-grow", "sheen", "stripes-run", "outline-pull", "nudge-right", "outline-grow"] },
  { sel: "main input:not([type=checkbox]):not([type=radio]):not([type=hidden]), main textarea, main select", mode: "hover", pool: ["outline-grow", "ring-out", "glow"] },
  { sel: ".heart-btn", mode: "hover", pool: ["grow"] },
  { sel: "main [class*=\"border\"][class*=\"px-\"]:not(.btn):not(input):not(select):not(textarea):not(button[aria-pressed=true])", mode: "hover", pool: ["lift", "sink", "tilt-left", "tilt-right", "lean-back", "turn", "swing", "shrink", "grow", "skew-y", "nudge-left"] },
  { sel: "header a[href=\"/\"]", mode: "hover", pool: ["invert"] },
  { sel: "main .line-through", mode: "hover", pool: ["strike-draw"] },
  { sel: ".chat-launch > span:first-child", mode: "hover", pool: ["bob"] },
  { sel: "main hr", mode: "enter", pool: ["stretch-x"] },
  // entrance — role-appropriate: quiet for body copy, bolder for headings and accents
  { sel: "main p.t-micro", mode: "enter", pool: ["clip-right", "slide-left", "slide-right", "drop", "type-on", "zoom-out", "rise", "fade-in"] },
  { sel: "main .t-md", mode: "enter", pool: ["clip-up", "zoom-in", "rise", "skew-in", "tilt-in", "clip-down", "slide-left"] },
  { sel: "main h3, main .t-lg", mode: "enter", pool: ["flip-in-x", "unfold", "rise", "clip-split-y", "swing-in", "door-open", "flip-in-y", "curtain-in", "clip-split-x"] },
  { sel: "main .t-xl:not(.words):not(:has(.wi))", mode: "enter", pool: ["clip-circle", "clip-diamond", "clip-slant", "zoom-in", "drop", "skew-in"] },
  { sel: "main .ital", mode: "enter", pool: ["bounce-in", "elastic-in", "pop-rotate", "squash-drop", "spiral-in", "roll-in", "rotate-in"] },
  { sel: "main form label, main form legend", mode: "enter", pool: ["slide-right", "drop", "skew-in"] },
  { sel: "main p.text-sm, main p.text-fog, main dd", mode: "enter", pool: ["fade-in", "slide-left", "clip-left", "clip-down", "zoom-in"] },
  { sel: "main .tabular-nums, main dt, main summary", mode: "enter", pool: ["clip-split-x", "flip-in-y", "rotate-in", "stretch-y"] },
  { sel: "main span[class*=\"bg-signal\"]", mode: "enter", pool: ["pop-rotate", "roll-in", "zoom-in"] },
  { sel: "main details", mode: "enter", pool: ["unfold", "tilt-in"] },
  { sel: "main ul.grid, main ol", mode: "stagger", pool: ["cascade-rise", "cascade-zoom", "cascade-left", "cascade-right"] },
  { sel: "footer ul", mode: "stagger", pool: ["cascade-left", "cascade-rise", "cascade-zoom", "cascade-right"] },
];
const SKIP = "header,[role=dialog],aside,#chat,[data-chat],.curtain3,[data-no-fx]";
export function FxAuto() {
  const path = usePathname();
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const counters = new Map<string, number>(); const ios: IntersectionObserver[] = [];
    const pending = new Set<HTMLElement>(); const fire = (el: HTMLElement) => { pending.delete(el); el.classList.remove("fx-pre", "fx-hold"); el.classList.add("play"); };
    const play = (el: HTMLElement) => { pending.add(el); const io = new IntersectionObserver(([e]) => { if (e.isIntersecting || e.boundingClientRect.bottom < 0) { fire(el); io.disconnect(); } }, { rootMargin: "0px 0px -8% 0px" }); io.observe(el); ios.push(io); };
    let raf = 0; const sweep = () => { raf = 0; pending.forEach((el) => { if (el.getBoundingClientRect().bottom < 0) fire(el); }); };
    const onScrollSweep = () => { if (!raf) raf = requestAnimationFrame(sweep); }; addEventListener("scroll", onScrollSweep, { passive: true });
    const apply = () => RULES.forEach((r) => document.querySelectorAll<HTMLElement>(r.sel).forEach((el) => {
      if (el.dataset.fx || (r.mode !== "hover" && el.closest(SKIP))) return;
      if (r.mode !== "hover" && (el.closest(".reveal-mask") || el.classList.contains("reveal"))) return;
      const i = counters.get(r.sel) ?? 0; counters.set(r.sel, i + 1); const name = r.pool[i % r.pool.length]; el.dataset.fx = name; el.classList.add(`fx-${name}`);
      if (r.mode === "hover") return;
      const bb = el.getBoundingClientRect(); if (bb.width > 0 && bb.top < innerHeight * 0.92 && bb.bottom > 0) { el.classList.add("play"); return; } // already on screen: animate now, never hide
      el.classList.add(r.mode === "enter" ? "fx-pre" : "fx-hold"); play(el);
    }));
    // event feedback effects
    const flash = (el: Element | null, name: string, ms = 1100) => { if (!el) return; const c = `fx-${name}`; el.classList.remove(c, "play"); void (el as HTMLElement).offsetWidth; el.classList.add(c, "play"); setTimeout(() => el.classList.remove(c, "play"), ms); };
    const onClick = (e: MouseEvent) => { const t = e.target as HTMLElement; const q = t.closest?.("button[aria-label*=quantity i]"); if (q) flash(q, "rubber"); const b = t.closest?.(".btn"); if (b) flash(b, "ripple", 1000); };
    const onInvalid = (e: Event) => flash(e.target as Element, "jello", 1100);
    document.addEventListener("click", onClick); document.addEventListener("invalid", onInvalid, true);
    const alerts = new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n instanceof HTMLElement) { const a = n.matches("[role=alert]") ? n : n.querySelector("[role=alert]"); if (a) flash(a, "shake-x", 700); } })));
    alerts.observe(document.body, { childList: true, subtree: true });
    if (document.querySelector("[data-notfound]")) flash(document.querySelector("[data-notfound]"), "glitch", 900);
    const onToast = (e: Event) => { const m = String((e as CustomEvent).detail || ""); if (/saved/i.test(m)) flash(document.querySelector("header a[href=\"/wishlist\"]"), "heartbeat", 1300); else if (/removed/i.test(m)) flash(document.querySelector("header a[href=\"/wishlist\"]"), "shake-y", 700); else if (/compare/i.test(m)) flash(document.querySelector("header a[href=\"/compare\"], header a[href=\"/wishlist\"]"), "wobble", 1100); };
    addEventListener("aurelle-toast", onToast);
    const buy = new MutationObserver(() => { const b = document.querySelector("[data-buy]"); if (b && /added/i.test(b.textContent || "") && !b.classList.contains("fx-tada")) flash(b, "tada", 1100); });
    const bn = document.querySelector("main"); if (bn) buy.observe(bn, { childList: true, subtree: true, characterData: true });
    if (/^\/orders\//.test(location.pathname)) flash(document.querySelector("main h1"), "tada", 1100);
    if (document.querySelector("[data-notfound]")) { const n = document.querySelector("[data-notfound] .ital"); if (n) n.classList.add("fx-gradient-text"); }
    apply(); let t = 0; const mo = new MutationObserver(() => { clearTimeout(t); t = window.setTimeout(apply, 120); }); mo.observe(document.body, { childList: true, subtree: true });
    return () => { removeEventListener("aurelle-toast", onToast); buy.disconnect(); removeEventListener("scroll", onScrollSweep); cancelAnimationFrame(raf); document.removeEventListener("click", onClick); document.removeEventListener("invalid", onInvalid, true); alerts.disconnect(); mo.disconnect(); clearTimeout(t); ios.forEach((i) => i.disconnect()); };
  }, [path]);
  return null;
}
