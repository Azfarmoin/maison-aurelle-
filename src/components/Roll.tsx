"use client";
import { useEffect, useRef, useState } from "react"; import { gsap, reduced } from "@/lib/motion"; import { fmt } from "@/lib/catalog";
/** Rolls a number to its new value (old slides up, new slides in). */
export function Roll({ value }: { value: number }) {
  const [prev, setPrev] = useState<number | null>(null); const last = useRef(value); const [n, setN] = useState(0);
  useEffect(() => { if (last.current !== value) { setPrev(last.current); last.current = value; setN((x) => x + 1); const t = setTimeout(() => setPrev(null), 560); return () => clearTimeout(t); } }, [value]);
  return <span className="roll tabular-nums" aria-hidden>{prev !== null && <span key={"o" + n} className="out">{prev}</span>}<span key={"i" + n} className={n ? "in" : ""}>{value}</span></span>;
}

/** Counts smoothly to a new price when the variant changes. Screen readers get the final value immediately. */
export function PriceTween({ value }: { value: number }) {
  const [shown, setShown] = useState(value); const cur = useRef(value);
  useEffect(() => { if (cur.current === value) return; if (reduced()) { cur.current = value; setShown(value); return; }
    const o = { v: cur.current }; const t = gsap.to(o, { v: value, duration: .7, ease: "expo.out", onUpdate: () => { cur.current = o.v; setShown(Math.round(o.v)); }, onComplete: () => { cur.current = value; setShown(value); } }); return () => { t.kill(); }; }, [value]);
  return <><span className="sr-only">{fmt(value)}</span><span aria-hidden className="tabular-nums">{fmt(shown)}</span></>;
}
