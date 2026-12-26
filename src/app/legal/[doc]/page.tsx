import { notFound } from "next/navigation"; import type { Metadata } from "next";
const DOCS: Record<string, { title: string; body: string[] }> = {
  privacy: { title: "Privacy", body: ["Maison Aurelle is a fictional prototype. Do not enter real personal or payment details.", "If you create an account we store your email, name, saved addresses, cart, wishlist and demo orders in Supabase. Reviews you post are public alongside your first name.", "We take no payments. Your browser stores cart, wishlist, compare and currency choices locally.", "Template text only: replace with a reviewed policy before any real launch."] },
  terms: { title: "Terms", body: ["This site is a design and engineering prototype of a fictional brand. Orders are demonstrations: nothing is charged, shipped or delivered.", "Product images are labelled illustrations, and prices, specifications and delivery times are placeholders.", "Template text only: replace with reviewed terms before any real launch."] },
  "shipping-returns": { title: "Shipping and returns", body: ["Demo rules built into the prototype: standard shipping is free over $500 (else $20), express is $45.", "An order can be cancelled while it is received or preparing. After delivery, request a return from the order page; staff approve or reject it.", "No real goods move. Template text only."] },
};
export const dynamicParams = false;
export function generateStaticParams() { return Object.keys(DOCS).map((doc) => ({ doc })); }
export function generateMetadata({ params }: { params: { doc: string } }): Metadata { return { title: DOCS[params.doc]?.title ?? "Legal" }; }
export default function Legal({ params }: { params: { doc: string } }) { const d = DOCS[params.doc]; if (!d) notFound();
  return (<div className="wrap py-14"><p className="t-micro text-fog">Prototype notice</p><h1 className="t-xl mt-2">{d.title}</h1><div className="mt-8 max-w-prose space-y-4 text-sm leading-relaxed">{d.body.map((t, i) => <p key={i}>{t}</p>)}</div></div>); }
