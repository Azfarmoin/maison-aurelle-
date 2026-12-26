"use client";
import { useEffect, useState } from "react";
let first = true; // the very first page load gets no curtain
export default function Template({ children }: { children: React.ReactNode }) {
  const [curtain, setCurtain] = useState(() => typeof window !== "undefined" && !first && !document.documentElement.dataset.morph && !matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => { first = false; if (!curtain) return; const t = setTimeout(() => setCurtain(false), 1000); return () => clearTimeout(t); }, [curtain]);
  return <><div className="page-in">{children}</div>{curtain && <div className="curtain3" aria-hidden>{[0, 1, 2, 3].map((i) => <i key={i} style={{ "--i": i } as React.CSSProperties} />)}<span>Maison Aurelle</span></div>}</>;
}
