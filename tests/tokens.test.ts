// Estimates tokens per message: OLD design (history + 4 products + long system) vs NEW (local-first + compact prompt). chars/4 ≈ tokens.
import { retrieve, buildSystem, buildCompact, wantsOrders } from "../src/lib/chatContext"; import { localAnswer, asksOrders } from "../src/lib/chatLocal";
const Q = ["do you have a trench coat?", "a gift under $300", "show me backpacks", "where is my order?", "how much is shipping?", "hello", "something for the dining room", "leather tote bags under $800", "what's your returns policy", "a lamp for my desk", "wallet", "silk scarf", "Which is better for rain, the trench or a parka?", "how do I care for cashmere?", "what should I wear to a winter wedding?", "compare the two tables", "do you take card payment?", "headphones under $400", "thanks", "an armchair"];
const tok = (s: string) => Math.ceil(s.length / 4); let oldT = 0, newT = 0, local = 0, ai = 0; const hist = 120; // old design resent ~120 tokens of history each time
for (const q of Q) {
  const o = tok(buildSystem(retrieve(q, 4), null, wantsOrders(q))) + tok(q) + hist + 300 * 0.5; // old: + ~150 avg output (capped 300)
  oldT += o;
  if (asksOrders(q) || localAnswer(q)) { local++; continue; }
  ai++; newT += tok(buildCompact(retrieve(q, 3))) + tok(q) + 45; // new: avg output ~55 (cap 120)
}
console.log(`questions: ${Q.length}  answered locally: ${local}  sent to Gemini: ${ai}`);
console.log(`old avg tokens/question: ${(oldT / Q.length).toFixed(0)}   new avg: ${(newT / Q.length).toFixed(1)}   => ${(oldT / newT).toFixed(0)}x fewer`);
console.log(`per Gemini call: old ${(oldT / Q.length).toFixed(0)} -> new ${(newT / Math.max(1, ai)).toFixed(0)}`);
