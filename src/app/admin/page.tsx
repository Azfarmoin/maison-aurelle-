"use client";
import { useEffect, useState } from "react"; import { useAuth } from "@/lib/auth";
import { fmt, brands, categories, collections, attributes } from "@/lib/catalog";
import type { Product } from "@/lib/types";
interface O { id: string; created_at: string; email: string; name: string; total: number; status: string; order_lines: { qty: number; title: string }[] }
interface I { sku: string; title: string; stock: number }
interface RR { id: number; order_id: string; kind: string; reason: string; status: string; created_at: string }
const STATUS = ["received", "preparing", "dispatched", "delivered", "cancelled", "returned"];

const EMPTY = {
  title: "", brandId: brands[0].id, categoryId: categories[0].id, basePrice: "", compareAt: "",
  description: "", seoTitle: "", stock: "10", sizes: "", materials: "", colors: "",
  collectionIds: [] as string[], attrs: {} as Record<string, string>, imageUrls: [] as string[],
};
type Form = typeof EMPTY;

export default function Admin() {
  const { user, loading } = useAuth();
  const [tab, setTab] = useState<"orders" | "products">("orders");
  const [orders, setOrders] = useState<O[] | null>(null); const [inv, setInv] = useState<I[]>([]);
  const [denied, setDenied] = useState(false); const [rets, setRets] = useState<RR[]>([]);
  const [msg, setMsg] = useState("");
  const [items, setItems] = useState<Product[] | null>(null);
  const [form, setForm] = useState<Form>(EMPTY); const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false); const [uploading, setUploading] = useState(false);

  const load = async () => { const [a, b, c] = await Promise.all([fetch("/api/admin/orders"), fetch("/api/admin/inventory"), fetch("/api/admin/returns")]); if (c.ok) setRets((await c.json()).requests ?? []); if (a.status === 403 || a.status === 401) return setDenied(true); setOrders((await a.json()).orders ?? []); setInv((await b.json()).items ?? []); };
  const loadProducts = async () => { const r = await fetch("/api/admin/products", { cache: "no-store" }); if (r.ok) setItems((await r.json()).items ?? []); else if (r.status === 403 || r.status === 401) setDenied(true); };
  useEffect(() => { if (user) { load().catch(() => setMsg("Couldn’t load.")); loadProducts().catch(() => {}); } }, [user]);

  const setStatus = async (id: string, status: string) => { const r = await fetch(`/api/admin/orders/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status }) }); setMsg(r.ok ? "Saved." : "Couldn’t save."); if (r.ok) setOrders((x) => x!.map((o) => (o.id === id ? { ...o, status } : o))); };
  const setStock = async (sku: string, stock: number) => { const r = await fetch("/api/admin/inventory", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ sku, stock }) }); setMsg(r.ok ? "Saved." : "Couldn’t save."); };
  const decide = async (id: number, status: "approved" | "rejected") => { const r = await fetch("/api/admin/returns", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, status }) }); setMsg(r.ok ? "Saved." : "Couldn’t save."); await load().catch(() => {}); };

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));
  const cat = categories.find((c) => c.id === form.categoryId);
  const catAttrs = attributes.filter((a) => cat?.attributes.includes(a.key));
  const edit = (p: Product) => {
    setEditingId(p.id);
    setForm({ title: p.title, brandId: p.brandId, categoryId: p.categoryId, basePrice: String(p.basePrice), compareAt: p.compareAt ? String(p.compareAt) : "", description: p.seo.description, seoTitle: p.seo.title,
      stock: String(p.variants[0]?.stock ?? 0), sizes: Array.from(new Set(p.variants.map((v) => v.size).filter(Boolean))).join(", "),
      materials: Array.from(new Set(p.variants.map((v) => v.material).filter(Boolean))).join(", "),
      colors: p.colors.map((c) => `${c.name}:${c.hex}`).join(", "), collectionIds: p.collectionIds,
      attrs: Object.fromEntries(Object.entries(p.attrs).map(([k, v]) => [k, String(v)])), imageUrls: p.imageUrls ?? [] });
    setMsg(""); window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const reset = () => { setForm(EMPTY); setEditingId(null); };
  const upload = async (file: File | undefined) => {
    if (!file) return; setUploading(true); setMsg("");
    try { const fd = new FormData(); fd.append("file", file);
      const r = await fetch("/api/admin/products/image", { method: "POST", body: fd }); const j = await r.json();
      if (!r.ok) setMsg(j.error || "Upload failed."); else setForm((f) => ({ ...f, imageUrls: [...f.imageUrls, j.url] }));
    } catch { setMsg("Upload failed."); } finally { setUploading(false); }
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg("");
    try {
      const colors = form.colors.split(",").map((s) => s.trim()).filter(Boolean).map((s) => { const i = s.lastIndexOf(":"); return { name: s.slice(0, i).trim(), hex: s.slice(i + 1).trim() }; });
      const payload = {
        ...(editingId ? { id: editingId } : {}), title: form.title, brandId: form.brandId, categoryId: form.categoryId,
        basePrice: Number(form.basePrice), compareAt: form.compareAt ? Number(form.compareAt) : undefined,
        stock: Number(form.stock), description: form.description, seoTitle: form.seoTitle,
        sizes: form.sizes.split(",").map((s) => s.trim()).filter(Boolean),
        materials: form.materials.split(",").map((s) => s.trim()).filter(Boolean),
        colors, collectionIds: form.collectionIds, attrs: form.attrs, imageUrls: form.imageUrls,
      };
      const r = await fetch("/api/admin/products", { method: editingId ? "PATCH" : "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
      const j = await r.json();
      if (!r.ok) { setMsg(j.error || "Couldn’t save."); return; }
      setMsg(`Saved “${j.product.title}”. ${j.warning || "Live stock synced."} ${editingId ? "" : "Rebuild/redeploy to publish in production."}`);
      reset(); await loadProducts().catch(() => {});
    } catch { setMsg("Couldn’t save."); } finally { setBusy(false); }
  };
  const remove = async (p: Product) => {
    if (!confirm(`Delete “${p.title}” and its stock rows?`)) return;
    const r = await fetch("/api/admin/products?id=" + encodeURIComponent(p.id), { method: "DELETE" });
    setMsg(r.ok ? `Deleted “${p.title}”. Rebuild/redeploy to remove it from a production storefront.` : "Couldn’t delete.");
    if (r.ok) { if (editingId === p.id) reset(); await loadProducts().catch(() => {}); }
  };

  if (loading) return <div className="wrap py-14"><div className="skel h-24 w-1/2" /></div>;
  if (!user || denied) return <div className="wrap py-14"><h1 className="t-xl">Not authorised</h1><p className="mt-3 text-sm text-fog">Sign in with an administrator account. Admins are set by the ADMIN_EMAILS server variable.</p></div>;
  return (<div className="wrap py-10">
    <p className="t-micro text-fog">Admin</p><h1 className="t-xl mt-2">Store management</h1>
    <div className="mt-6 flex gap-8 border-b border-ink" role="tablist">
      {([["orders", "Orders & stock"], ["products", "Products"]] as const).map(([k, label]) =>
        <button key={k} role="tab" aria-selected={tab === k} onClick={() => { setTab(k); setMsg(""); }}
          className={`t-micro pb-3 border-b-2 -mb-px ${tab === k ? "border-ink text-ink" : "border-transparent text-fog"}`}>{label}{k === "products" && items ? ` (${items.length})` : ""}</button>)}
    </div>
    <p role="status" className="t-micro mt-4 min-h-[1.2em] text-fog">{msg}</p>

    {tab === "orders" ? <>
      <h2 className="t-lg mt-6">Orders</h2><div className="mt-3 overflow-x-auto border-t border-ink"><table className="w-full min-w-[640px] text-left text-sm"><thead><tr className="t-micro text-fog"><th className="py-3 pr-3">Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th></tr></thead><tbody>
        {orders === null ? <tr><td colSpan={5} className="py-6"><div className="skel h-10" /></td></tr> : orders.length === 0 ? <tr><td colSpan={5} className="py-6 text-fog">No orders yet.</td></tr> : orders.map((o) => <tr key={o.id} className="border-t rule"><td className="py-3 pr-3"><a className="ulink" href={`/orders/${o.id}`}>{o.id}</a><span className="t-micro block text-fog">{new Date(o.created_at).toLocaleString("en-GB")}</span><a className="t-micro ulink" target="_blank" rel="noreferrer" href={`/api/admin/email-preview?order=${o.id}`}>Email preview</a></td><td>{o.name}<span className="t-micro block text-fog">{o.email}</span></td><td>{o.order_lines.reduce((s, l) => s + l.qty, 0)}</td><td className="tabular-nums">{fmt(Number(o.total))}</td>
          <td><label className="sr-only" htmlFor={"s" + o.id}>Status for {o.id}</label><select id={"s" + o.id} value={o.status} onChange={(e) => setStatus(o.id, e.target.value)} className="border border-ink/30 bg-transparent p-2 capitalize">{STATUS.map((s) => <option key={s}>{s}</option>)}</select></td></tr>)}</tbody></table></div>
      <h2 className="t-lg mt-14">Returns & cancellations</h2><ul className="mt-3 border-t border-ink">{rets.length === 0 ? <li className="py-6 text-sm text-fog">No requests.</li> : rets.map((r) => <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 border-b rule py-3 text-sm"><span><span className="t-micro uppercase">{r.kind}</span> · {r.order_id}<span className="block text-fog">{r.reason}</span></span><span className="flex items-center gap-3"><span className="t-micro capitalize text-fog">{r.status}</span>{r.kind === "return" && r.status === "requested" && <><button onClick={() => decide(r.id, "approved")} className="btn">Approve</button><button onClick={() => decide(r.id, "rejected")} className="btn">Reject</button></>}</span></li>)}</ul>
      <h2 className="t-lg mt-14">Lowest stock</h2><ul className="mt-3 border-t border-ink">{inv.map((i) => <li key={i.sku} className="flex items-center justify-between gap-4 border-b rule py-3 text-sm"><span>{i.title}<span className="t-micro block text-fog">{i.sku}</span></span><span><label className="sr-only" htmlFor={"k" + i.sku}>Stock for {i.sku}</label><input id={"k" + i.sku} type="number" min={0} defaultValue={i.stock} onBlur={(e) => Number(e.target.value) !== i.stock && setStock(i.sku, Number(e.target.value))} className="w-20 border border-ink/30 bg-transparent p-2 text-right tabular-nums" /></span></li>)}</ul>
    </> : <>
      <h2 className="t-lg mt-6">{editingId ? "Edit product" : "Add a new product"}</h2>
      <p className="mt-2 max-w-2xl text-sm text-fog">Created products join the catalogue with generated SKUs and are written to <code>src/data/adminProducts.json</code>; stock is synced to Supabase when the service-role key is set. In a production build, rebuild/redeploy to publish changes.</p>
      <form onSubmit={submit} className="mt-6 grid max-w-4xl grid-cols-1 gap-x-6 gap-y-5 border-t border-ink pt-6 sm:grid-cols-2">
        <label className="block sm:col-span-2"><span className="t-micro text-fog">Title *</span><input required minLength={2} value={form.title} onChange={(e) => set("title", e.target.value)} className="mt-2 w-full border border-ink/30 p-3 text-sm" placeholder="e.g. Cashmere Mid-Length Coat" /></label>
        <label className="block"><span className="t-micro text-fog">Brand *</span><select value={form.brandId} onChange={(e) => set("brandId", e.target.value)} className="mt-2 w-full border border-ink/30 p-3 text-sm">{brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
        <label className="block"><span className="t-micro text-fog">Department *</span><select value={form.categoryId} onChange={(e) => set("categoryId", e.target.value)} className="mt-2 w-full border border-ink/30 p-3 text-sm">{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label className="block"><span className="t-micro text-fog">Price (USD) *</span><input required type="number" min={1} max={100000} step="1" value={form.basePrice} onChange={(e) => set("basePrice", e.target.value)} className="mt-2 w-full border border-ink/30 p-3 text-sm tabular-nums" /></label>
        <label className="block"><span className="t-micro text-fog">Compare-at price (optional)</span><input type="number" min={1} max={100000} step="1" value={form.compareAt} onChange={(e) => set("compareAt", e.target.value)} className="mt-2 w-full border border-ink/30 p-3 text-sm tabular-nums" /></label>
        <label className="block"><span className="t-micro text-fog">Stock per variant</span><input type="number" min={0} max={100000} step="1" value={form.stock} onChange={(e) => set("stock", e.target.value)} className="mt-2 w-full border border-ink/30 p-3 text-sm tabular-nums" /></label>
        <label className="block"><span className="t-micro text-fog">Sizes (comma separated)</span><input value={form.sizes} onChange={(e) => set("sizes", e.target.value)} className="mt-2 w-full border border-ink/30 p-3 text-sm" placeholder="XS, S, M, L" /></label>
        <label className="block"><span className="t-micro text-fog">Materials (comma separated)</span><input value={form.materials} onChange={(e) => set("materials", e.target.value)} className="mt-2 w-full border border-ink/30 p-3 text-sm" placeholder="Oak, Walnut" /></label>
        <label className="block sm:col-span-2"><span className="t-micro text-fog">Colours — “Name:#hex”, comma separated</span><input value={form.colors} onChange={(e) => set("colors", e.target.value)} className="mt-2 w-full border border-ink/30 p-3 text-sm" placeholder="Chalk:#e4e4de, Clay:#b4694f" /></label>
        {catAttrs.length > 0 && <fieldset className="border-t rule pt-4 sm:col-span-2"><legend className="t-micro text-fog">Department specifications</legend><div className="mt-3 grid gap-4 sm:grid-cols-2">
          {catAttrs.map((a) => <label key={a.key} className="block"><span className="t-micro text-fog">{a.label}</span><input value={form.attrs[a.key] ?? ""} onChange={(e) => set("attrs", { ...form.attrs, [a.key]: e.target.value })} className="mt-2 w-full border border-ink/30 p-3 text-sm" /></label>)}
        </div></fieldset>}
        <fieldset className="border-t rule pt-4 sm:col-span-2"><legend className="t-micro text-fog">Collections</legend><div className="mt-3 flex flex-wrap gap-5">{collections.map((c) => <label key={c.id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.collectionIds.includes(c.id)} onChange={(e) => set("collectionIds", e.target.checked ? [...form.collectionIds, c.id] : form.collectionIds.filter((x) => x !== c.id))} />{c.name}</label>)}</div></fieldset>
        <label className="block"><span className="t-micro text-fog">Short description</span><textarea rows={2} value={form.description} onChange={(e) => set("description", e.target.value)} className="mt-2 w-full border border-ink/30 p-3 text-sm" /></label>
        <label className="block"><span className="t-micro text-fog">SEO title (optional)</span><input value={form.seoTitle} onChange={(e) => set("seoTitle", e.target.value)} className="mt-2 w-full border border-ink/30 p-3 text-sm" /></label>
        <div className="sm:col-span-2"><span className="t-micro text-fog">Product photos (JPEG / PNG / WebP, up to 4 MB each)</span>
          <div className="mt-2 flex flex-wrap items-center gap-3"><input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} className="text-sm" />{uploading && <span className="t-micro text-fog">Uploading…</span>}</div>
          {form.imageUrls.length > 0 && <div className="mt-3 flex flex-wrap gap-3">{form.imageUrls.map((u, i) => <div key={u} className="relative"><img src={u} alt={`Upload ${i + 1}`} className="h-20 w-20 object-cover border rule" /><button type="button" onClick={() => set("imageUrls", form.imageUrls.filter((x) => x !== u))} aria-label="Remove image" className="t-micro absolute right-0 top-0 bg-ink px-1.5 text-paper">×</button></div>)}</div>}
          <p className="t-micro mt-2 text-fog">Without photos the product displays its designed catalogue plate.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2"><button type="submit" disabled={busy} className="btn btn-solid">{busy ? "Saving…" : editingId ? "Save changes" : "Add product"}</button>{editingId && <button type="button" onClick={reset} className="btn">Cancel edit</button>}</div>
      </form>

      <h2 className="t-lg mt-14">Added products</h2>
      <div className="mt-3 overflow-x-auto border-t border-ink"><table className="w-full min-w-[640px] text-left text-sm"><thead><tr className="t-micro text-fog"><th className="py-3 pr-3">Product</th><th>Department</th><th>Price</th><th>Variants</th><th></th></tr></thead><tbody>
        {items === null ? <tr><td colSpan={5} className="py-6"><div className="skel h-10" /></td></tr> : items.length === 0 ? <tr><td colSpan={5} className="py-6 text-fog">No custom products yet.</td></tr> : items.map((p) => <tr key={p.id} className="border-t rule"><td className="py-3 pr-3"><a className="ulink" href={`/product/${p.slug}`}>{p.title}</a><span className="t-micro block text-fog">{p.id}</span></td><td>{categories.find((c) => c.id === p.categoryId)?.name}</td><td className="tabular-nums">{fmt(p.basePrice)}</td><td>{p.variants.length} · stock {p.variants.reduce((s, v) => s + v.stock, 0)}</td><td className="text-right"><button onClick={() => edit(p)} className="t-micro ulink mr-4">Edit</button><button onClick={() => remove(p)} className="t-micro ulink">Delete</button></td></tr>)}</tbody></table></div>
    </>}
  </div>);
}
