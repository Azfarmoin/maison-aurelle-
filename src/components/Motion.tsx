"use client";
import { ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react"; import { usePathname } from "next/navigation";
import Lenis from "lenis"; import { gsap, ScrollTrigger, setupGsap, reduced, finePointer } from "@/lib/motion";

declare global { interface Window { __lenis?: Lenis | null } }

/** Smooth scroll, route progress, magnetic buttons, custom cursor, header velocity. Everything is skipped under reduced motion / touch where noted. */
export function MotionProvider({ children }: { children: ReactNode }) {
  const path = usePathname(); const bar = useRef<HTMLDivElement>(null); const cursor = useRef<HTMLDivElement>(null); const label = useRef<HTMLSpanElement>(null); const prog = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { setupGsap(); }, []);
  useEffect(() => {
    setupGsap(); const rm = reduced(); let lenis: Lenis | null = null;
    if (!rm) {
      lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 1, smoothWheel: true }); window.__lenis = lenis;
      lenis.on("scroll", ScrollTrigger.update); const tick = (t: number) => lenis!.raf(t * 1000); gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
      var cleanupTick = () => gsap.ticker.remove(tick);
    }
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    // header: hide on scroll down, reveal on scroll up
    const header = document.querySelector("header") as HTMLElement | null; let last = 0;
    const onScroll = () => { const y = scrollY; if (header) { const hide = y > last && y > 240 && !document.body.style.overflow; header.style.transform = hide ? "translateY(-100%)" : "none"; } last = y; };
    addEventListener("scroll", onScroll, { passive: true });
    // progress bar on internal link clicks
    const click = (e: MouseEvent) => { const a = (e.target as HTMLElement).closest("a"); if (!a || !a.getAttribute("href")?.startsWith("/") || a.target || e.metaKey || e.ctrlKey) return; if (a.getAttribute("href") === location.pathname) return;
      if (bar.current && !rm) { gsap.killTweensOf(bar.current); gsap.set(bar.current, { scaleX: 0, opacity: 1 }); gsap.to(bar.current, { scaleX: .8, duration: 1.4, ease: "power2.out" }); } };
    document.addEventListener("click", click);
    // magnetic buttons
    const mover = (e: PointerEvent) => { if (e.pointerType !== "mouse" || rm) return; const b = (e.target as HTMLElement).closest?.(".btn") as HTMLElement | null; if (!b) return; const r = b.getBoundingClientRect(); gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * .18, y: (e.clientY - r.top - r.height / 2) * .28, duration: .5, ease: "power3.out", overwrite: "auto" }); };
    const leaver = (e: PointerEvent) => { const b = (e.target as HTMLElement).closest?.(".btn") as HTMLElement | null; if (b) gsap.to(b, { x: 0, y: 0, duration: .8, ease: "elastic.out(1,.4)", overwrite: "auto" }); };
    document.addEventListener("pointermove", mover); document.addEventListener("pointerout", leaver);
    // v40: text scramble on nav-link hover (fine pointers, text-only links)
    const GL = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"; const scr = new WeakMap<HTMLElement, number>();
    const scramble = (e: PointerEvent) => { if (e.pointerType !== "mouse" || rm) return; const a = (e.target as HTMLElement).closest?.("header nav a, footer ul a") as HTMLElement | null; if (!a || scr.has(a) || a.childElementCount || a.childNodes.length !== 1) return; const orig = a.textContent || ""; if (orig.length < 3 || orig.length > 24) return; const t0 = performance.now();
      const step = (now: number) => { const k = Math.min(1, (now - t0) / 420); a.textContent = orig.split("").map((c, i) => c === " " || i < k * orig.length ? c : GL[(Math.random() * 26) | 0]).join(""); if (k < 1) scr.set(a, requestAnimationFrame(step)); else { a.textContent = orig; scr.delete(a); } }; scr.set(a, requestAnimationFrame(step)); };
    document.addEventListener("pointerover", scramble);
    // v40: scroll-speed skew on product cards (visible ones only)
    const vis = new Set<HTMLElement>(); const io = new IntersectionObserver((es) => es.forEach((en) => { const el = en.target as HTMLElement; if (en.isIntersecting) vis.add(el); else { vis.delete(el); el.style.transform = ""; } }), { rootMargin: "100px" });
    const watch = () => document.querySelectorAll<HTMLElement>(".skew-card").forEach((el) => io.observe(el)); watch(); const mo = new MutationObserver(watch); mo.observe(document.body, { childList: true, subtree: true });
    let ly = scrollY, sk = 0; const skewTick = (_t?: number, dt = 16.7) => { const y = scrollY; const v = (y - ly) * (16.7 / Math.max(dt, 8)); ly = y; const target = rm ? 0 : Math.max(-3, Math.min(3, v * 0.09)); sk += (target - sk) * (1 - Math.exp(-dt / 120)); if (Math.abs(sk) < 0.01) { if (sk !== 0) { sk = 0; vis.forEach((el) => (el.style.transform = "")); } return; } vis.forEach((el) => (el.style.transform = `skewY(${sk.toFixed(3)}deg)`)); };
    gsap.ticker.add(skewTick);
    // cursor
    let cleanCursor = () => {};
    if (finePointer() && !rm && cursor.current) {
      const c = cursor.current; const xTo = gsap.quickTo(c, "x", { duration: .45, ease: "power3" }), yTo = gsap.quickTo(c, "y", { duration: .45, ease: "power3" });
      const move = (e: PointerEvent) => { xTo(e.clientX); yTo(e.clientY); const t = (e.target as HTMLElement).closest?.("[data-cursor]") as HTMLElement | null; const txt = t?.dataset.cursor;
        if (txt) { if (label.current) label.current.textContent = txt; gsap.to(c.firstElementChild, { scale: 1, opacity: 1, duration: .45, ease: "expo.out", overwrite: "auto" }); } else gsap.to(c.firstElementChild, { scale: .2, opacity: 0, duration: .3, overwrite: "auto" }); };
      document.addEventListener("pointermove", move); cleanCursor = () => document.removeEventListener("pointermove", move);
    }
    return () => { document.removeEventListener("pointerover", scramble); gsap.ticker.remove(skewTick); io.disconnect(); mo.disconnect(); lenis?.destroy(); window.__lenis = null; cleanupTick?.(); removeEventListener("scroll", onScroll); document.removeEventListener("click", click); document.removeEventListener("pointermove", mover); document.removeEventListener("pointerout", leaver); cleanCursor(); };
  }, []);
  useEffect(() => { // route change: top, finish bar, refresh triggers
    window.__lenis?.scrollTo(0, { immediate: true }); const header = document.querySelector("header") as HTMLElement | null; if (header) header.style.transform = "none";
    if (bar.current) { gsap.to(bar.current, { scaleX: 1, duration: .25, onComplete: () => { gsap.to(bar.current, { opacity: 0, duration: .4 }); } }); }
    const t = setTimeout(() => ScrollTrigger.refresh(), 350);
    // scenes: reading-progress hairline + (card rise removed: the Art wipe reveal is enough)
    const hdr = document.querySelector<HTMLElement>(".site-hdr"); let ly = scrollY;
    const onS = () => { if (reduced()) return; const y = scrollY, d = y - ly; if (Math.abs(d) < 6) return; ly = y; hdr?.classList.toggle("hdr-hide", d > 0 && y > 480 && !hdr.matches(":focus-within, :hover")); };
    addEventListener("scroll", onS, { passive: true });
    const ctx = gsap.context(() => {
      if (reduced()) return;
      // page tone: the canvas warms/cools slightly as dark editorial sections pass through the viewport
      gsap.utils.toArray<HTMLElement>(".on-dark").forEach((sec) => ScrollTrigger.create({ trigger: sec, start: "top 70%", end: "bottom 30%", onToggle: (st) => document.documentElement.classList.toggle("tone-dark", st.isActive) }));
      // hairlines draw in; header tucks away while reading down and returns on the way up (transform only)
      gsap.utils.toArray<HTMLElement>("[data-draw]").forEach((el) => ScrollTrigger.create({ trigger: el, start: "top 98%", once: true, onEnter: () => el.classList.add("drawn") }));
      if (prog.current) gsap.fromTo(prog.current, { scaleX: 0 }, { scaleX: 1, ease: "none", scrollTrigger: { trigger: document.documentElement, start: "top top", end: "bottom bottom", scrub: .3 } });
    });
    return () => { clearTimeout(t); ctx.revert(); document.querySelector(".site-hdr")?.classList.remove("hdr-hide"); removeEventListener("scroll", onS); };
  }, [path]);
  return (<>{children}
    <div ref={prog} className="pointer-events-none fixed inset-x-0 bottom-0 z-[115] h-[2px] origin-left scale-x-0 bg-ink/70" aria-hidden />
    <div ref={bar} className="pointer-events-none fixed inset-x-0 top-0 z-[120] h-[2px] origin-left scale-x-0 bg-signal" aria-hidden />
    <div ref={cursor} className="pointer-events-none fixed left-0 top-0 z-[110] hidden [@media(hover:hover)_and_(pointer:fine)]:block" aria-hidden><div className="-ml-11 -mt-11 grid h-[88px] w-[88px] scale-[.2] place-items-center rounded-full bg-ink text-paper opacity-0"><span ref={label} className="t-micro" /></div></div></>);
}

/** Splits text into masked words that rise in. "*word*" → italic accent, "|" → line break. */
export function Words({ text, className = "", as: Tag = "span", delay = 0, step = 45 }: { text: string; className?: string; as?: "span" | "h1" | "h2" | "h3" | "p"; delay?: number; step?: number }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => { const el = ref.current; if (!el) return; const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add("in"); io.disconnect(); } }, { rootMargin: "0px 0px -10% 0px" }); io.observe(el); return () => io.disconnect(); }, []);
  let n = 0; const T = Tag as "span";
  const parts = text.split("|").map((line, li, arr) => (<span key={li}>{line.split(/(\*[^*]+\*|\s+)/).filter(Boolean).map((w, i) => /^\s+$/.test(w) ? " " : (<span key={i} className="w"><span className={`wi ${w.startsWith("*") ? "ital" : ""}`} style={{ "--i": n++ } as React.CSSProperties}>{w.replace(/\*/g, "")}</span></span>))}{li < arr.length - 1 && <br />}</span>));
  return <T ref={ref as never} className={`words ${className}`} style={{ "--wd": `${delay}ms`, "--ws": `${step}ms` } as React.CSSProperties}><span className="sr-only">{text.replace(/[|*]/g, " ")}</span><span aria-hidden>{parts}</span></T>;
}

export function CountUp({ to, className = "" }: { to: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => { const el = ref.current; if (!el) return; setupGsap(); if (reduced()) { el.textContent = String(to); return; } const o = { v: 0 };
    const st = ScrollTrigger.create({ trigger: el, start: "top 90%", once: true, onEnter: () => gsap.to(o, { v: to, duration: 2.2, ease: "expo.out", onUpdate: () => { el.textContent = String(Math.round(o.v)); } }) }); el.textContent = "0"; return () => st.kill(); }, [to]);
  return <span ref={ref} className={`tabular-nums ${className}`}>{to}</span>;
}

/** Scroll-linked vertical drift. speed in px at each end of the viewport pass. */
export function Parallax({ children, speed = 40, className = "", rotate = 0 }: { children: ReactNode; speed?: number; className?: string; rotate?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = ref.current; if (!el || reduced()) return; setupGsap(); const tw = gsap.fromTo(el, { y: speed, rotate: -rotate }, { y: -speed, rotate, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: .6 } }); return () => { tw.scrollTrigger?.kill(); tw.kill(); }; }, [speed, rotate]);
  return <div ref={ref} className={className} style={{ willChange: "transform" }}>{children}</div>;
}

/** A statement whose words fill from faint to ink as you scroll through it. */
export function Statement({ text, className = "" }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => { const el = ref.current; if (!el) return; const ws = el.querySelectorAll(".sw"); if (reduced()) { gsap.set(ws, { opacity: 1 }); return; } setupGsap();
    const tl = gsap.fromTo(ws, { opacity: .5 }, { opacity: 1, stagger: .12, ease: "none", scrollTrigger: { trigger: el, start: "top 82%", end: "bottom 45%", scrub: true } }); return () => { tl.scrollTrigger?.kill(); tl.kill(); }; }, []);
  return <p ref={ref} className={className}><span className="sr-only">{text}</span><span aria-hidden>{text.split(" ").map((w, i) => <span key={i} className="sw inline-block" style={{ marginRight: ".26em" }}>{w}</span>)}</span></p>;
}

/** Endless line of departments; scroll velocity speeds it up and skews it. */
export function Ticker({ items }: { items: { label: string; n: number }[] }) {
  const ref = useRef<HTMLDivElement>(null); const skew = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = ref.current; if (!el) return; setupGsap(); if (reduced()) return; let x = 0; let vel = 0; const half = () => el.scrollWidth / 2;
    const st = ScrollTrigger.create({ onUpdate: (s) => { vel = s.getVelocity(); } });
    const tick = (_: number, dt: number) => { const boost = Math.min(Math.abs(vel) / 400, 14); x -= (0.05 + boost * .06) * dt; if (x <= -half()) x += half(); gsap.set(el, { x }); const sk = gsap.utils.clamp(-8, 8, vel / -250); gsap.to(skew.current, { skewX: sk, duration: .4, overwrite: "auto" }); vel *= .9; };
    gsap.ticker.add(tick); return () => { gsap.ticker.remove(tick); st.kill(); }; }, []);
  const row = items.concat(items).concat(items).concat(items);
  return (<div className="overflow-hidden border-y border-ink py-5 md:py-7" aria-hidden><div ref={skew}><div ref={ref} className="flex w-max whitespace-nowrap">{[0, 1].map((k) => <div key={k} className="flex">{row.map((it, i) => <span key={i} className="t-xl !text-[clamp(2.4rem,7vw,6.5rem)] mr-10 flex items-baseline gap-4 md:mr-16">{it.label}<sup className="t-micro text-signal">{it.n}</sup><i className="ml-6 inline-block h-2 w-2 rounded-full bg-ink md:ml-10" /></span>)}</div>)}</div></div></div>);
}

/** Full-bleed image that slowly zooms out and drifts as its frame scrolls through the viewport. */
export function ScrubImg({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => { const el = ref.current; if (!el || reduced()) return; setupGsap(); const tw = gsap.fromTo(el, { scale: 1.28, yPercent: -7 }, { scale: 1.02, yPercent: 7, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } }); return () => { tw.scrollTrigger?.kill(); tw.kill(); }; }, []);
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={ref} src={src} alt={alt} className={className} loading="lazy" style={{ willChange: "transform" }} />;
}
