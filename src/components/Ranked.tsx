"use client";
import Link from "next/link"; import { useState } from "react"; import { Product } from "@/lib/types"; import { fmt } from "@/lib/catalog"; import { Art } from "./Art"; import { Reveal } from "./Reveal";
export function Ranked({ items }: { items: Product[] }) {
  const [k, setK] = useState(0);
  return (<div className="mt-6 grid gap-10 md:grid-cols-[1fr_1fr]">
    <ol>{items.map((p, i) => (<Reveal as="li" key={p.id} delay={i * 70}><Link href={`/product/${p.slug}`} onMouseEnter={() => setK(i)} onFocus={() => setK(i)} data-active={k === i} className="vf group grid grid-cols-[3.2rem_1fr_auto] items-baseline gap-3 border-b rule py-4 md:grid-cols-[5rem_1fr_auto]"><span className={`num text-[clamp(2.4rem,5vw,4.4rem)] transition-colors duration-500 ${k === i ? "text-signal" : "text-fog"}`}>{i + 1}</span><span className="t-lg !font-[inherit] !text-[clamp(1.4rem,2.6vw,2.4rem)] transition-transform duration-500 ease-lux group-data-[active=true]:translate-x-3" style={{ fontVariationSettings: "inherit" }}>{p.title}</span><span className="tabular-nums">{fmt(p.basePrice)}</span></Link></Reveal>))}</ol>
    <div className="relative max-md:hidden"><Link href={`/product/${items[k].slug}`} data-cursor="View" className="relative block aspect-square overflow-hidden">{items.map((p, i) => <div key={p.id} className={`absolute inset-0 transition-[clip-path] duration-[1100ms] ease-lux ${i === k ? "z-10 [clip-path:inset(0)]" : "[clip-path:inset(100%_0_0_0)]"}`}><Art p={p} ratio="1 / 1" /></div>)}</Link></div>
  </div>);
}
