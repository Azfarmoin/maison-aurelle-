"use client";
import Link from "next/link"; import { useRouter } from "next/navigation"; import { useState } from "react"; import { browserClient } from "@/lib/supabase/client";
export default function Login() {
  const sb = browserClient(); const router = useRouter(); const [email, setEmail] = useState(""); const [pw, setPw] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => { e.preventDefault(); if (!sb) return; setBusy(true); setErr("");
    const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password: pw }); setBusy(false);
    if (error) return setErr(/confirm/i.test(error.message) ? "Please confirm your email first. Check your inbox." : "Email or password is incorrect.");
    router.push("/account"); router.refresh(); };
  return (<div className="wrap py-14"><p className="t-micro text-fog">Account</p><h1 className="t-xl mt-2">Sign in</h1>
    {!sb ? <p className="mt-6 max-w-md text-sm text-signal" role="alert">Accounts aren’t configured on this server yet. Add the Supabase keys to .env.local (see README).</p> :
    <form onSubmit={submit} className="mt-10 max-w-md space-y-6"><label className="block"><span className="t-micro text-fog">Email</span><input className="field" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label className="block"><span className="t-micro text-fog">Password</span><input className="field" type="password" autoComplete="current-password" required value={pw} onChange={(e) => setPw(e.target.value)} /></label>
      {err && <p role="alert" className="t-micro text-signal">{err}</p>}<button className="btn btn-solid w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      <p className="text-sm text-fog"><Link href="/forgot-password" className="ulink text-ink">Forgot password?</Link></p><p className="text-sm text-fog">New here? <Link href="/register" className="ulink text-ink">Create an account</Link></p></form>}</div>);
}
