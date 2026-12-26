"use client";
import { useState } from "react"; import { browserClient } from "@/lib/supabase/client"; import { useAuth } from "@/lib/auth";
export function Profile() {
  const sb = browserClient(); const { user, name } = useAuth(); const [n, setN] = useState(name); const [pw, setPw] = useState(""); const [m, setM] = useState<{ ok: boolean; t: string } | null>(null); const [busy, setBusy] = useState(false);
  if (!sb || !user) return null;
  const save = async (e: React.FormEvent) => { e.preventDefault(); if (busy) return; setBusy(true); setM(null);
    if (pw && pw.length < 8) { setBusy(false); return setM({ ok: false, t: "Password needs at least 8 characters." }); }
    const { error } = await sb.auth.updateUser({ data: { name: n.trim().slice(0, 60) }, ...(pw ? { password: pw } : {}) }); setBusy(false); setPw("");
    setM(error ? { ok: false, t: "Couldn’t save changes." } : { ok: true, t: "Saved." }); };
  return (<section aria-label="Profile" className="mt-14"><h2 className="t-lg">Profile</h2><form onSubmit={save} noValidate className="mt-4 max-w-md space-y-4 border-t border-ink pt-4"><label className="block"><span className="t-micro text-fog">Name</span><input className="field" value={n} maxLength={60} onChange={(e) => setN(e.target.value)} /></label><label className="block"><span className="t-micro text-fog">New password (optional)</span><input className="field" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label><button className="btn" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>{m && <p role="status" className={`t-micro ${m.ok ? "text-moss" : "text-signal"}`}>{m.t}</p>}</form></section>);
}
