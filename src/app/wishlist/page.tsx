"use client";
import Link from "next/link"; import { useStore } from "@/lib/store"; import { products } from "@/data/catalog"; import { ProductCard } from "@/components/ProductCard";
export default function Wishlist() {
  const { wishlist } = useStore(); const items = wishlist.map((i) => products.find((p) => p.id === i)!).filter(Boolean);
  return <div className="wrap py-10"><p className="t-micro text-fog">{items.length} saved</p><h1 className="t-xl mt-2">Saved pieces</h1>{items.length === 0 ? <div className="py-16"><p className="t-lg">Nothing saved yet.</p><p className="mt-2 text-fog">Tap the heart on any piece to keep it here.</p><Link href="/" className="btn mt-8">Browse</Link></div> : <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-4 md:gap-x-6">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div>}</div>;
}
