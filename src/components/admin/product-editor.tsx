"use client";
import { ArrowLeft, Copy, ImagePlus, LoaderCircle, Plus, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveProduct } from "@/app/actions/admin";
import { ART_KEYS } from "@/components/art/device";
import type { Condition } from "@/lib/constants";
import { IPHONE_MODELS } from "@/lib/iphone-models";
import { parseKwacha } from "@/lib/money";
import { uploadPhoto } from "./upload";

/** Amounts are strings while they are being typed. */
export type EditVariant = { id: string | null; storage: string; colour: string; colourHex: string; condition: Condition; battery: string; sim: string; price: string; promo: string; stock: string; stockWas: number; isActive: boolean };
export type EditProduct = {
  id: string | null; name: string; slug: string; kind: "iphone" | "accessory"; categoryId: string; artKey: string; tagline: string; description: string;
  specs: { label: string; value: string }[]; status: "draft" | "active" | "archived"; isFeatured: boolean; isNewArrival: boolean; isBestSeller: boolean; isSample: boolean;
  seoTitle: string; seoDescription: string; variants: EditVariant[]; images: { url: string; alt: string; colour: string }[];
};
const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const blank = (): EditVariant => ({ id: null, storage: "", colour: "", colourHex: "#d9d9de", condition: "new", battery: "", sim: "", price: "", promo: "", stock: "0", stockWas: 0, isActive: true });
const box = "rounded-2xl border border-line bg-white p-5 sm:p-6";
const small = "field min-h-10 px-3 text-sm";

export function ProductEditor({ initial, categories }: { initial: EditProduct; categories: { id: string; slug: string; name: string; kind: "iphone" | "accessory" }[] }) {
  const router = useRouter();
  const [p, setP] = useState(initial);
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const [saving, start] = useTransition();
  const [uploading, setUploading] = useState(0);
  const [gen, setGen] = useState({ storages: [] as string[], colours: [] as string[], condition: "new" as Condition, price: {} as Record<string, string>, stock: "0" });
  const model = IPHONE_MODELS.find((m) => m.slug === p.slug) ?? IPHONE_MODELS.find((m) => m.name === p.name);
  const set = <K extends keyof EditProduct>(k: K, v: EditProduct[K]) => { setMsg(null); setP((x) => ({ ...x, [k]: v })); };
  const setV = (i: number, patch: Partial<EditVariant>) => set("variants", p.variants.map((v, j) => (j === i ? { ...v, ...patch } : v)));
  const colours = [...new Set(p.variants.map((v) => v.colour).filter(Boolean))];

  const pickModel = (slug: string) => {
    const m = IPHONE_MODELS.find((x) => x.slug === slug);
    if (!m) return;
    setP((x) => ({ ...x, name: m.name, slug: m.slug, kind: "iphone", artKey: m.art, specs: m.specs, categoryId: categories.find((c) => c.slug === m.category)?.id ?? x.categoryId }));
    setGen({ storages: [], colours: [], condition: "new", price: {}, stock: "0" });
  };
  const generate = () => {
    if (!model) return;
    const made = gen.storages.flatMap((s) => gen.colours.map((c) => ({ ...blank(), storage: s, colour: c, colourHex: model.colours.find(([n]) => n === c)![1], condition: gen.condition, price: gen.price[s] ?? "", stock: gen.stock })))
      .filter((n) => !p.variants.some((v) => v.storage === n.storage && v.colour === n.colour && v.condition === n.condition));
    set("variants", [...p.variants.filter((v) => v.id || v.price || v.colour || v.storage), ...made]);
  };
  const save = () => start(async () => {
    const money = (s: string) => (s.trim() ? parseKwacha(s) : null);
    for (const [i, v] of p.variants.entries()) {
      if (money(v.price) == null) return setMsg({ text: `Option ${i + 1} needs a price, for example 24500.`, bad: true });
      if (v.promo.trim() && money(v.promo) == null) return setMsg({ text: `The offer price of option ${i + 1} is not a valid amount.`, bad: true });
      if (!/^\d+$/.test(v.stock.trim())) return setMsg({ text: `The stock of option ${i + 1} must be a whole number.`, bad: true });
    }
    const r = await saveProduct({
      ...p, specs: p.specs.filter((s) => s.label.trim() && s.value.trim()), artKey: p.artKey || null,
      variants: p.variants.map(({ battery, promo, price, stock, ...v }) => ({ ...v, colourHex: v.colour ? v.colourHex : null, batteryHealth: battery.trim() ? Number(battery) : null, price: money(price), promoPrice: money(promo), stock: Number(stock) })),
    });
    if (r.error) return setMsg({ text: r.error, bad: true });
    if (!p.id) router.replace(`/admin/products/${r.id}?saved=1`); else { router.refresh(); setMsg({ text: "Saved. The shop is up to date." }); }
  });
  const upload = async (files: FileList | null) => {
    for (const f of [...(files ?? [])]) {
      setUploading((n) => n + 1);
      try { const url = await uploadPhoto(f); setP((x) => ({ ...x, images: [...x.images, { url, alt: "", colour: "" }] })); } catch (e) { setMsg({ text: (e as Error).message, bad: true }); }
      setUploading((n) => n - 1);
    }
  };
  const flip = (a: string[], v: string) => (a.includes(v) ? a.filter((x) => x !== v) : [...a, v]);
  const pill = (on: boolean) => `min-h-10 rounded-full border px-4 text-sm ${on ? "border-ink bg-ink text-white" : "border-line"}`;

  return (
    <div className="space-y-5 pb-28">
      <Link href="/admin/products" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" />Products</Link>
      <h1 className="text-3xl font-semibold">{p.id ? p.name || "Edit product" : "Add a product"}</h1>

      {!p.id && <section className={box}><h2 className="text-lg font-semibold">Start from an iPhone model</h2><p className="mt-1 mb-4 text-sm text-muted">Fills in the name, specifications and colours. For an accessory, skip this and choose “Accessory” below.</p>
        <select className="field max-w-sm" value={model?.slug ?? ""} onChange={(e) => pickModel(e.target.value)} aria-label="iPhone model"><option value="">Choose a model</option>{IPHONE_MODELS.map((m) => <option key={m.slug} value={m.slug}>{m.name}</option>)}</select></section>}

      <section className={`${box} grid gap-5 sm:grid-cols-2`}>
        <label><span className="field-label">Product name</span><input className="field" value={p.name} onChange={(e) => { const name = e.target.value; setP((x) => ({ ...x, name, slug: x.id || x.slug !== slugify(x.name) ? x.slug : slugify(name) })); }} /></label>
        <label><span className="field-label">Web address</span><input className="field" value={p.slug} onChange={(e) => set("slug", e.target.value)} /><span className="mt-1 block text-[13px] text-muted">/products/{p.slug || "…"}</span></label>
        <label><span className="field-label">Type</span><select className="field" value={p.kind} onChange={(e) => { const kind = e.target.value as EditProduct["kind"]; setP((x) => ({ ...x, kind, categoryId: categories.find((c) => c.kind === kind)?.id ?? "", artKey: kind === "accessory" ? "adapter" : "pro-square" })); }}><option value="iphone">iPhone</option><option value="accessory">Accessory</option></select></label>
        <label><span className="field-label">Category</span><select className="field" value={p.categoryId} onChange={(e) => set("categoryId", e.target.value)}>{categories.filter((c) => c.kind === p.kind).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label className="sm:col-span-2"><span className="field-label">Short line under the name (optional)</span><input className="field" maxLength={160} value={p.tagline} onChange={(e) => set("tagline", e.target.value)} /></label>
        <label className="sm:col-span-2"><span className="field-label">Description</span><textarea className="field" rows={5} value={p.description} onChange={(e) => set("description", e.target.value)} /></label>
      </section>

      <section className={box}>
        <h2 className="text-lg font-semibold">Photographs</h2><p className="mt-1 mb-4 text-sm text-muted">Use clear photos of the actual device. The first is the main photo. Choose a colour to show a photo only for that colour. Until you add photos the shop shows a drawing.</p>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-5">
          {p.images.map((img, i) => (
            <div key={img.url} className="space-y-2"><div className="relative aspect-square overflow-hidden rounded-xl bg-mist"><Image src={img.url} alt={img.alt} fill sizes="220px" className="object-contain" /></div>
              <select className={small} aria-label={`Colour of photo ${i + 1}`} value={img.colour} onChange={(e) => set("images", p.images.map((x, j) => (j === i ? { ...x, colour: e.target.value } : x)))}><option value="">All colours</option>{colours.map((c) => <option key={c}>{c}</option>)}</select>
              <div className="flex justify-between text-[13px]">{i > 0 ? <button type="button" className="link min-h-9" onClick={() => { const a = [...p.images]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; set("images", a); }}>Move earlier</button> : <span className="py-2 text-muted">Main photo</span>}<button type="button" className="min-h-9 text-bad" onClick={() => set("images", p.images.filter((_, j) => j !== i))}>Remove</button></div></div>
          ))}
          <label className="grid aspect-square place-items-center rounded-xl border-2 border-dashed border-line text-sm text-muted hover:border-soft has-focus-visible:outline-2"><span className="flex flex-col items-center gap-2">{uploading ? <LoaderCircle className="size-6 animate-spin" /> : <ImagePlus className="size-6" />}{uploading ? "Uploading" : "Add photos"}</span><input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { void upload(e.target.files); e.target.value = ""; }} /></label>
        </div>
      </section>

      <section className={box}>
        <h2 className="text-lg font-semibold">Options, prices and stock</h2><p className="mt-1 mb-4 text-sm text-muted">One row for each storage, colour and condition you sell. Prices are in Kwacha.</p>
        {model && (
          <details className="mb-5 rounded-xl bg-mist p-4" open={!p.id}><summary className="text-sm font-semibold">Add several {model.name} options at once</summary>
            <div className="mt-4 space-y-4 text-sm">
              <div><p className="mb-2">Storage</p><div className="flex flex-wrap gap-2">{model.storage.map((s) => <button key={s} type="button" aria-pressed={gen.storages.includes(s)} className={pill(gen.storages.includes(s))} onClick={() => setGen({ ...gen, storages: flip(gen.storages, s) })}>{s}</button>)}</div></div>
              <div><p className="mb-2">Colours</p><div className="flex flex-wrap gap-2">{model.colours.map(([c]) => <button key={c} type="button" aria-pressed={gen.colours.includes(c)} className={pill(gen.colours.includes(c))} onClick={() => setGen({ ...gen, colours: flip(gen.colours, c) })}>{c}</button>)}</div></div>
              <div className="flex flex-wrap gap-3">{gen.storages.map((s) => <label key={s}>{s} price<input inputMode="decimal" className={`${small} mt-1 block w-32`} value={gen.price[s] ?? ""} onChange={(e) => setGen({ ...gen, price: { ...gen.price, [s]: e.target.value } })} /></label>)}
                <label>Condition<select className={`${small} mt-1 block`} value={gen.condition} onChange={(e) => setGen({ ...gen, condition: e.target.value as Condition })}><option value="new">Brand New</option><option value="refurbished">Refurbished</option><option value="used">Used</option></select></label>
                <label>Stock of each<input inputMode="numeric" className={`${small} mt-1 block w-24`} value={gen.stock} onChange={(e) => setGen({ ...gen, stock: e.target.value })} /></label></div>
              <button type="button" className="btn-secondary btn-sm" disabled={!gen.storages.length || !gen.colours.length} onClick={generate}>Add {gen.storages.length * gen.colours.length || ""} options</button>
            </div></details>
        )}
        <div className="space-y-3">
          {p.variants.map((v, i) => (
            <fieldset key={v.id ?? `n${i}`} className={`rounded-xl border border-line p-3 text-[13px] ${v.isActive ? "" : "opacity-60"}`}><legend className="px-1 text-muted">Option {i + 1}</legend>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
                <label>Storage<input className={small} value={v.storage} placeholder="256GB" onChange={(e) => setV(i, { storage: e.target.value })} /></label>
                <label className="lg:col-span-2">Colour<span className="flex gap-1.5"><input className={small} value={v.colour} list="colours" onChange={(e) => { const c = model?.colours.find(([n]) => n === e.target.value); setV(i, { colour: e.target.value, ...(c ? { colourHex: c[1] } : {}) }); }} /><input type="color" aria-label={`Colour swatch of option ${i + 1}`} className="h-10 w-11 shrink-0 rounded-lg border border-line bg-white p-1" value={v.colourHex} onChange={(e) => setV(i, { colourHex: e.target.value })} /></span></label>
                <label>Condition<select className={small} value={v.condition} onChange={(e) => setV(i, { condition: e.target.value as Condition, ...(e.target.value === "new" ? { battery: "" } : {}) })}><option value="new">Brand New</option><option value="refurbished">Refurbished</option><option value="used">Used</option></select></label>
                <label>Price (K)<input className={small} inputMode="decimal" value={v.price} onChange={(e) => setV(i, { price: e.target.value })} /></label>
                <label>Offer price (K)<input className={small} inputMode="decimal" value={v.promo} placeholder="None" onChange={(e) => setV(i, { promo: e.target.value })} /></label>
                <label>Stock<input className={small} inputMode="numeric" value={v.stock} onChange={(e) => setV(i, { stock: e.target.value })} /></label>
                <label>Battery %<input className={small} inputMode="numeric" value={v.battery} disabled={v.condition === "new"} onChange={(e) => setV(i, { battery: e.target.value.replace(/\D/g, "").slice(0, 3) })} /></label>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2"><label className="flex items-center gap-2">SIM<input className={`${small} w-52`} list="sims" placeholder="Not shown" value={v.sim} onChange={(e) => setV(i, { sim: e.target.value })} /></label>
                <label className="flex min-h-10 items-center gap-2"><input type="checkbox" className="size-5 accent-ink" checked={v.isActive} onChange={(e) => setV(i, { isActive: e.target.checked })} />Show in shop</label>
                <button type="button" className="link min-h-10" onClick={() => setV(i, { stock: "0" })}>Mark sold out</button>
                <button type="button" className="inline-flex min-h-10 items-center gap-1.5 hover:text-brand" onClick={() => set("variants", [...p.variants.slice(0, i + 1), { ...v, id: null, stockWas: 0 }, ...p.variants.slice(i + 1)])}><Copy className="size-4" />Copy</button>
                <button type="button" className="inline-flex min-h-10 items-center gap-1.5 text-bad" onClick={() => set("variants", p.variants.filter((_, j) => j !== i))}><Trash2 className="size-4" />Remove</button></div>
            </fieldset>
          ))}
        </div>
        <datalist id="colours">{model?.colours.map(([c]) => <option key={c} value={c} />)}</datalist><datalist id="sims">{["Nano-SIM and eSIM", "eSIM only", "Dual nano-SIM"].map((s) => <option key={s} value={s} />)}</datalist>
        <button type="button" className="btn-secondary btn-sm mt-4" onClick={() => set("variants", [...p.variants, blank()])}><Plus className="size-4" />Add an option</button>
      </section>

      <section className={box}><h2 className="mb-4 text-lg font-semibold">Specifications</h2>
        <div className="space-y-2">{p.specs.map((s, i) => <div key={i} className="grid grid-cols-[1fr_2fr_auto] gap-2"><input className={small} aria-label="Specification name" value={s.label} onChange={(e) => set("specs", p.specs.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} /><input className={small} aria-label="Specification value" value={s.value} onChange={(e) => set("specs", p.specs.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} /><button type="button" aria-label={`Remove ${s.label || "specification"}`} className="grid size-10 place-items-center text-muted hover:text-bad" onClick={() => set("specs", p.specs.filter((_, j) => j !== i))}><Trash2 className="size-4" /></button></div>)}</div>
        <button type="button" className="btn-secondary btn-sm mt-3" onClick={() => set("specs", [...p.specs, { label: "", value: "" }])}><Plus className="size-4" />Add a line</button></section>

      <section className={`${box} grid gap-6 sm:grid-cols-2`}>
        <div className="space-y-3 text-sm"><h2 className="text-lg font-semibold">Labels</h2>
          {([["isFeatured", "Featured on the homepage"], ["isNewArrival", "New arrival"], ["isBestSeller", "Best seller"], ["isSample", "Sample data (cannot be bought with live payments)"]] as const).map(([k, l]) => <label key={k} className="flex min-h-9 items-center gap-3"><input type="checkbox" className="size-5 accent-ink" checked={p[k]} onChange={(e) => set(k, e.target.checked)} />{l}</label>)}
          <label className="block pt-2"><span className="field-label">Drawing used until photos are added</span><select className={small} value={p.artKey} onChange={(e) => set("artKey", e.target.value)}>{ART_KEYS.map((a) => <option key={a} value={a}>{a.replace("-", " ")}</option>)}</select></label></div>
        <div className="space-y-4"><h2 className="text-lg font-semibold">Google listing (optional)</h2>
          <label className="block"><span className="field-label">Title</span><input className="field text-sm" maxLength={70} value={p.seoTitle} placeholder={`${p.name || "Product"} Price in Zambia`} onChange={(e) => set("seoTitle", e.target.value)} /></label>
          <label className="block"><span className="field-label">Description</span><textarea className="field text-sm" rows={3} maxLength={170} value={p.seoDescription} onChange={(e) => set("seoDescription", e.target.value)} /></label></div>
      </section>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-4 py-3 backdrop-blur lg:left-60"><div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-end gap-3">
        {msg && <p role={msg.bad ? "alert" : "status"} className={`mr-auto text-sm ${msg.bad ? "text-bad" : "text-good"}`}>{msg.text}</p>}
        <select className={`${small} w-auto`} aria-label="Visibility" value={p.status} onChange={(e) => set("status", e.target.value as EditProduct["status"])}><option value="draft">Draft (hidden)</option><option value="active">Active (in the shop)</option><option value="archived">Archived</option></select>
        <button type="button" className="btn-primary btn-sm" disabled={saving || uploading > 0} onClick={save}>{saving && <LoaderCircle className="size-4 animate-spin" />}Save product</button></div></div>
    </div>
  );
}
