"use client";
import Link from "next/link"; import { useStore } from "@/lib/store"; import { products, fmt, getBrand } from "@/lib/catalog"; import { Art } from "@/components/Art";
export default function Cart() {
  const { cart, setQty, subtotal, ready } = useStore();
  if (ready && !cart.length) return <div className="wrap py-24"><p className="t-micro text-fog">Bag</p><h1 className="t-mega mt-3">Empty<em className="ital text-signal">.</em></h1><p className="mt-6 max-w-sm text-fog">Nothing here yet. Saved pieces are kept in your wishlist.</p><div className="mt-8 flex gap-3"><Link href="/" className="btn btn-solid">Continue browsing</Link><Link href="/wishlist" className="btn">Saved pieces</Link></div></div>;
  return (<div className="wrap py-10"><h1 className="t-xl">Bag</h1>
    <div className="mt-10 grid gap-12 md:grid-cols-[1.6fr_1fr]">
      <ul className="border-t border-ink">{cart.map((l) => { const p = products.find((x) => x.id === l.productId)!; const v = p.variants.find((x) => x.sku === l.sku)!;
        return <li key={l.sku} className="a-fade grid grid-cols-[96px_1fr_auto] gap-5 border-b rule py-6"><Link href={`/product/${p.slug}`}><Art p={p} ratio="3 / 4" colour={v.color} /></Link>
          <div><p className="t-micro text-fog">{getBrand(p.brandId).name}</p><Link href={`/product/${p.slug}`} className="t-lg ulink">{p.title}</Link><p className="mt-1 text-sm text-fog">{[v.color, v.size, v.material].filter(Boolean).join(" · ")}</p>
            <div className="mt-4 inline-flex items-center border rule"><button aria-label="Decrease quantity" className="h-10 w-10" onClick={() => setQty(l.sku, l.qty - 1)}>−</button><span className="w-10 text-center tabular-nums">{l.qty}</span><button aria-label="Increase quantity" disabled={l.qty >= v.stock} onClick={() => setQty(l.sku, l.qty + 1)} className="h-10 w-10 disabled:opacity-30">+</button></div><button onClick={() => setQty(l.sku, 0)} className="t-micro ulink ml-4">Remove</button>{l.qty >= v.stock && <p className="t-micro mt-2 text-signal">All {v.stock} available are in your bag</p>}</div>
          <p className="tabular-nums">{fmt((v.price ?? p.basePrice) * l.qty)}</p></li>; })}</ul>
      <aside className="h-fit bg-paper p-6 md:sticky md:top-24"><p className="t-micro text-fog">Summary</p><p className="mt-4 flex justify-between"><span>Subtotal</span><span className="tabular-nums">{fmt(subtotal)}</span></p><p className="mt-2 flex justify-between text-fog"><span>Shipping</span><span>At checkout</span></p><p className="t-lg mt-6 flex justify-between border-t border-ink pt-4"><span>Estimated total</span><span className="tabular-nums">{fmt(subtotal)}</span></p><Link href="/checkout" className="btn btn-solid mt-6 w-full">Checkout</Link></aside>
    </div></div>);
}
