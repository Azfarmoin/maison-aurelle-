// Single place to configure and call Gemini. Server-only: the key never reaches the browser.
//   GEMINI_API_KEY   required for AI answers (chat still works locally without it)
//   GEMINI_MODEL     default gemini-2.5-flash
//   GEMINI_API_BASE  optional override (tests / proxies)
import "server-only";
export const geminiConfigured = () => !!process.env.GEMINI_API_KEY;
export interface GeminiTurn { role: "user" | "model"; text: string }
/** Streams text chunks. Yields {t} per chunk and finally {tokens} (usageMetadata total). Throws on transport/HTTP errors. */
export async function* streamGemini(system: string, turns: GeminiTurn[], opts: { maxOutputTokens?: number } = {}): AsyncGenerator<{ t?: string; tokens?: number; blocked?: boolean }> {
  const key = process.env.GEMINI_API_KEY!; const model = process.env.GEMINI_MODEL || "gemini-2.5-flash"; const base = (process.env.GEMINI_API_BASE || "https://generativelanguage.googleapis.com").replace(/\/$/, "");
  const res = await fetch(`${base}/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`, { method: "POST", signal: AbortSignal.timeout(30_000), headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: turns.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
      generationConfig: { temperature: 0.3, maxOutputTokens: opts.maxOutputTokens ?? 90, ...(/gemini-2\.5/.test(model) ? { thinkingConfig: { thinkingBudget: 0 } } : {}) } }) });
  if (!res.ok || !res.body) { const e: any = new Error("gemini " + res.status); e.status = res.status; throw e; }
  const reader = res.body.getReader(), dec = new TextDecoder(); let buf = "", tokens = 0;
  const parse = function* (l: string) { if (!l.startsWith("data:")) return; try { const j = JSON.parse(l.slice(5).trim()); const t = (j?.candidates?.[0]?.content?.parts ?? []).map((p: any) => p?.text ?? "").join(""); if (t) yield { t }; else if (j?.promptFeedback?.blockReason) yield { blocked: true }; if (j?.usageMetadata?.totalTokenCount) tokens = j.usageMetadata.totalTokenCount; } catch { /* ignore malformed chunk */ } };
  for (;;) { const { done, value } = await reader.read(); if (done) break; buf += dec.decode(value, { stream: true }); const parts = buf.split(/\r?\n/); buf = parts.pop() ?? ""; for (const l of parts) yield* parse(l); }
  if (buf) yield* parse(buf);
  yield { tokens };
}
