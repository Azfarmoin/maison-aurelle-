"use client";
import { useEffect, useRef, useState } from "react";
const ROWS = [["XS", "80–84", "62–66", "86–90"], ["S", "85–89", "67–71", "91–95"], ["M", "90–94", "72–76", "96–100"], ["L", "95–101", "77–83", "101–107"], ["XL", "102–109", "84–92", "108–114"]];
/** Demo size chart (placeholder measurements in cm). Dialog with focus management, Esc to close. */
export function SizeGuide() {
  const [open, setOpen] = useState(false); const btn = useRef<HTMLButtonElement>(null); const close = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (!open) return; close.current?.focus(); const k = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } else if (e.key === "Tab") { e.preventDefault(); close.current?.focus(); } }; addEventListener("keydown", k); document.documentElement.style.overflow = "hidden"; window.__lenis?.stop(); return () => { removeEventListener("keydown", k); document.documentElement.style.overflow = ""; window.__lenis?.start(); }; }, [open]);
  return (<>
    <button ref={btn} type="button" onClick={() => setOpen(true)} className="t-micro ulink mt-3">Size guide</button>
    {open && <div role="dialog" aria-modal="true" aria-label="Size guide" className="fixed inset-0 z-[110] grid place-items-center p-4"><div className="absolute inset-0 bg-ink/70" onClick={() => setOpen(false)} />
      <div className="chat-pop relative max-h-[90vh] w-full max-w-lg overflow-auto bg-paper p-6" data-lenis-prevent><div className="flex items-start justify-between"><h2 className="t-lg">Size guide</h2><button ref={close} onClick={() => { setOpen(false); btn.current?.focus(); }} className="t-micro border border-ink/30 px-3 py-2 hover:bg-ink hover:text-paper">Close</button></div>
        <p className="mt-2 text-sm text-fog">Body measurements in centimetres. Prototype placeholder values; real charts would come from the brand.</p>
        <table className="mt-5 w-full text-left text-sm"><caption className="sr-only">Size chart</caption><thead><tr className="t-micro text-fog"><th scope="col" className="py-2">Size</th><th scope="col">Chest</th><th scope="col">Waist</th><th scope="col">Hip</th></tr></thead><tbody>{ROWS.map((r) => <tr key={r[0]} className="border-t rule"><th scope="row" className="py-3 font-normal">{r[0]}</th>{r.slice(1).map((c) => <td key={c} className="tabular-nums">{c}</td>)}</tr>)}</tbody></table>
        <p className="t-micro mt-5 text-fog">Between sizes? Take the larger for a relaxed fit.</p></div></div>}</>);
}
