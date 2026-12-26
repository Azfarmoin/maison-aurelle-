import { serverClient } from "@/lib/supabase/server"; import { supabaseConfigured } from "@/lib/supabase/env";
import { cleanMessages, retrieve, buildCompact, chips, wantsOrders } from "@/lib/chatContext"; import { localAnswer, orderReply, popular, toChip, asksOrders, type Local } from "@/lib/chatLocal"; import { aiConfigured, aiProvider, streamAI } from "@/lib/llm";
import { limited, clientIp } from "@/lib/rateLimit";
export const dynamic = "force-dynamic"; export const runtime = "nodejs";
const json = (o: unknown, s: number) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json" } });
const HEAD = { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-store, no-transform" };
const enc = new TextEncoder(); const ev = (o: unknown) => enc.encode(`data: ${JSON.stringify(o)}\n\n`); const DONE = enc.encode("data: [DONE]\n\n");
// Tiny answer cache for the model path (same question + same catalog hits => same answer, 0 tokens).
const cache = new Map<string, { text: string; tokens: number; at: number }>(); const TTL = 60 * 60_000;

/** GET: lets the UI know what is switched on (never exposes the key). */
export async function GET() { return json({ ai: aiConfigured(), provider: aiProvider(), local: true }, 200); }

function localStream(l: Local, src: "local" | "cache" = "local", tokens = 0) {
  return new Response(new ReadableStream({ start(c) { if (l.chips) c.enqueue(ev({ products: l.chips })); c.enqueue(ev({ meta: { src, tokens } })); c.enqueue(ev({ t: l.text })); if (l.suggest) c.enqueue(ev({ suggest: l.suggest })); c.enqueue(DONE); c.close(); } }), { headers: HEAD });
}

export async function POST(req: Request) {
  if (limited("chat:" + clientIp(req), 20, 60_000)) return json({ error: "You're sending messages quickly. Please wait a moment." }, 429);
  let body: any; try { body = await req.json(); } catch { return json({ error: "Invalid request." }, 400); }
  const msgs = cleanMessages(body?.messages); if (!msgs) return json({ error: "Invalid messages." }, 400);
  const last = msgs[msgs.length - 1].content;

  // 1) Orders: answered from the visitor's own rows, no model.
  if (asksOrders(last)) {
    let orders = null as null | any[];
    if (supabaseConfigured()) { try { const sb = serverClient(); const { data: { user } } = await sb.auth.getUser();
      if (user) { const { data } = await sb.from("orders").select("id,status,total,created_at,order_lines(title,variant,qty)").order("created_at", { ascending: false }).limit(3);
        orders = (data ?? []).map((o: any) => ({ id: o.id, status: o.status, total: Number(o.total), created_at: o.created_at, lines: o.order_lines ?? [] })); } } catch { /* fall through: treated as signed out */ } }
    return localStream(orderReply(orders));
  }
  // 2) Common questions and simple product searches: answered locally, 0 tokens.
  const loc = localAnswer(last); if (loc) return localStream(loc);

  // 3) Model path, only for open-ended questions.
  const prevUser = msgs.length >= 3 ? msgs[msgs.length - 3].content : ""; const short = last.split(/\s+/).length < 5;
  const found = retrieve(short && prevUser ? prevUser + " " + last : last, 2);
  if (!aiConfigured()) return localStream({ text: "I can answer product, shipping and order questions here. For anything more open-ended, these might help.", chips: found.map(toChip).length ? found.map(toChip) : popular() });
  const key = last.toLowerCase().replace(/\s+/g, " ") + "|" + found.map((p) => p.id).join(",");
  const hit = cache.get(key); if (hit && Date.now() - hit.at < TTL) return localStream({ text: hit.text, chips: chips(found) }, "cache");
  const turns: { role: "user" | "model"; text: string }[] = [];
  if (short && msgs.length >= 2 && msgs[msgs.length - 2].role === "assistant") turns.push({ role: "user", text: prevUser.slice(0, 200) }, { role: "model", text: msgs[msgs.length - 2].content.slice(0, 200) });
  turns.push({ role: "user", text: last });
  const gen = streamAI(buildCompact(found), turns, { maxOutputTokens: 90 });
  let first: IteratorResult<any>;
  try { first = await gen.next(); } catch (e: any) { console.error("ai", e?.status ?? e?.message); return json({ error: e?.status === 429 ? "The assistant is busy. Please try again shortly." : "The assistant is unavailable right now." }, 502); }
  const stream = new ReadableStream({ async start(ctl) {
    let text = "", tokens = 0, any = false;
    const handle = (v: any) => { if (v.t) { any = true; text += v.t; ctl.enqueue(ev({ t: v.t })); } else if (v.blocked) { any = true; text = "I can't help with that request."; ctl.enqueue(ev({ t: text })); } else if (v.tokens !== undefined) tokens = v.tokens; };
    ctl.enqueue(ev({ products: chips(found) })); ctl.enqueue(ev({ meta: { src: "ai" } }));
    try { if (!first.done) handle(first.value); for (;;) { const n = await gen.next(); if (n.done) break; handle(n.value); }
      if (!any) ctl.enqueue(ev({ error: "No answer came back. Please rephrase and try again." }));
      else { ctl.enqueue(ev({ meta: { src: "ai", tokens } })); cache.set(key, { text, tokens, at: Date.now() }); if (cache.size > 300) cache.delete(cache.keys().next().value as string); }
    } catch { ctl.enqueue(ev({ error: "The connection dropped." })); }
    ctl.enqueue(DONE); ctl.close(); } });
  return new Response(stream, { headers: HEAD });
}
