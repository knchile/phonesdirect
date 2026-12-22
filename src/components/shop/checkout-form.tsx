"use client";
import { CircleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { submitCheckout } from "@/app/actions/checkout";
import { useActionForm } from "@/components/ui/use-action-form";
import { Submit } from "@/components/ui/submit";
import { PROVINCES } from "@/lib/constants";
import { formatK } from "@/lib/money";
import { displayPhone } from "@/lib/phone";
import { Field, PaymentFields } from "./payment-fields";

type Props = {
  orderKey: string; subtotal: number; lines: { id: string; name: string; label: string; quantity: number; total: number }[];
  zones: { province: string; fee: number; estimate: string }[]; delivery: boolean; collection: boolean; collectionInfo: string; address: string;
  customer: { name: string; phone: string; email: string | null; address: string | null; town: string | null; province: string | null } | null;
  province: string; blocked: boolean; whatsappHref: string | null;
};

export function CheckoutForm(p: Props) {
  const [state, onSubmit, busy] = useActionForm(submitCheckout, {});
  const canDeliver = p.delivery && p.zones.length > 0;
  const [how, setHow] = useState<"delivery" | "collection">(canDeliver && (p.province || !p.collection) ? "delivery" : "collection");
  const [province, setProvince] = useState(p.province || p.customer?.province || "");
  const zone = p.zones.find((z) => z.province === province);
  const fee = how === "delivery" ? zone?.fee : 0;
  const total = p.subtotal + (fee ?? 0);
  const e = state.fields;
  const alert = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (state.error) { alert.current?.scrollIntoView({ block: "center" }); alert.current?.focus({ preventScroll: true }); } }, [state]);
  const choice = (on: boolean) => `flex-1 rounded-xl border p-4 transition has-focus-visible:outline-2 has-focus-visible:outline-brand ${on ? "border-ink ring-1 ring-ink" : "border-line hover:border-soft"}`;

  return (
    <form onSubmit={onSubmit} className="grid gap-10 lg:grid-cols-[1fr_400px] lg:gap-16" noValidate>
      <input type="hidden" name="key" value={p.orderKey} /><input type="hidden" name="expectedTotal" value={total} />
      <div className="space-y-12">
        {state.error && <p ref={alert} tabIndex={-1} role="alert" className="flex gap-3 rounded-xl bg-[#fdeceb] px-4 py-3.5 text-[15px] text-bad outline-none"><CircleAlert className="mt-0.5 size-5 shrink-0" />{state.error}</p>}
        <section>
          <h2 className="mb-5 text-2xl font-semibold">Your details</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2"><Field name="name" label="Full name" autoComplete="name" error={e?.name} defaultValue={p.customer?.name} /></div>
            <Field name="phone" label="Phone number" type="tel" inputMode="tel" autoComplete="tel" placeholder="0964 790 638" error={e?.phone} hint="We call or message this number about your order." defaultValue={p.customer ? displayPhone(p.customer.phone) : ""} />
            <Field name="email" label="Email" optional type="email" inputMode="email" autoComplete="email" error={e?.email} defaultValue={p.customer?.email ?? ""} />
          </div>
        </section>
        <section>
          <h2 className="mb-5 text-2xl font-semibold">Collection or delivery</h2>
          <fieldset className="flex gap-3"><legend className="sr-only">How would you like to get it?</legend>
            {p.collection && <label className={choice(how === "collection")}><input type="radio" className="sr-only" name="fulfilment" value="collection" checked={how === "collection"} onChange={() => setHow("collection")} /><span className="block font-semibold">Collect</span><span className="text-[13px] text-muted">Free</span></label>}
            {canDeliver && <label className={choice(how === "delivery")}><input type="radio" className="sr-only" name="fulfilment" value="delivery" checked={how === "delivery"} onChange={() => setHow("delivery")} /><span className="block font-semibold">Deliver</span><span className="text-[13px] text-muted">{zone && how === "delivery" ? (zone.fee ? formatK(zone.fee) : "Free") : "Fee by province"}</span></label>}
          </fieldset>
          {how === "collection" ? <p className="mt-4 text-[15px] leading-relaxed whitespace-pre-line text-muted">{p.collectionInfo}{p.address && `\n${p.address}`}</p> : (
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2"><Field name="address" label="Delivery address" autoComplete="street-address" placeholder="Plot number, street, area or landmark" error={e?.address} defaultValue={p.customer?.address ?? ""} /></div>
              <Field name="town" label="Town or city" autoComplete="address-level2" error={e?.town} defaultValue={p.customer?.town ?? ""} />
              <div><label htmlFor="province" className="field-label">Province</label>
                <select id="province" name="province" className={`field ${e?.province ? "border-bad" : ""}`} value={province} onChange={(x) => setProvince(x.target.value)}>
                  <option value="">Choose</option>
                  {PROVINCES.map((n) => { const z = p.zones.find((q) => q.province === n); return <option key={n} value={n} disabled={!z}>{n}{z ? "" : " (not served yet)"}</option>; })}
                </select>
                {e?.province ? <p className="mt-1.5 text-[13px] text-bad">{e.province}</p> : zone?.estimate && <p className="mt-1.5 text-[13px] text-muted">{zone.estimate}</p>}
              </div>
              <div className="sm:col-span-2"><label htmlFor="instructions" className="field-label">Delivery instructions <span className="font-normal text-muted">(optional)</span></label><textarea id="instructions" name="instructions" rows={3} maxLength={500} className="field" /></div>
            </div>
          )}
        </section>
        <section>
          <h2 className="mb-5 text-2xl font-semibold">Payment</h2>
          {p.whatsappHref ? (
            <div className="card p-6"><p className="font-medium">Mobile money checkout is not active yet.</p><p className="mt-1 text-[15px] text-muted">Send us your bag on WhatsApp and we will help you complete the order. You have not been charged.</p></div>
          ) : <PaymentFields errors={e} defaultPhone={p.customer ? displayPhone(p.customer.phone) : ""} />}
        </section>
      </div>

      <aside className="card h-fit p-6 sm:p-8 lg:sticky lg:top-24" aria-label="Order summary">
        <h2 className="text-xl font-semibold">Your order</h2>
        <ul className="mt-4">{p.lines.map((l) => <li key={l.id} className="flex justify-between gap-4 border-b border-line py-3.5 text-[15px]"><div><p className="font-medium">{l.quantity > 1 && `${l.quantity} × `}{l.name}</p><p className="text-[13px] text-muted">{l.label}</p></div><p className="tabular-nums">{formatK(l.total)}</p></li>)}</ul>
        <dl className="mt-4 space-y-2.5 text-[15px] tabular-nums">
          <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatK(p.subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">{how === "delivery" ? "Delivery" : "Collection"}</dt><dd>{fee == null ? "Choose a province" : fee ? formatK(fee) : "Free"}</dd></div>
          <div className="flex justify-between border-t border-line pt-4 text-xl font-semibold"><dt>Total</dt><dd>{formatK(total)}</dd></div>
        </dl>
        {p.whatsappHref ? <a href={p.whatsappHref} target="_blank" rel="noopener" className="btn-primary mt-6 w-full">Order on WhatsApp</a>
          : p.blocked ? <p className="mt-6 text-sm text-bad">An item in your bag is no longer available in that quantity. <Link className="underline" href="/cart">Go to your bag</Link></p>
          : <Submit busy={busy} className="btn-primary mt-6 w-full">Pay {formatK(total)}</Submit>}
        <p className="mt-4 text-[13px] leading-relaxed text-muted">By ordering you agree to our <Link href="/terms" target="_blank" className="underline">terms</Link> and <Link href="/privacy" target="_blank" className="underline">privacy policy</Link>. We never ask for your mobile money PIN.</p>
      </aside>
    </form>
  );
}
