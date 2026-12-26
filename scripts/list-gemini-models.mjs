// Lists the models your key can use, so you can set GEMINI_MODEL to a current one.  npm run gemini:models
import { readFileSync, existsSync } from "node:fs";
if (existsSync(".env.local")) for (const l of readFileSync(".env.local", "utf8").split("\n")) { const m = /^([A-Z_]+)=(.*)$/.exec(l.trim()); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ""); }
const k = process.env.GEMINI_API_KEY; if (!k) { console.error("Set GEMINI_API_KEY in .env.local first."); process.exit(1); }
const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=100", { headers: { "x-goog-api-key": k } });
if (!r.ok) { console.error("HTTP", r.status); process.exit(1); }
for (const m of (await r.json()).models ?? []) if ((m.supportedGenerationMethods ?? []).includes("streamGenerateContent")) console.log(m.name.replace("models/", ""));
