"use client";
import Link from "next/link"; import { useRouter } from "next/navigation"; import { useState } from "react"; import { browserClient } from "@/lib/supabase/client";
export default function Register() {
  const sb = browserClient(); const router = useRouter(); const [f, setF] = useState({ name: "", email: "", pw: "" }); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [sent, setSent] = useState(false);
  const submit = async (e: React.FormEvent) => { e.preventDefault(); if (!sb) return; setErr("");
    if (f.name.trim().length < 2) return setErr("Enter your name."); if (f.pw.length < 8) return setErr("Use a password of at least 8 characters.");
    setBusy(true); const { data, error } = await sb.auth.signUp({ email: f.email.trim(), password: f.pw, options: { data: { name: f.name.trim() }, emailRedirectTo: `${location.origin}/account` } }); setBusy(false);
    if (error) return setErr(error.message);
    if (data.session) { router.push("/account"); router.refresh(); } else setSent(true); }; // no session => email confirmation is enabled
  if (sent) return <div className="wrap py-14"><h1 className="t-xl">Check your email</h1><p className="mt-4 max-w-md text-sm text-fog">We sent a confirmation link to {f.email}. Open it, then sign in. If it doesn’t arrive, check spam, or that this address isn’t already registered.</p><Link href="/login" className="btn mt-8">Sign in</Link></div>;
  return (<div className="wrap py-14"><p className="t-micro text-fog">Account</p><h1 className="t-xl mt-2">Create an account</h1>
    {!sb ? <p className="mt-6 max-w-md text-sm text-signal" role="alert">Accounts aren’t configured on this server yet. Add the Supabase keys to .env.local (see README).</p> :
    <form onSubmit={submit} className="mt-10 max-w-md space-y-6">{([["name", "Full name", "text", "name"], ["email", "Email", "email", "email"], ["pw", "Password (8+ characters)", "password", "new-password"]] as const).map(([k, l, t, a]) => <label key={k} className="block"><span className="t-micro text-fog">{l}</span><input className="field" type={t} autoComplete={a} required value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>)}
      {err && <p role="alert" className="t-micro text-signal">{err}</p>}<button className="btn btn-solid w-full" disabled={busy}>{busy ? "Creating…" : "Create account"}</button>
      <p className="text-sm text-fog">Have an account? <Link href="/login" className="ulink text-ink">Sign in</Link></p></form>}</div>);
}
