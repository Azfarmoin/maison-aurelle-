"use client";
import { useEffect, useRef, ReactNode } from "react";
export function Reveal({ children, delay = 0, className = "", as: Tag = "div", mask = false }: { mask?: boolean; children: ReactNode; delay?: number; className?: string; as?: "div" | "section" | "li" }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => { const el = ref.current; if (!el) return; const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add("in"); io.disconnect(); } }, { rootMargin: "0px 0px -8% 0px" }); io.observe(el); return () => io.disconnect(); }, []);
  const T = Tag as "div";
  return <T ref={ref as never} className={`${mask ? "reveal-mask" : "reveal"} ${className}`} style={{ "--d": `${delay}ms` } as React.CSSProperties}>{children}</T>;
}
