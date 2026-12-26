// Verifies your model setup with one tiny request. Usage: npm run chat:check
// Uses OpenRouter when OPENROUTER_API_KEY is set, otherwise Gemini (GEMINI_API_KEY).
import { readFileSync } from "node:fs";
try { for (const l of readFileSync(".env.local", "utf8").split("\n")) { const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*(#.*)?$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ""); } } catch { console.log("No .env.local found."); }
const orKey = process.env.OPENROUTER_API_KEY, gKey = process.env.GEMINI_API_KEY; const bad = (k) => !k || /your|paste/i.test(k);
if (!bad(orKey)) {
  const model = process.env.OPENROUTER_MODEL || "openai/gpt-4o-mini"; const base = (process.env.OPENROUTER_API_BASE || "https://openrouter.ai/api/v1").replace(/\/$/, "");
  const r = await fetch(`${base}/chat/completions`, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${orKey}` }, body: JSON.stringify({ model, max_tokens: 8, messages: [{ role: "user", content: "Say OK" }] }) }); const j = await r.json().catch(() => ({}));
  if (r.ok) console.log(`OK (OpenRouter): ${model} replied "${j.choices?.[0]?.message?.content?.trim()}" (${j.usage?.total_tokens ?? "?"} tokens)`);
  else { console.log(`OpenRouter returned ${r.status}: ${j.error?.message ?? "unknown error"}`); if (r.status === 401) console.log("Check OPENROUTER_API_KEY."); if (r.status === 400 || r.status === 404) console.log("Check OPENROUTER_MODEL: pick an id from openrouter.ai/models."); process.exit(1); }
} else if (!bad(gKey)) {
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": gKey }, body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: "Say OK" }] }], generationConfig: { maxOutputTokens: 8 } }) }); const j = await r.json().catch(() => ({}));
  if (r.ok) console.log(`OK (Gemini): ${model} replied "${j.candidates?.[0]?.content?.parts?.[0]?.text?.trim()}" (${j.usageMetadata?.totalTokenCount} tokens)`);
  else { console.log(`Gemini returned ${r.status}: ${j.error?.message ?? "unknown error"}`); process.exit(1); }
} else { console.log("No OPENROUTER_API_KEY or GEMINI_API_KEY set in .env.local. The chat still answers products, shipping and orders locally; only open-ended questions need a model."); process.exit(1); }
