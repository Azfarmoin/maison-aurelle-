import "server-only";
// Order confirmation email: template + optional sender. Sending requires RESEND_API_KEY and EMAIL_FROM (your own provider account);
// without them nothing is sent and the order still succeeds. Admins can preview the template at /api/admin/email-preview?order=ID.
export interface EmailOrder { id: string; name: string; email: string; address: string; shipping: string; subtotal: number; shipping_cost: number; discount?: number; gift_fee?: number; promo_code?: string | null; gift_note?: string | null; total: number; order_lines: { title: string; variant: string; qty: number; unit_price: number }[] }
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const usd = (n: number) => "$" + Number(n).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
export function renderOrderEmail(o: EmailOrder, siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000") {
  const rows = o.order_lines.map((l) => `<tr><td style="padding:10px 0;border-bottom:1px solid #d8dad3">${l.qty} × ${esc(l.title)}<br><span style="color:#58625a;font-size:13px">${esc(l.variant)}</span></td><td style="padding:10px 0;border-bottom:1px solid #d8dad3;text-align:right">${usd(l.qty * l.unit_price)}</td></tr>`).join("");
  const line = (a: string, b: string) => `<tr><td style="padding:3px 0;color:#58625a">${a}</td><td style="padding:3px 0;text-align:right">${b}</td></tr>`;
  const html = `<!doctype html><html><body style="margin:0;background:#e9eae5;font-family:Helvetica,Arial,sans-serif;color:#0d1411"><div style="max-width:560px;margin:0 auto;padding:40px 24px">
<p style="letter-spacing:.34em;font-size:22px;margin:0 0 28px">AURELLE</p><p style="font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#58625a;margin:0">Order received (prototype)</p>
<h1 style="font-weight:300;font-size:34px;margin:6px 0 24px">Thank you, ${esc(o.name.split(" ")[0])}</h1>
<p style="margin:0 0 20px">Your demo order <strong>${esc(o.id)}</strong> is confirmed. No payment was taken and nothing will be shipped; this is a prototype.</p>
<table width="100%" cellspacing="0" style="font-size:15px">${rows}</table>
<table width="100%" cellspacing="0" style="font-size:14px;margin-top:14px">${line("Subtotal", usd(o.subtotal))}${o.discount ? line(`Discount${o.promo_code ? " (" + esc(o.promo_code) + ")" : ""}`, "−" + usd(o.discount)) : ""}${line("Shipping", o.shipping_cost ? usd(o.shipping_cost) : "Free")}${o.gift_fee ? line("Gift wrap", usd(o.gift_fee)) : ""}<tr><td style="padding-top:10px;border-top:1px solid #0d1411;font-size:18px">Total</td><td style="padding-top:10px;border-top:1px solid #0d1411;text-align:right;font-size:18px">${usd(o.total)}</td></tr></table>
${o.gift_note ? `<p style="margin:22px 0 0;padding:14px;background:#f4f4f0;font-style:italic">“${esc(o.gift_note)}”</p>` : ""}
<p style="margin:26px 0 4px;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#58625a">Delivering to</p><p style="margin:0;white-space:pre-line">${esc(o.name)}\n${esc(o.address)}</p>
<p style="margin:30px 0 0"><a href="${esc(siteUrl)}/orders/${esc(o.id)}" style="color:#0d1411">View your order</a></p><p style="margin:36px 0 0;font-size:12px;color:#58625a">Maison Aurelle is a fictional prototype brand.</p></div></body></html>`;
  const text = `Thank you, ${o.name}.\nDemo order ${o.id} is confirmed (no payment taken, nothing shipped).\n\n` + o.order_lines.map((l) => `${l.qty} x ${l.title} (${l.variant}) ${usd(l.qty * l.unit_price)}`).join("\n") + `\n\nTotal ${usd(o.total)}\n${siteUrl}/orders/${o.id}`;
  return { subject: `Your Maison Aurelle order ${o.id}`, html, text };
}
export async function sendOrderEmail(o: EmailOrder) {
  const key = process.env.RESEND_API_KEY, from = process.env.EMAIL_FROM; if (!key || !from) return { sent: false as const };
  try { const m = renderOrderEmail(o); const r = await fetch("https://api.resend.com/emails", { method: "POST", signal: AbortSignal.timeout(8000), headers: { "content-type": "application/json", authorization: `Bearer ${key}` }, body: JSON.stringify({ from, to: [o.email], subject: m.subject, html: m.html, text: m.text }) }); return { sent: r.ok as boolean }; } catch { return { sent: false as const }; }
}
