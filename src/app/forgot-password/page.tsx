"use client";
import Link from "next/link"; import { useState } from "react"; import { browserClient } from "@/lib/supabase/client";
export default function Forgot() {
  const sb = browserClient(); const [email, setEmail] = useState(""); const [busy, setBusy] = useState(false); const [done, setDone] = useState(false); const [err, setErr] = useState("");
  const submit = async (e: React.FormEvent) => { e.preventDefault(); if (!sb || busy) return; setBusy(true); setErr("");
    const { error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${location.origin}/reset-password` }); setBusy(false);
    if (error && /rate|too many/i.test(error.message)) return setErr("Too many requests. Please wait a minute and try again."); setDone(true); };
  return (<div className="wrap py-14"><p className="t-micro text-fog">Account</p><h1 className="t-xl mt-2">Reset password</h1>
    {!sb ? <p className="mt-6 max-w-md text-sm text-signal" role="alert">Accounts aren’t configured on this server yet.</p> : done ? <p role="status" className="mt-8 max-w-md text-sm">If an account exists for that address, a reset link is on its way. Check your inbox.</p> :
    <form onSubmit={submit} className="mt-10 max-w-md space-y-6"><label className="block"><span className="t-micro text-fog">Email</span><input className="field" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>{err && <p role="alert" className="t-micro text-signal">{err}</p>}<button className="btn btn-solid w-full" disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button></form>}
    <p className="mt-6 text-sm text-fog"><Link href="/login" className="ulink text-ink">Back to sign in</Link></p></div>);
}
