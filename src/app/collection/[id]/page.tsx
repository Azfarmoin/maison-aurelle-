import { notFound } from "next/navigation"; import { collections, inCollection } from "@/lib/catalog"; import { Listing } from "@/components/Listing";
export default function Collection({ params }: { params: { id: string } }) {
  const c = collections.find((x) => x.slug === params.id); if (!c) return notFound();
  return <Listing title={c.name} intro={c.blurb} eyebrow={`${c.kind} collection`} products={inCollection(c.id)} crumbs={[]} theme={{ bg: "#1d352d", fg: "#f3f3ef", accent: "#e0583a", ratio: "3/4", layout: "portrait" }} />;
}
