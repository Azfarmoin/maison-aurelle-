"use client";
import { useState } from "react"; import { useAuth } from "@/lib/auth";
export function NotifyMe({ productId }: { productId: string }) {
  const { user } = useAuth(); const [email, setEmail] = useState(""); const [state, setState] = useState<"idle" | "busy" | "done">("idle"); const [err, setErr] = useState("");
  const go = async (e: React.FormEvent) => { e.preventDefault(); const em = (email || user?.email || "").trim(); if (!/^\S+@\S+\.\S+$/.test(em)) return setErr("Enter a valid email."); setErr(""); setState("busy");
    try { const r = await fetch("/api/alerts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ product_id: productId, email: em }) }); if (r.ok) setState("done"); else { setErr((await r.json().catch(() => ({}))).error || "Couldn't save your alert."); setState("idle"); } } catch { setErr("Network problem."); setState("idle"); } };
  if (state === "done") return <p role="status" className="mt-4 border border-ink/20 p-4 text-sm">Done. We'll note your email for this piece (demo: no email is sent from this prototype).</p>;
  return (<form onSubmit={go} noValidate className="mt-4 border border-ink/20 p-4"><p className="t-micro">Notify me when it's back</p><div className="mt-3 flex gap-2"><label className="sr-only" htmlFor="notify-email">Email</label><input id="notify-email" type="email" defaultValue={user?.email ?? ""} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="field min-w-0 flex-1" /><button className="btn" disabled={state === "busy"}>{state === "busy" ? "Saving…" : "Notify me"}</button></div>{err && <p role="alert" className="t-micro mt-2 text-signal">{err}</p>}</form>);
}
