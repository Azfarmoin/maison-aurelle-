"use client";
import { useEffect, useRef, useState } from "react";
/** One quiet confirmation at a time. Announced politely to screen readers; transform/opacity only. */
export function Toaster() {
  const [t, setT] = useState<{ id: number; text: string; out?: boolean } | null>(null); const timer = useRef<ReturnType<typeof setTimeout>>(); const id = useRef(0);
  useEffect(() => { const on = (e: Event) => { const text = String((e as CustomEvent).detail || ""); if (!text) return; const n = ++id.current; setT({ id: n, text }); clearTimeout(timer.current); timer.current = setTimeout(() => { setT((c) => (c && c.id === n ? { ...c, out: true } : c)); setTimeout(() => setT((c) => (c && c.id === n ? null : c)), 450); }, 2300); }; addEventListener("aurelle-toast", on); return () => { removeEventListener("aurelle-toast", on); clearTimeout(timer.current); }; }, []);
  return (<div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-[70] flex justify-center px-4 md:bottom-8">{t && <p key={t.id} className={`toast ${t.out ? "toast-out" : ""} t-micro bg-ink px-5 py-3 text-paper shadow-xl`}>{t.text}</p>}</div>);
}
