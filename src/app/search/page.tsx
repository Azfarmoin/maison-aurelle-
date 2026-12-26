import { search, popularSearches, topLevel } from "@/lib/catalog"; import { Listing } from "@/components/Listing"; import Link from "next/link";
export default function Search({ searchParams }: { searchParams: { q?: string } }) {
  const q = searchParams.q ?? ""; const r = search(q);
  if (!r.products.length) return <div className="wrap py-24"><p className="t-micro text-fog">Search</p><h1 className="t-xl mt-3">Nothing for “{q}”</h1><p className="mt-4 text-fog">Check the spelling, or start from a department.</p><div className="mt-8 flex flex-wrap gap-3">{topLevel().map((c) => <Link key={c.id} href={`/c/${c.slug}`} className="btn">{c.name}</Link>)}</div><p className="t-micro mb-3 mt-14 text-fog">Popular</p>{popularSearches().map((s) => <Link key={s} href={`/search?q=${encodeURIComponent(s)}`} className="t-lg ulink block w-fit py-1">{s}</Link>)}</div>;
  return <Listing title={`“${q}”`} eyebrow="Search results" intro={r.corrected ? "No exact match — showing the closest." : `${r.products.length} matching pieces.`} products={r.products} crumbs={[]} />;
}
