"use client";
import Link from "next/link"; import { useRouter } from "next/navigation"; import { useEffect, useState } from "react"; import { browserClient } from "@/lib/supabase/client";
const friendly = (m: string) => /already registered|already exists/i.test(m) ? "This email already has an account. Try signing in instead."
  : /password.*(short|weak|length)/i.test(m) ? "Use a stronger password of at least 8 characters."
  : /rate limit|too many/i.test(m) ? "Too many attempts. Wait a few minutes and try again."
  : /email.*invalid|validate email/i.test(m) ? "Enter a valid email address."
  : m;
export default function Register() {
  const sb = browserClient(); const router = useRouter();
  const [f, setF] = useState({ name: "", email: "", pw: "", confirm: "" });
  const [err, setErr] = useState(""); const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false); const [sent, setSent] = useState(false); const [resentIn, setResentIn] = useState(0);
  const redirectTo = () => `${location.origin}/auth/callback?next=/account`;
  useEffect(() => { if (resentIn <= 0) return; const t = setTimeout(() => setResentIn((n) => Math.max(0, n - 1)), 1000); return () => clearTimeout(t); }, [resentIn]);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); if (!sb) return; setErr(""); setInfo("");
    const name = f.name.trim(), email = f.email.trim();
    if (name.length < 2) return setErr("Enter your name.");
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr("Enter a valid email address.");
    if (f.pw.length < 8) return setErr("Use a password of at least 8 characters.");
    if (f.pw !== f.confirm) return setErr("The passwords don’t match.");
    setBusy(true);
    const { data, error } = await sb.auth.signUp({ email, password: f.pw, options: { data: { name }, emailRedirectTo: redirectTo() } });
    setBusy(false);
    if (error) return setErr(friendly(error.message));
    if (data.session) { router.push("/account"); router.refresh(); } // email confirmation is off: account is live immediately
    else { setSent(true); setResentIn(60); }                          // confirmation email sent; account is created on click
  };
  const resend = async () => {
    if (!sb || resentIn > 0) return; setErr(""); setInfo(""); setBusy(true);
    const { error } = await sb.auth.resend({ type: "signup", email: f.email.trim(), options: { emailRedirectTo: redirectTo() } });
    setBusy(false);
    if (error) setErr(friendly(error.message)); else { setInfo("Confirmation email sent again."); setResentIn(60); }
  };
  if (sent) return <div className="wrap py-14"><p className="t-micro text-fog">Account</p><h1 className="t-xl mt-2">Check your email</h1>
    <p className="mt-4 max-w-md text-sm text-fog">We sent a confirmation link to <strong className="text-ink">{f.email}</strong>. Open it to activate your Maison Aurelle account and sign in automatically. If it doesn’t arrive, check spam or try resending.</p>
    {info && <p role="status" className="t-micro mt-4 text-ink">{info}</p>}{err && <p role="alert" className="t-micro mt-4 text-signal">{err}</p>}
    <div className="mt-8 flex flex-wrap gap-3"><button onClick={resend} disabled={busy || resentIn > 0} className="btn">{resentIn > 0 ? `Resend in ${resentIn}s` : "Resend confirmation"}</button><Link href="/login" className="btn btn-solid">Sign in</Link></div></div>;
  return (<div className="wrap py-14"><p className="t-micro text-fog">Account</p><h1 className="t-xl mt-2">Create an account</h1>
    {!sb ? <p className="mt-6 max-w-md text-sm text-signal" role="alert">Accounts aren’t configured on this server yet. Add the Supabase keys to .env.local (see README).</p> :
    <form onSubmit={submit} className="mt-10 max-w-md space-y-6">{([["name", "Full name", "text", "name"], ["email", "Email", "email", "email"], ["pw", "Password (8+ characters)", "password", "new-password"], ["confirm", "Confirm password", "password", "new-password"]] as const).map(([k, l, t, a]) => <label key={k} className="block"><span className="t-micro text-fog">{l}</span><input className="field" type={t} autoComplete={a} required value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>)}
      {err && <p role="alert" className="t-micro text-signal">{err}</p>}<button className="btn btn-solid w-full" disabled={busy}>{busy ? "Creating…" : "Create account"}</button>
      <p className="text-sm text-fog">Have an account? <Link href="/login" className="ulink text-ink">Sign in</Link></p></form>}</div>);
}
