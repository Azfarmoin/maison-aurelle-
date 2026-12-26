import { notFound } from "next/navigation"; import type { Metadata } from "next"; import { getProduct, similar, complementary, alternativePricePoints, products, fmt } from "@/lib/catalog";
import { Pdp } from "@/components/Pdp"; import { Rail, RecentlyViewed } from "@/components/Rail"; import { ProductCard } from "@/components/ProductCard"; import { Reveal } from "@/components/Reveal";
export function generateStaticParams() { return products.map((p) => ({ slug: p.slug })); }
export function generateMetadata({ params }: { params: { slug: string } }): Metadata { const p = getProduct(params.slug); return p ? { title: p.seo.title.replace(" | Maison Aurelle", ""), description: p.seo.description, alternates: { canonical: `/product/${p.slug}` }, openGraph: { title: p.title, description: p.seo.description, type: "website", images: p.imageUrls?.length ? [p.imageUrls[0]] : undefined } } : {}; }
export default function Page({ params }: { params: { slug: string } }) {
  const p = getProduct(params.slug); if (!p) return notFound();
  const comp = complementary(p, 3), sim = similar(p), alt = alternativePricePoints(p);
  const total = [p, ...comp].reduce((s, x) => s + x.basePrice, 0);
  return (<Pdp p={p}>
    {comp.length > 0 && <section className="mt-28 md:mt-40" aria-label="Complementary"><Reveal><div className="mb-8 border-t border-ink pt-4"><p className="t-micro text-fog">{p.categoryId.startsWith("women") ? "Complete the look" : "Often chosen together"}</p><h2 className="t-xl mt-2">{[p, ...comp].length} pieces, {fmt(total)}</h2></div></Reveal><div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">{[p, ...comp].map((x, i) => <Reveal key={x.id} delay={i * 80}><ProductCard p={x} compact /></Reveal>)}</div></section>}
    <Rail eyebrow="Same department, closest in price" title="Similar pieces" items={sim} width={260} ratio="3 / 4" />
    <Rail eyebrow="Other price points" title="You may also consider" items={alt} width={260} ratio="3 / 4" />
    <RecentlyViewed exclude={p.id} />
  </Pdp>);
}
