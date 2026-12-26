"use client";
import { useCallback, useEffect, useState } from "react"; import Link from "next/link"; import { useAuth } from "@/lib/auth";
interface R { id: number; author: string; rating: number; title: string; body: string; created_at: string }
interface Data { reviews: R[]; count: number; average: number; configured: boolean }
const cache = new Map<string, Promise<Data>>();
const fetchReviews = (pid: string, fresh = false): Promise<Data> => { if (fresh) cache.delete(pid); let p = cache.get(pid); if (!p) { p = fetch(`/api/reviews?product=${pid}`).then((r) => r.json()).catch(() => ({ reviews: [], count: 0, average: 0, configured: false })); cache.set(pid, p); } return p; };
const Stars = ({ n }: { n: number }) => <span aria-hidden className="tracking-[.12em]">{"★".repeat(Math.round(n))}<span className="text-ink/20">{"★".repeat(5 - Math.round(n))}</span></span>;
/** Small summary under the price. Real reviews only: it renders nothing when there are none. */
export function ReviewSummary({ productId }: { productId: string }) {
  const [d, setD] = useState<Data | null>(null); useEffect(() => { let on = true; fetchReviews(productId).then((x) => on && setD(x)); return () => { on = false; }; }, [productId]);
  if (!d || !d.count) return null;
  return <a href="#reviews" className="t-micro mt-3 inline-block text-fog hover:text-ink"><Stars n={d.average} /> <span className="sr-only">{d.average} out of 5, </span>{d.average} · {d.count} review{d.count === 1 ? "" : "s"}</a>;
}
export function Reviews({ productId, title }: { productId: string; title: string }) {
  const { user } = useAuth(); const [d, setD] = useState<Data | null>(null); const [rating, setRating] = useState(0); const [t, setT] = useState(""); const [body, setBody] = useState(""); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const load = useCallback((fresh = false) => fetchReviews(productId, fresh).then(setD), [productId]); useEffect(() => { load(); }, [load]);
  const submit = async (e: React.FormEvent) => { e.preventDefault(); if (busy) return; if (!rating) return setMsg({ ok: false, text: "Choose a star rating." }); if (body.trim().length < 10) return setMsg({ ok: false, text: "Please write at least 10 characters." });
    setBusy(true); setMsg(null); try { const r = await fetch("/api/reviews", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ product_id: productId, rating, title: t, body }) }); const j = await r.json().catch(() => ({}));
      if (r.ok) { setMsg({ ok: true, text: "Thank you. Your review is live." }); setRating(0); setT(""); setBody(""); load(true); } else setMsg({ ok: false, text: j.error || "Couldn't save your review." }); } catch { setMsg({ ok: false, text: "Network problem. Please try again." }); } finally { setBusy(false); } };
  return (<section id="reviews" className="mt-16 grid gap-8 border-t rule pt-6 md:grid-cols-12" aria-label="Customer reviews">
    <div className="md:col-span-3"><p className="t-micro text-fog">Customer reviews</p>{d && d.count > 0 && <><p className="num mt-4 text-[5rem] leading-none">{d.average}</p><p className="mt-2 text-lg"><Stars n={d.average} /></p><p className="t-micro mt-2 text-fog">{d.count} review{d.count === 1 ? "" : "s"}</p></>}</div>
    <div className="md:col-span-9">
      {d && d.configured && d.count === 0 && <p className="text-fog">No reviews yet. Reviews come only from customers who ordered this piece.</p>}
      {d && !d.configured && <p className="text-fog">Reviews appear here once the store backend is connected.</p>}
      <ul className="divide-y divide-[color:var(--rule,#d8dad3)]">{d?.reviews.map((r) => <li key={r.id} className="py-5"><p className="flex items-baseline gap-3"><Stars n={r.rating} /><span className="sr-only">{r.rating} out of 5.</span>{r.title && <span className="t-md">{r.title}</span>}</p><p className="mt-2 max-w-[60ch] text-sm">{r.body}</p><p className="t-micro mt-2 text-fog">{r.author} · Verified purchase · {new Date(r.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</p></li>)}</ul>
      {d?.configured && (user ? <form onSubmit={submit} noValidate className="mt-8 max-w-xl space-y-4 border-t border-ink pt-6"><p className="t-micro">Write a review of {title}</p>
        <fieldset><legend className="sr-only">Rating</legend><div className="flex gap-1" role="radiogroup" aria-label="Rating">{[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setRating(n)} className={`text-2xl transition ${n <= rating ? "text-signal" : "text-ink/25 hover:text-ink/60"}`}>★</button>)}</div></fieldset>
        <label className="block"><span className="t-micro text-fog">Title (optional)</span><input className="field" value={t} maxLength={100} onChange={(e) => setT(e.target.value)} /></label>
        <label className="block"><span className="t-micro text-fog">Your review</span><textarea className="field min-h-28" value={body} maxLength={1500} onChange={(e) => setBody(e.target.value)} /></label>
        <button className="btn btn-solid" disabled={busy}>{busy ? "Posting…" : "Post review"}</button>{msg && <p role="alert" className={`t-micro ${msg.ok ? "text-moss" : "text-signal"}`}>{msg.text}</p>}
        <p className="t-micro text-fog">Only customers who ordered this piece can review it.</p></form>
        : <p className="mt-8 border-t border-ink pt-6 text-sm text-fog"><Link href="/login" className="ulink text-ink">Sign in</Link> to review a piece you ordered.</p>)}
    </div></section>);
}
