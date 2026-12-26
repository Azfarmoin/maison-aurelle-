import { notFound } from "next/navigation"; import type { Metadata } from "next"; import { getCategory, inCategory, childrenOf, breadcrumb } from "@/lib/catalog"; import { Listing } from "@/components/Listing";
export function generateMetadata({ params }: { params: { slug: string[] } }): Metadata { const c = getCategory(params.slug.join("/")); return c ? { title: c.name, description: c.intro } : {}; }
export default function Category({ params }: { params: { slug: string[] } }) {
  const c = getCategory(params.slug.join("/")); if (!c) return notFound();
  return <Listing title={c.name} intro={c.intro} products={inCategory(c.id)} subs={childrenOf(c.id)} crumbs={breadcrumb(c)} theme={c.theme} attrKeys={c.attributes} />;
}
