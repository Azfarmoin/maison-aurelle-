// One place to pick and call the language model. Server-only: keys never reach the browser.
// Provider order: OpenRouter (OPENROUTER_API_KEY) > Gemini direct (GEMINI_API_KEY) > none (chat still answers locally).
//   OPENROUTER_API_KEY   key from openrouter.ai/keys
//   OPENROUTER_MODEL     any OpenRouter model id, default "openai/gpt-4o-mini"
//   OPENROUTER_API_BASE  optional override (tests / proxies), default https://openrouter.ai/api/v1
//   OPENROUTER_SITE_URL / OPENROUTER_APP_NAME  optional attribution headers
import "server-only";
import { geminiConfigured, streamGemini } from "@/lib/gemini";
export type Turn = { role: "user" | "model"; text: string };
export type Chunk = { t?: string; tokens?: number; blocked?: boolean };
export const openrouterConfigured = () => !!process.env.OPENROUTER_API_KEY;
export const aiConfigured = () => openrouterConfigured() || geminiConfigured();
export const aiProvider = (): "openrouter" | "gemini" | null => (openrouterConfigured() ? "openrouter" : geminiConfigured() ? "gemini" : null);

export async function* streamOpenRouter(system: string, turns: Turn[], opts: { maxOutputTokens?: number } = {}): AsyncGenerator<Chunk> {
  const base = (process.env.OPENROUTER_API_BASE || "https://openrouter.ai/api/v1").replace(/\/$/, ""); const model = process.env.OPENROUTER_MODEL || "openai/gpt-4o-mini";
  const res = await fetch(`${base}/chat/completions`, { method: "POST", signal: AbortSignal.timeout(30_000),
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`, "HTTP-Referer": process.env.OPENROUTER_SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000", "X-Title": process.env.OPENROUTER_APP_NAME || "Maison Aurelle (prototype)" },
    body: JSON.stringify({ model, stream: true, temperature: 0.3, max_tokens: opts.maxOutputTokens ?? 90, usage: { include: true },
      messages: [{ role: "system", content: system }, ...turns.map((m) => ({ role: m.role === "model" ? "assistant" : "user", content: m.text }))] }) });
  if (!res.ok || !res.body) { const e: any = new Error("openrouter " + res.status); e.status = res.status; throw e; }
  const reader = res.body.getReader(), dec = new TextDecoder(); let buf = "", tokens = 0;
  const parse = function* (l: string): Generator<Chunk> { if (!l.startsWith("data:")) return; const d = l.slice(5).trim(); if (!d || d === "[DONE]") return;
    try { const j = JSON.parse(d); if (j?.error) { const e: any = new Error("openrouter stream error"); e.status = j.error.code; throw e; } const c = j?.choices?.[0]; const t = c?.delta?.content; if (t) yield { t }; if (c?.finish_reason === "content_filter") yield { blocked: true }; if (j?.usage?.total_tokens) tokens = j.usage.total_tokens; } catch (e: any) { if (e?.status) throw e; /* ignore malformed chunk */ } };
  for (;;) { const { done, value } = await reader.read(); if (done) break; buf += dec.decode(value, { stream: true }); const parts = buf.split(/\r?\n/); buf = parts.pop() ?? ""; for (const l of parts) yield* parse(l); }
  if (buf) yield* parse(buf);
  yield { tokens };
}
export function streamAI(system: string, turns: Turn[], opts: { maxOutputTokens?: number } = {}): AsyncGenerator<Chunk> { return openrouterConfigured() ? streamOpenRouter(system, turns, opts) : streamGemini(system, turns, opts); }
