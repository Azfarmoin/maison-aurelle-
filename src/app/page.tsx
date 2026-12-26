import Link from "next/link";
import { topLevel, bestsellers, newArrivals, trending, premium, inCollection, inCategory, collections, brands, categories, products, fmt } from "@/lib/catalog";
import { Showcase } from "@/components/Showcase";
import { Rail, RecentlyViewed } from "@/components/Rail"; import { Words, CountUp, Parallax, Statement, ScrubImg } from "@/components/Motion"; import { Ranked } from "@/components/Ranked"; import { ProductCard } from "@/components/ProductCard"; import { Reveal } from "@/components/Reveal"; import { Hero } from "@/components/Hero"; import { Art } from "@/components/Art";

const top = (id: string, n: number) => inCategory(id).sort((a, b) => (+!!b.imageUrls - +!!a.imageUrls) || b.sales - a.sales).slice(0, n);
export default function Home() {
  const tops = topLevel(); const winter = inCollection("winter-26").sort((a, b) => (+!!b.imageUrls - +!!a.imageUrls) || b.sales - a.sales);
  const heroItems = tops.map((c) => ({ cat: c, product: top(c.id, 1)[0], count: inCategory(c.id).length }));
  const bags = top("bags", 3), homeP = top("home", 2), beauty = top("beauty", 2), tech = top("tech", 1)[0], best = bestsellers(5);
  const brandStats = brands.map((b) => ({ b, n: products.filter((p) => p.brandId === b.id).length }));
  return (<>
    <Hero items={heroItems} total={products.length} />

    {/* 01 — facts, not claims: data-driven numerals */}
    <section className="wrap mt-24 grid grid-cols-3 border-y border-ink md:mt-32" aria-label="The range in numbers">
      {[[products.length, "pieces in the range"], [tops.length, "departments"], [brands.length, "makers & labels"]].map(([n, l], i) => (
        <Reveal key={l as string} delay={i * 100} className="border-r rule py-6 pl-0 pr-4 last:border-0 md:pl-6 md:first:pl-0"><p className="num text-[clamp(3.5rem,11vw,10rem)]"><CountUp to={n as number} /></p><p className="t-micro mt-3 text-fog">{l}</p></Reveal>))}
    </section>

    <div className="mt-24 md:mt-32"><Showcase items={heroItems.map((h) => ({ name: h.cat.name, slug: h.cat.slug, count: h.count, product: h.product }))} /></div>

    <section className="wrap mt-24 grid gap-6 md:mt-40 md:grid-cols-12" aria-label="Statement"><p className="t-micro text-fog md:col-span-3">The standard</p>
      <Statement className="t-xl md:col-span-9 !leading-[1.04] !text-[clamp(2rem,4.6vw,4.4rem)]" text="Every piece here is described by what it is made of, how large it is and what it costs. Nothing is added that is not true." /></section>

    <Rail index="02" eyebrow="Just in" title="New arrivals" items={newArrivals(10)} ratio="3 / 4" />

    {/* 03 — seasonal campaign: full-bleed, staggered */}
    <section className="on-dark mt-28 bg-moss text-paper md:mt-40" aria-label="Winter 2026">
      <div className="wrap grid gap-12 py-20 md:grid-cols-[5fr_7fr] md:py-32">
        <Reveal className="flex flex-col justify-between"><div><p className="t-micro text-paper/70">03 — Campaign</p><h2 className="t-mega mt-6 !text-[clamp(3.4rem,9vw,8.5rem)]"><Words text="Winter|*2026*" step={110} /></h2></div>
          <div className="mt-10"><p className="max-w-xs text-paper/70">{collections[0].blurb} {winter.length} pieces, from {fmt(Math.min(...winter.map((p) => p.basePrice)))}.</p><Link href="/collection/winter-26" className="btn mt-6 border-paper hover:bg-paper hover:text-ink">View the collection</Link></div></Reveal>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">{winter.slice(0, 3).map((p, i) => <div key={p.id} className={i === 1 ? "md:mt-16" : i === 2 ? "max-md:hidden md:mt-32" : ""}><Parallax speed={[26, -34, 54][i]}><Reveal mask delay={i * 140}><ProductCard p={p} ratio="3 / 4" compact /></Reveal></Parallax></div>)}</div>
      </div>
    </section>

    {/* 04 — leather: asymmetric editorial */}
    <section className="wrap mt-28 grid gap-6 md:mt-40 md:grid-cols-12" aria-label="Bags">
      <Reveal className="md:col-span-3"><p className="t-micro text-fog">04 — Leather</p><h2 className="t-xl mt-3"><Words text="Bags,|by the *measure*" /></h2><p className="mt-4 max-w-[28ch] text-fog">Every bag lists leather, hardware and dimensions to the centimetre. Compare before you choose.</p><Link href="/c/bags" className="btn mt-6">Shop bags</Link></Reveal>
      <div className="md:col-span-5 md:mt-24"><Parallax speed={22}><Reveal mask delay={100}><ProductCard p={bags[0]} ratio="4 / 5" /></Reveal></Parallax></div>
      <div className="grid grid-cols-2 gap-4 md:col-span-4 md:grid-cols-1 md:gap-10">{bags.slice(1).map((p, i) => <Parallax key={p.id} speed={[-26, 30][i]}><Reveal mask delay={200 + i * 100}><ProductCard p={p} ratio="1 / 1" compact /></Reveal></Parallax>)}</div>
    </section>

    {/* 05 — ranked, typographic */}
    <section className="wrap mt-28 md:mt-40" aria-label="Bestsellers">
      <Reveal><div className="border-t border-ink pt-4"><p className="t-micro text-fog"><span className="mr-3 text-ink">05</span>Most chosen, ranked by units sold</p></div></Reveal>
      <Ranked items={best} />
    </section>

    {/* 06 — home: landscape pair, offset */}
    <section className="wrap mt-28 md:mt-40" aria-label="Home">
      <Reveal className="mb-8 flex items-end justify-between"><h2 className="t-xl"><span className="t-micro mb-3 block text-fog">06 — Home</span><Words text="Rooms that *stay*" /></h2><Link href="/c/home" className="t-micro ulink hidden md:block">Shop all home →</Link></Reveal>
      <div className="grid gap-6 md:grid-cols-[7fr_5fr]">{homeP.map((p, i) => <div key={p.id} className={i ? "md:mt-24" : ""}><Parallax speed={i ? 36 : 14}><Reveal mask delay={i * 140}><ProductCard p={p} ratio={i ? "1 / 1" : "4 / 3"} /></Reveal></Parallax></div>)}</div>
    </section>

    {/* editorial band: real room photography */}
    <section className="mt-24 md:mt-32" aria-label="Dining"><Reveal mask><div className="relative h-[70svh] min-h-[420px] w-full overflow-hidden"><ScrubImg src="/images/editorial/dining-room.jpg" alt="A dining room with a dark timber table, woven-seat chairs and linen table runner in morning light" className="absolute inset-0 h-full w-full object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-ink/55 via-transparent to-transparent" /><div className="wrap absolute inset-x-0 bottom-0 pb-8 text-paper md:pb-12"><p className="t-micro opacity-80">Home</p><p className="t-xl !text-[clamp(2rem,5vw,4.6rem)] max-w-[18ch]">Set for the table.</p><Link href="/c/home/furniture" className="btn mt-5 border-paper hover:bg-paper hover:text-ink">Shop furniture</Link></div></div></Reveal></section>

    {/* 07 — makers index */}
    <section className="wrap mt-28 md:mt-40" aria-label="Makers"><Reveal><div className="border-t border-ink pt-4"><p className="t-micro text-fog"><span className="mr-3 text-ink">07</span>The makers</p></div></Reveal>
      <ul className="mt-4">{brandStats.map(({ b, n }, i) => <Reveal as="li" key={b.id} delay={i * 60}><Link href={`/search?q=${encodeURIComponent(b.name)}`} className="group grid grid-cols-[1fr_auto] items-baseline gap-6 border-b rule py-5 md:grid-cols-[1.4fr_2fr_auto]"><span className="vf t-xl !text-[clamp(2rem,5vw,4.6rem)]">{b.name}</span><span className="hidden text-fog md:block">{b.story}</span><span className="t-micro text-fog">{n} pieces →</span></Link></Reveal>)}</ul></section>

    <Rail index="08" eyebrow="Views relative to sales" title="Trending" items={trending(8)} width={260} ratio="3 / 4" />

    {/* 09 — beauty + tech use their own category surfaces */}
    <section className="wrap mt-28 grid gap-4 md:mt-40 md:grid-cols-2" aria-label="Beauty and tech">
      <Reveal className="p-6 md:p-10" ><div className="-m-6 p-6 md:-m-10 md:p-10" style={{ background: categories.find((c) => c.id === "beauty")!.theme.bg }}><p className="t-micro text-fog">09 — Beauty</p><h3 className="t-xl mb-8 mt-2"><Words text="Ingredients,|in full" /></h3><div className="grid grid-cols-2 gap-4">{beauty.map((p) => <ProductCard key={p.id} p={p} compact />)}</div><Link href="/c/beauty" className="btn mt-8">Shop beauty</Link></div></Reveal>
      <Reveal delay={120}><div className="h-full bg-[#0f1318] p-6 text-paper md:p-10"><p className="t-micro text-[#8ea0ff]">10 — Tech</p><h3 className="t-xl mb-8 mt-2"><Words text="Specifications,|*stated*" /></h3><div className="max-w-[340px]"><ProductCard p={tech} compact /></div><Link href="/c/tech" className="btn mt-8 border-paper hover:bg-paper hover:text-ink">Shop tech</Link></div></Reveal>
    </section>

    {/* 11 — typography-led cards */}
    <section className="wrap mt-28 md:mt-40" aria-label="Premium selection"><Reveal><div className="mb-6 border-t border-ink pt-4"><p className="t-micro text-fog"><span className="mr-3 text-ink">11</span>The upper end</p></div></Reveal>
      <div className="grid gap-x-8 gap-y-2 sm:grid-cols-2 lg:grid-cols-4">{premium(4).map((p, i) => <Reveal key={p.id} delay={i * 80}><ProductCard p={p} variant="type" /></Reveal>)}</div></section>

    <RecentlyViewed />
  </>);
}
