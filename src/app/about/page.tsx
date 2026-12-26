import Link from "next/link"; import { brands, products, categories } from "@/lib/catalog";
export const metadata = { title: "About" };
export default function About() {
  return (<div className="wrap py-14"><p className="t-micro text-fog">About</p><h1 className="t-mega mt-4">A store <em className="ital text-signal">of record.</em></h1>
    <div className="mt-16 grid gap-10 border-t border-ink pt-6 md:grid-cols-12"><p className="t-micro text-fog md:col-span-3">This project</p><div className="space-y-5 text-lg leading-snug md:col-span-6"><p>Maison Aurelle is a fictional house made to demonstrate a multi-category luxury storefront: {products.length} seeded products, {categories.length} departments and {brands.length} makers, all driven from one data model.</p><p>Everything stated about a product is a field in that model: material, dimension, colour, stock, price. Heritage, awards and customer stories are deliberately absent because none exist.</p><p>Product imagery here is typographic and generated from the same fields. Real photography slots in per product and takes over automatically.</p></div></div>
    <div className="mt-16 flex gap-3"><Link href="/" className="btn btn-solid">Explore the range</Link><Link href="/help" className="btn">Help</Link></div></div>);
}
