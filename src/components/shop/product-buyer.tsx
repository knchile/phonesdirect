"use client";
import { ChevronLeft, ChevronRight, LoaderCircle, Minus, Plus, Share2, X, ZoomIn } from "lucide-react";
import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import { buyNow } from "@/app/actions/cart";
import { ProductArt } from "@/components/art/device";
import { WhatsAppIcon } from "@/components/ui/icons";
import { CONDITION_LABEL, MAX_QTY, type Condition } from "@/lib/constants";
import { formatK } from "@/lib/money";
import { whatsappUrl } from "@/lib/phone";
import { storageSize } from "@/lib/variant";
import { AddToBag } from "./add-to-bag";
import { toast } from "./toaster";

export type BuyerVariant = {
  id: string; storage: string | null; colour: string | null; colourHex: string | null; condition: Condition;
  batteryHealth: number | null; sim: string | null; price: number; promoPrice: number | null; stock: number;
};
type Img = { id: string; url: string; alt: string; colour: string | null };
type Props = {
  product: { name: string; slug: string; kind: "iphone" | "accessory"; artKey: string | null; tagline: string; isSample: boolean };
  variants: BuyerVariant[]; images: Img[]; initialId: string; url: string; whatsapp: string;
};
type Dim = "condition" | "storage" | "colour";

export function ProductBuyer({ product, variants, images, initialId, url, whatsapp }: Props) {
  const [id, setId] = useState(initialId);
  const [qty, setQty] = useState(1);
  const [buying, start] = useTransition();
  const v = variants.find((x) => x.id === id) ?? variants[0];
  const values = (d: Dim) => [...new Set(variants.map((x) => x[d]))].filter((x) => x != null);

  /** Keep as many of the other choices as possible, preferring something in stock. */
  const nearest = (d: Dim, value: string) => variants.filter((x) => x[d] === value).map((x) => ({
    x, score: (["condition", "storage", "colour"] as Dim[]).filter((o) => o !== d && x[o] === v[o]).length * 2 + (x.stock > 0 ? 1 : 0),
  })).sort((a, b) => b.score - a.score)[0].x;
  const choose = (nv: BuyerVariant) => {
    setId(nv.id); setQty((q) => Math.max(1, Math.min(q, nv.stock || 1)));
    window.history.replaceState(null, "", `?v=${nv.id}`);
  };
  /** Would this choice, with the others unchanged, be in stock? */
  const ok = (d: Dim, value: string) => variants.some((x) => x[d] === value && (["condition", "storage", "colour"] as Dim[]).every((o) => o === d || x[o] === v[o]) && x.stock > 0);
  // Used phones can share colour and storage but differ in battery health or SIM.
  const units = variants.filter((x) => x.condition === v.condition && x.storage === v.storage && x.colour === v.colour);
  const price = v.promoPrice ?? v.price;
  const label = [product.name, v.storage, v.colour].filter(Boolean).join(", ");

  const option = (on: boolean, faded: boolean) => `min-h-12 rounded-xl border px-4 text-left text-[15px] transition ${on ? "border-ink ring-1 ring-ink" : "border-line hover:border-soft"} ${faded && !on ? "text-soft" : ""}`;
  return (
    <div className="grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
      <Gallery key={v.colour ?? ""} images={images} colour={v.colour} hex={v.colourHex} product={product} />
      <div className="lg:pt-6">
        <h1 className="text-4xl font-semibold sm:text-5xl">{product.name}</h1>
        {product.tagline && <p className="mt-3 text-[17px] text-muted">{product.tagline}</p>}
        <div className="mt-5" aria-live="polite">
          <p className="flex flex-wrap items-baseline gap-x-3 text-3xl font-semibold tabular-nums">
            {formatK(price)}
            {v.promoPrice != null && <><s className="text-lg font-normal text-muted"><span className="sr-only">Was </span>{formatK(v.price)}</s><span className="chip bg-brand text-white">Save {formatK(v.price - v.promoPrice)}</span></>}
          </p>
          <p className={`mt-2 text-[15px] ${v.stock === 0 ? "text-muted" : v.stock <= 2 ? "text-warn" : "text-good"}`}>{v.stock === 0 ? "Sold out in this option" : v.stock <= 2 ? `Only ${v.stock} left` : "In stock"}</p>
        </div>
        {product.isSample && <p className="mt-5 rounded-xl bg-[#ffe9b8] px-4 py-3 text-sm text-[#5c3c00]">Sample listing. This price and stock level are placeholders.</p>}

        <div className="mt-8 space-y-7">
          {values("colour").length > 0 && (
            <fieldset>
              <legend className="mb-3 text-[15px]"><span className="font-semibold">Colour</span> <span className="text-muted">{v.colour}</span></legend>
              <div className="flex flex-wrap gap-3">
                {values("colour").map((c) => {
                  const hex = variants.find((x) => x.colour === c)?.colourHex ?? "#ccc", on = c === v.colour;
                  return <button key={c} type="button" aria-label={`${c}${ok("colour", c) ? "" : ", not in stock with these options"}`} aria-pressed={on} onClick={() => choose(nearest("colour", c))}
                    className={`grid size-11 place-items-center rounded-full ring-offset-2 transition ${on ? "ring-2 ring-ink" : "hover:ring-1 hover:ring-soft"} ${ok("colour", c) ? "" : "opacity-40"}`}><span className="size-9 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.15)]" style={{ background: hex }} /></button>;
                })}
              </div>
            </fieldset>
          )}
          {values("storage").length > 0 && (
            <fieldset>
              <legend className="mb-3 text-[15px] font-semibold">Storage</legend>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {values("storage").sort((a, b) => storageSize(a) - storageSize(b)).map((s) => {
                  const n = nearest("storage", s);
                  return <button key={s} type="button" aria-pressed={s === v.storage} onClick={() => choose(n)} className={`${option(s === v.storage, !ok("storage", s))} py-2.5`}>
                    <span className="block font-medium">{s}</span><span className="block text-[13px] text-muted tabular-nums">{formatK(n.promoPrice ?? n.price)}</span></button>;
                })}
              </div>
            </fieldset>
          )}
          {values("condition").length > 1 && (
            <fieldset>
              <legend className="mb-3 text-[15px] font-semibold">Condition</legend>
              <div className="flex flex-wrap gap-2.5">{values("condition").map((c) => <button key={c} type="button" aria-pressed={c === v.condition} onClick={() => choose(nearest("condition", c))} className={option(c === v.condition, !ok("condition", c))}>{CONDITION_LABEL[c as Condition]}</button>)}</div>
            </fieldset>
          )}
          {units.length > 1 && (
            <fieldset>
              <legend className="mb-3 text-[15px] font-semibold">Choose the exact device</legend>
              <div className="grid gap-2.5">{units.map((u) => (
                <button key={u.id} type="button" aria-pressed={u.id === v.id} onClick={() => choose(u)} className={`${option(u.id === v.id, u.stock === 0)} flex items-center justify-between gap-3 py-2.5`}>
                  <span>{[u.batteryHealth && `${u.batteryHealth}% battery health`, u.sim].filter(Boolean).join(", ") || CONDITION_LABEL[u.condition]}</span>
                  <span className="tabular-nums">{u.stock ? formatK(u.promoPrice ?? u.price) : "Sold out"}</span>
                </button>))}</div>
            </fieldset>
          )}
        </div>

        <dl className="mt-7 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-y border-line py-5 text-[15px]">
          <dt className="text-muted">Condition</dt><dd>{CONDITION_LABEL[v.condition]}</dd>
          {v.batteryHealth != null && <><dt className="text-muted">Battery health</dt><dd>{v.batteryHealth}%</dd></>}
          {v.sim && <><dt className="text-muted">SIM</dt><dd>{v.sim}</dd></>}
        </dl>

        <div className="mt-6 flex flex-col gap-3">
          <div className="flex gap-3">
            <div className="flex items-center rounded-full border border-line" role="group" aria-label="Quantity">
              <button type="button" className="grid size-12 place-items-center disabled:opacity-30" aria-label="One fewer" disabled={qty <= 1} onClick={() => setQty(qty - 1)}><Minus className="size-4" /></button>
              <span className="w-6 text-center tabular-nums" aria-live="polite">{qty}</span>
              <button type="button" className="grid size-12 place-items-center disabled:opacity-30" aria-label="One more" disabled={qty >= Math.min(v.stock, MAX_QTY)} onClick={() => setQty(qty + 1)}><Plus className="size-4" /></button>
            </div>
            <AddToBag variantId={v.id} quantity={qty} disabled={v.stock === 0} className="btn-secondary flex-1 border-ink" />
          </div>
          <button type="button" className="btn-primary" disabled={v.stock === 0 || buying}
            onClick={() => start(async () => { const r = await buyNow(v.id, qty); if (r && !r.ok) toast(r.error, "error"); })}>
            {buying && <LoaderCircle className="size-4 animate-spin" />}Buy Now
          </button>
          <a className="btn text-[#127a3b] hover:bg-mist" target="_blank" rel="noopener" href={whatsappUrl(whatsapp, `Hello Phones Direct, I would like to ask about the ${label} (${CONDITION_LABEL[v.condition]}).\n${url}?v=${v.id}`)}>
            <WhatsAppIcon className="size-5" />{product.kind === "iphone" ? "Ask About This iPhone" : "Ask About This Product"}
          </a>
          <button type="button" className="btn text-muted hover:text-ink" onClick={async () => {
            const data = { title: product.name, text: `${label}, ${formatK(price)}`, url: `${url}?v=${v.id}` };
            try { if (navigator.share) await navigator.share(data); else { await navigator.clipboard.writeText(data.url); toast("Link copied"); } } catch { /* closed by the user */ }
          }}><Share2 className="size-4" />Share</button>
        </div>
      </div>
    </div>
  );
}

function Gallery({ images, colour, hex, product }: { images: Img[]; colour: string | null; hex: string | null; product: Props["product"] }) {
  // This colour's photographs first, then general ones. Other colours only when nothing else exists.
  const own = images.filter((i) => i.colour === colour), general = images.filter((i) => !i.colour);
  const shown = own.length || general.length ? [...own, ...general] : images;
  const art = shown.length ? [] : product.kind === "iphone" ? (["back", "front"] as const) : (["back"] as const);
  const n = shown.length || art.length;
  const [i, setI] = useState(0);
  const zoom = useRef<HTMLDialogElement>(null);
  const touch = useRef(0);
  const go = (d: number) => setI((x) => (x + d + n) % n);
  const alt = [product.name, colour].filter(Boolean).join(" in ");
  const view = (k: number, sizes: string, cls = "") => shown.length
    ? <Image src={shown[k].url} alt={shown[k].alt || `${alt}, photo ${k + 1}`} fill sizes={sizes} preload={k === 0} className={`object-contain ${cls}`} />
    : <ProductArt art={product.artKey} hex={hex} view={art[k]} title={`${alt}, ${art[k]}`} className={`h-full w-full drop-shadow-[0_24px_34px_rgb(17_17_17/0.2)] ${cls}`} />;
  return (
    <div className="lg:sticky lg:top-24 lg:self-start">
      <div className="card relative aspect-square overflow-hidden sm:aspect-[5/5]" onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - touch.current; if (n > 1 && Math.abs(d) > 45) go(d < 0 ? 1 : -1); }}>
        <button type="button" className="fade absolute inset-7 cursor-zoom-in sm:inset-12" key={i} aria-label="Enlarge image" onClick={() => zoom.current?.showModal()}>{view(i, "(min-width:1024px) 640px, 100vw")}</button>
        <span className="pointer-events-none absolute right-4 bottom-4 grid size-10 place-items-center rounded-full bg-white/80"><ZoomIn className="size-4" /></span>
      </div>
      {!shown.length && <p className="mt-3 text-center text-[13px] text-muted">Illustration. Ask us on WhatsApp for photos of the actual device.</p>}
      {n > 1 && (
        <div className="mt-4 flex gap-3 overflow-x-auto p-1">
          {Array.from({ length: n }, (_, k) => (
            <button key={k} type="button" aria-label={`Image ${k + 1} of ${n}`} aria-current={k === i} onClick={() => setI(k)} className={`relative size-20 shrink-0 overflow-hidden rounded-2xl bg-mist p-2.5 transition ${k === i ? "ring-2 ring-ink" : "opacity-65 hover:opacity-100"}`}>{view(k, "80px")}</button>
          ))}
        </div>
      )}
      <dialog ref={zoom} aria-label={`${product.name} images`} className="fixed inset-0 m-0 h-dvh w-full bg-white p-0">
        <div className="relative h-dvh w-full overflow-auto overscroll-contain"><div className="relative mx-auto h-[165dvh] w-[165vw] p-8 sm:h-dvh sm:w-full">{view(i, "165vw")}</div></div>
        <button type="button" className="fixed top-4 right-4 grid size-12 place-items-center rounded-full bg-mist" aria-label="Close" onClick={() => zoom.current?.close()}><X className="size-5" /></button>
        {n > 1 && <>
          <button type="button" className="fixed top-1/2 left-4 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-mist" aria-label="Previous image" onClick={() => go(-1)}><ChevronLeft className="size-5" /></button>
          <button type="button" className="fixed top-1/2 right-4 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-mist" aria-label="Next image" onClick={() => go(1)}><ChevronRight className="size-5" /></button>
        </>}
      </dialog>
    </div>
  );
}
