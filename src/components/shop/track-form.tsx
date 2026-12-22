"use client";
import { trackOrder } from "@/app/actions/account";
import { useActionForm } from "@/components/ui/use-action-form";
import { Submit } from "@/components/ui/submit";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/constants";
import { dateTime } from "@/lib/dates";
import { OrderProgress } from "./order-progress";
import { Field } from "./payment-fields";

export function TrackForm() {
  const [state, onSubmit, busy] = useActionForm(trackOrder, {});
  const o = state.order;
  return (
    <>
      <form onSubmit={onSubmit} className="grid items-start gap-4 sm:grid-cols-[1fr_1fr_auto]" noValidate>
        <Field name="number" label="Order number" placeholder="PD-2026-00001" autoCapitalize="characters" autoComplete="off" />
        <Field name="phone" label="Phone number" type="tel" inputMode="tel" autoComplete="tel" placeholder="0964 790 638" />
        <Submit busy={busy} className="btn-primary sm:mt-[26px]">Track Order</Submit>
      </form>
      {state.error && <p role="alert" className="mt-5 text-[15px] text-bad">{state.error}</p>}
      {o && (
        <section className="rise mt-12" aria-live="polite">
          <h2 className="text-2xl font-semibold">{o.number}</h2>
          <p className="mt-1 text-muted">Placed {dateTime(o.placed)}. {ORDER_STATUS_LABEL[o.status]}.</p>
          {!["pending_payment", "payment_processing"].includes(o.status) && <div className="card mt-6 p-6 sm:p-9"><OrderProgress status={o.status} fulfilment={o.fulfilment} /></div>}
          <div className="mt-8 grid gap-8 text-[15px] sm:grid-cols-2">
            <div><h3 className="font-semibold">Items</h3><ul className="mt-2 space-y-2">{o.items.map((i, k) => <li key={k}>{i.quantity} × {i.name}<span className="block text-[13px] text-muted">{i.label}</span></li>)}</ul></div>
            <div><h3 className="font-semibold">History</h3><ol className="mt-2 space-y-2">{o.history.map((h, k) => <li key={k}>{ORDER_STATUS_LABEL[h.label as OrderStatus]}<span className="block text-[13px] text-muted">{dateTime(h.at)}</span></li>)}</ol></div>
          </div>
        </section>
      )}
    </>
  );
}
