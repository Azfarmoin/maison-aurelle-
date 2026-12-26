"use client";
import Link from "next/link"; import { useStore } from "@/lib/store"; import { products, attributes, fmt, getBrand } from "@/lib/catalog"; import { Art } from "@/components/Art";
export default function Compare() {
  const { compare, toggleCompare, add, ready } = useStore(); const items = compare.map((id) => products.find((p) => p.id === id)!).filter(Boolean);
  if (!ready) return <div className="wrap py-14"><div className="skel h-24 w-2/3" /></div>;
  if (items.length < 2) return <div className="wrap py-14"><p className="t-micro text-fog">Compare</p><h1 className="t-xl mt-2">Choose two or three pieces</h1><p className="mt-4 max-w-md text-sm text-fog">Use “+ Compare” on any product card to line pieces up side by side.</p><Link href="/" className="btn mt-8">Browse</Link></div>;
  const rows = attributes.filter((a) => items.some((p) => p.attrs[a.key] !== undefined));
  const cols = `minmax(8rem,12rem) repeat(${items.length}, minmax(10rem,1fr))`;
  return (<div className="wrap py-10"><p className="t-micro text-fog">Compare</p><h1 className="t-xl mt-2">Side by side</h1>
    <div className="mt-10 overflow-x-auto" data-lenis-prevent><table className="w-full min-w-[40rem] border-collapse text-left" style={{ tableLayout: "fixed" }}><caption className="sr-only">Comparison of {items.map((p) => p.title).join(", ")}</caption>
      <colgroup><col style={{ width: "12rem" }} />{items.map((p) => <col key={p.id} />)}</colgroup>
      <thead><tr><td />{items.map((p) => <th key={p.id} scope="col" className="pb-6 pr-6 align-top font-normal"><Link href={`/product/${p.slug}`} className="block"><Art p={p} i={0} ratio="4 / 5" colour={p.colors[0]?.hex} noReveal /></Link><p className="t-micro mt-3 text-fog">{getBrand(p.brandId).name}</p><Link href={`/product/${p.slug}`} className="t-md ulink">{p.title}</Link><p className="mt-1 tabular-nums">{fmt(p.basePrice)}</p><div className="mt-3 flex gap-3 t-micro"><button onClick={() => { const v = p.variants.find((x) => x.stock > 0); if (v && p.variants.length === 1) add(p.id, v.sku); else window.location.assign(`/product/${p.slug}`); }} className="ulink">Add to bag</button><button onClick={() => toggleCompare(p.id)} className="text-fog hover:text-ink">Remove</button></div></th>)}</tr></thead>
      <tbody>{rows.map((a) => { const vals = items.map((p) => p.attrs[a.key] === undefined ? "—" : String(p.attrs[a.key])); const diff = new Set(vals).size > 1; return <tr key={a.key} className="border-t rule"><th scope="row" className="py-3 pr-4 align-top t-micro font-normal text-fog">{a.label}</th>{vals.map((v, i) => <td key={i} className={`py-3 pr-6 align-top text-sm ${diff ? "" : "text-fog"}`}>{v}</td>)}</tr>; })}
        <tr className="border-t rule"><th scope="row" className="py-3 pr-4 align-top t-micro font-normal text-fog">Availability</th>{items.map((p) => { const n = p.variants.reduce((s, v) => s + v.stock, 0); return <td key={p.id} className="py-3 pr-6 text-sm">{n === 0 ? "Sold out" : n <= 5 ? `Only ${n} left` : "In stock"}</td>; })}</tr></tbody></table></div>
    <p className="t-micro mt-6 text-fog">Rows in black differ between pieces. Specifications are prototype placeholders.</p></div>);
}
