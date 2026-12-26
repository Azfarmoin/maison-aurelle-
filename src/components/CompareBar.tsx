"use client";
import Link from "next/link"; import { useStore } from "@/lib/store"; import { products } from "@/lib/catalog";
/** Floating tray while 1–3 pieces are marked for comparison. */
export function CompareBar() {
  const { compare, toggleCompare, clearCompare, ready } = useStore(); if (!ready || !compare.length) return null;
  const items = compare.map((id) => products.find((p) => p.id === id)!).filter(Boolean);
  return (<div role="region" aria-label="Compare tray" className="chat-in fixed bottom-20 left-4 z-40 flex max-w-[calc(100vw-8rem)] items-center gap-3 border border-ink bg-paper p-3 shadow-xl md:bottom-6 md:left-6">
    <ul className="flex gap-2">{items.map((p) => <li key={p.id}><button onClick={() => toggleCompare(p.id)} aria-label={`Remove ${p.title} from compare`} className="group relative block h-12 w-10 overflow-hidden bg-chalk" title={`Remove ${p.title}`}>{p.imageUrls?.[0] ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.imageUrls[0]} alt="" className="h-full w-full object-cover" /> : <span className="t-micro grid h-full place-items-center">{p.title[0]}</span>}<span className="absolute inset-0 hidden place-items-center bg-ink/70 text-paper group-hover:grid">×</span></button></li>)}</ul>
    <div className="t-micro"><Link href="/compare" className={`ulink ${items.length < 2 ? "pointer-events-none opacity-40" : ""}`} aria-disabled={items.length < 2}>Compare {items.length}</Link><button onClick={clearCompare} className="ml-3 text-fog hover:text-ink">Clear</button></div></div>);
}
