"use client";
import Link from "next/link"; import { useCallback, useEffect, useRef, useState } from "react"; import { fmt } from "@/lib/catalog"; import { useAuth } from "@/lib/auth";
interface Chip { title: string; slug: string; price: number; img?: string }
interface Meta { src: "local" | "ai" | "cache"; tokens?: number }
interface M { role: "user" | "assistant"; content: string; shown?: number; chips?: Chip[]; suggest?: string[]; meta?: Meta; error?: boolean }
const STARTERS = ["A gift under $300", "Something for the dining room", "Where is my order?", "Shipping"];
const KEY = "aurelle-chat-v2";
const reduce = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const load = (): M[] => { try { const v = JSON.parse(sessionStorage.getItem(KEY) || "[]"); return Array.isArray(v) ? v.map((m: M) => ({ ...m, shown: Infinity })).slice(-20) : []; } catch { return []; } };
const tag = (m?: Meta) => !m ? "" : m.src === "ai" ? `AI${m.tokens ? ` · ${m.tokens} tokens` : ""}` : m.src === "cache" ? "Instant · saved answer · 0 tokens" : "Instant · 0 tokens";

export function Chat() {
  const { name: who } = useAuth(); const [greet, setGreet] = useState("Hello"); useEffect(() => { const h = new Date().getHours(); setGreet(h < 5 ? "Still up" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"); }, []);
  const [open, setOpen] = useState(false); const [msgs, setMsgs] = useState<M[]>([]); const [text, setText] = useState(""); const [busy, setBusy] = useState(false); const [ready, setReady] = useState(false);
  const end = useRef<HTMLDivElement>(null); const abort = useRef<AbortController | null>(null); const input = useRef<HTMLInputElement>(null); const launcher = useRef<HTMLButtonElement>(null);
  useEffect(() => { setMsgs(load()); setReady(true); }, []);
  useEffect(() => { if (!ready) return; try { sessionStorage.setItem(KEY, JSON.stringify(msgs.filter((m) => !m.error).slice(-20).map(({ shown, ...r }) => r))); } catch {} }, [msgs, ready]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end", behavior: reduce() ? "auto" : "smooth" }); }, [msgs, open]);
  useEffect(() => { if (open) input.current?.focus(); const k = (e: KeyboardEvent) => { if (e.key === "Escape" && open) { setOpen(false); launcher.current?.focus(); } }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [open]);
  useEffect(() => () => abort.current?.abort(), []);
  // typewriter reveal: speeds up as the backlog grows, instant under reduced motion
  useEffect(() => { const id = setInterval(() => setMsgs((x) => { let ch = false; const n = x.map((m) => { if (m.role !== "assistant" || m.shown === undefined || m.shown >= m.content.length) return m; ch = true; const back = m.content.length - m.shown; return { ...m, shown: reduce() ? m.content.length : Math.min(m.content.length, m.shown + Math.max(2, Math.ceil(back / 14))) }; }); return ch ? n : x; }), 24); return () => clearInterval(id); }, []);

  const send = useCallback(async (q: string) => {
    q = q.trim(); if (!q || busy) return; setText(""); setBusy(true);
    const history = [...msgs.filter((m) => !m.error), { role: "user" as const, content: q }]; setMsgs([...history, { role: "assistant", content: "", shown: 0 }]);
    const patch = (f: (m: M) => M) => setMsgs((x) => x.map((m, i) => (i === x.length - 1 ? f(m) : m)));
    const ac = (abort.current = new AbortController());
    try {
      const r = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ messages: history.slice(-3).map(({ role, content }) => ({ role, content: content.slice(0, 200) })) }), signal: ac.signal });
      if (!r.ok || !r.body) { const j = await r.json().catch(() => ({})); patch((m) => ({ ...m, content: j.error || "The assistant is unavailable.", shown: Infinity, error: true })); return; }
      const rd = r.body.getReader(), dec = new TextDecoder(); let buf = "";
      for (;;) { const { done, value } = await rd.read(); if (done) break; buf += dec.decode(value, { stream: true }); const ls = buf.split(/\n\n/); buf = ls.pop() ?? "";
        for (const l of ls) { if (!l.startsWith("data:")) continue; const d = l.slice(5).trim(); if (d === "[DONE]") continue; try { const j = JSON.parse(d);
          if (j.products) patch((m) => ({ ...m, chips: j.products })); if (j.meta) patch((m) => ({ ...m, meta: j.meta })); if (j.suggest) patch((m) => ({ ...m, suggest: j.suggest }));
          if (j.t) patch((m) => ({ ...m, content: m.content + j.t })); if (j.error) patch((m) => ({ ...m, content: m.content || j.error, shown: m.content ? m.shown : Infinity, error: !m.content })); } catch {} } }
    } catch (e) { if ((e as Error).name !== "AbortError") patch((m) => ({ ...m, content: "Connection lost. Please try again.", shown: Infinity, error: true })); }
    finally { setBusy(false); }
  }, [busy, msgs]);
  const reset = () => { abort.current?.abort(); setMsgs([]); setBusy(false); input.current?.focus(); };
  const lastIdx = msgs.length - 1;

  return (<>
    <button ref={launcher} onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="aurelle-chat" className="chat-launch group fixed bottom-20 right-4 z-40 flex items-center gap-3 border border-ink bg-ink py-3 pl-3 pr-4 t-micro text-paper shadow-xl transition hover:bg-moss md:bottom-6 md:right-6">
      <span className="relative grid h-6 w-6 place-items-center border border-paper/40 font-display text-[13px] leading-none" aria-hidden>A{!open && <i className="chat-ping absolute -right-1 -top-1 h-2 w-2 rounded-full bg-signal" />}</span>
      <span className={open ? "" : "max-sm:sr-only"}>{open ? "Close" : "Ask Aurelle"}</span></button>
    {open && <section id="aurelle-chat" role="dialog" aria-label="Aurelle shopping assistant" className="chat-pop fixed bottom-36 right-4 z-50 flex h-[min(36rem,calc(100dvh-10rem))] w-[calc(100vw-2rem)] flex-col overflow-hidden border border-ink bg-paper shadow-2xl md:bottom-20 md:right-6 md:w-[27rem]">
      <header className="relative flex items-center gap-3 border-b rule bg-ink p-4 text-paper">{busy && <i className="chat-think" aria-hidden />}
        <span className="grid h-9 w-9 shrink-0 place-items-center border border-paper/40 font-display text-lg leading-none" aria-hidden>A</span>
        <div className="min-w-0 flex-1"><p className="t-md !text-lg !leading-tight">Aurelle</p><p className="t-micro flex items-center gap-2 text-paper/70"><i className="h-1.5 w-1.5 rounded-full bg-[#7fd1a0]" aria-hidden />Instant · AI when needed</p></div>
        {msgs.length > 0 && <button onClick={reset} aria-label="Start a new conversation" className="t-micro border border-paper/30 px-2 py-1 text-paper/80 transition hover:bg-paper hover:text-ink">New</button>}
      </header>
      <div className="flex-1 space-y-4 overflow-y-auto p-4 text-sm" aria-live="polite" data-lenis-prevent>
        {!msgs.length && <div className="chat-in"><p className="t-micro text-fog">{greet}{who ? `, ${who.split(" ")[0]}` : ""} · concierge, prototype</p><p className="t-md mt-2 !text-[1.7rem] !leading-[1.05]">How can I <em className="ital text-signal">help</em>?</p><p className="mt-2 max-w-[28ch] text-fog">Pieces, budgets, shipping, or where your order is.</p>
          <ol className="mt-6 border-t border-ink">{STARTERS.map((s, k) => <li key={s}><button style={{ "--d": `${180 + k * 80}ms` } as React.CSSProperties} onClick={() => send(s)} className="chat-in chat-row group flex w-full items-baseline gap-4 border-b rule py-3 text-left"><span className="t-micro tabular-nums text-fog">0{k + 1}</span><span className="flex-1">{s}</span><span aria-hidden className="chat-arrow">→</span></button></li>)}</ol></div>}
        {msgs.map((m, i) => { const shown = m.shown ?? Infinity; const done = shown >= m.content.length; const typing = !m.content && busy && i === lastIdx;
          return (<div key={i} className={`${m.role === "user" ? "chat-from-r ml-auto max-w-[86%] bg-ink p-3 text-paper" : "chat-from-l mr-4 border-l border-ink/25 pl-4"}`}>{m.role === "assistant" && <p className="t-micro mb-1.5 text-fog">Aurelle</p>}
            {typing ? <p className="flex h-5 items-center gap-1" aria-label="Aurelle is typing"><i className="chat-dot" /><i className="chat-dot" /><i className="chat-dot" /></p> : <p className={`whitespace-pre-wrap leading-relaxed ${m.error ? "text-signal" : ""}`}>{m.content.slice(0, shown)}{!done && <span className="chat-caret" aria-hidden />}</p>}
            {m.role === "assistant" && m.content && done && !m.error && <>
              {m.chips && m.chips.length > 0 && <ul className="chat-in -mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1" data-lenis-prevent>{m.chips.slice(0, 4).map((c) => <li key={c.slug} style={{ "--d": `${(m.chips || []).indexOf(c) * 110}ms` } as React.CSSProperties} className="chat-in w-44 shrink-0"><Link href={`/product/${c.slug}`} onClick={() => setOpen(false)} className="group relative block border border-ink/20 transition hover:border-ink">
                <span className="block aspect-[4/5] overflow-hidden bg-chalk">{c.img && /* eslint-disable-next-line @next/next/no-img-element */ <img src={c.img} alt="" loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />}</span>
                <span className="block p-2"><span className="block truncate text-[13px]">{c.title}</span><span className="t-micro flex justify-between tabular-nums text-fog"><span>{fmt(c.price)}</span><span className="chat-arrow" aria-hidden>View →</span></span></span></Link></li>)}</ul>}
              {m.meta && <p className="t-micro mt-2 text-fog">{tag(m.meta)}</p>}
              {i === lastIdx && !busy && m.suggest && <div className="chat-in mt-3 flex flex-wrap gap-2">{m.suggest.map((s) => <button key={s} onClick={() => send(s)} className="border border-ink/30 px-3 py-1.5 t-micro transition hover:border-ink hover:bg-ink hover:text-paper">{s}</button>)}</div>}</>}
          </div>); })}
        <div ref={end} /></div>
      <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="chat-form relative flex items-center border-t rule bg-paper"><label className="sr-only" htmlFor="chat-in">Message</label>
        <input id="chat-in" ref={input} value={text} maxLength={500} autoComplete="off" onChange={(e) => setText(e.target.value)} placeholder="Ask anything…" className="min-w-0 flex-1 bg-transparent p-4 text-sm outline-none placeholder:text-fog" /><i className="chat-bar" aria-hidden />
        <button disabled={busy || !text.trim()} aria-label="Send message" className="chat-send m-2 grid h-10 w-10 place-items-center bg-ink text-paper transition hover:bg-moss disabled:opacity-30"><span aria-hidden>↑</span></button></form>
      <p className="t-micro border-t rule px-4 py-2 text-fog">Prototype · AI can make mistakes</p></section>}
  </>);
}
