import { ArrowLeft, TriangleAlert } from "lucide-react";
import { asc, inArray } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { addOrderNote, recheckPayment, resolveReview, setOrderStatus } from "@/app/actions/admin";
import { OrderBadge, Panel, PayBadge, TestBadge } from "@/components/admin/bits";
import { ActionForm, QuickForm, Text, Toggle } from "@/components/admin/ui";
import { db } from "@/db";
import { adminUsers, paymentTransactions } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { allowedTransitions, ORDER_STATUS_LABEL, PAYMENT_METHOD_LABEL } from "@/lib/constants";
import { dateTime } from "@/lib/dates";
import { formatK } from "@/lib/money";
import { displayPhone, whatsappUrl } from "@/lib/phone";
import { getOrderDetail } from "@/services/orders";

export const metadata: Metadata = { title: "Order" };
export default async function Page({ params }: PageProps<"/admin/orders/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const d = z.uuid().safeParse(id).success ? await getOrderDetail({ id }) : null;
  if (!d) notFound();
  const { order: o, items, delivery, payments, events } = d;
  const [admins, log] = await Promise.all([
    db.select({ id: adminUsers.id, name: adminUsers.name }).from(adminUsers),
    payments.length ? db.select().from(paymentTransactions).where(inArray(paymentTransactions.paymentId, payments.map((p) => p.id))).orderBy(asc(paymentTransactions.id)) : [],
  ]);
  const next = allowedTransitions(o.status, o.fulfilment), forward = next.filter((s) => s !== "refunded" && s !== "cancelled");
  return (
    <>
      <Link href="/admin/orders" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" />Orders</Link>
      <div className="mt-3 mb-6 flex flex-wrap items-center gap-3"><h1 className="text-3xl font-semibold">{o.number}</h1><OrderBadge s={o.status} />{o.isTest && <TestBadge />}<span className="text-sm text-muted">{dateTime(o.createdAt)}</span></div>
      {o.needsReview && <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#fdeceb] p-5 text-[15px] text-bad"><p className="flex max-w-2xl gap-3"><TriangleAlert className="mt-0.5 size-5 shrink-0" />{events.filter((e) => e.type === "system").at(-1)?.message}</p><QuickForm action={resolveReview} values={{ id: o.id }} className="btn-secondary btn-sm">I have dealt with this</QuickForm></div>}
      <div className="grid items-start gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-5">
          <Panel title="Items"><ul>{items.map((i) => <li key={i.id} className="flex justify-between gap-4 border-b border-line py-3 text-sm"><span><span className="font-medium">{i.quantity} × {i.productName}</span><span className="block text-muted">{i.variantLabel}</span></span><span className="tabular-nums">{formatK(i.lineTotal)}</span></li>)}</ul>
            <dl className="mt-3 space-y-1.5 text-sm tabular-nums"><div className="flex justify-between text-muted"><dt>Subtotal</dt><dd>{formatK(o.subtotal)}</dd></div><div className="flex justify-between text-muted"><dt>Delivery</dt><dd>{formatK(o.deliveryFee)}</dd></div><div className="flex justify-between text-base font-semibold"><dt>Total</dt><dd>{formatK(o.total)}</dd></div></dl></Panel>
          <Panel title="Payments">{payments.length ? payments.map((p) => (
            <div key={p.id} className="border-b border-line py-4 text-sm first:pt-0 last:border-0 last:pb-0">
              <div className="flex flex-wrap items-center gap-3"><PayBadge s={p.status} /><span className="font-medium">{PAYMENT_METHOD_LABEL[p.method]}, {displayPhone(p.payerPhone)}</span><span className="tabular-nums">{formatK(p.amount)}</span></div>
              <dl className="mt-3 grid gap-x-6 gap-y-1 text-[13px] sm:grid-cols-[auto_1fr]"><dt className="text-muted">Reference</dt><dd className="break-all">{p.reference}</dd><dt className="text-muted">Gateway reference</dt><dd className="break-all">{p.gatewayReference ?? "None yet"}</dd><dt className="text-muted">Environment</dt><dd>{p.environment}</dd>{p.failureReason && <><dt className="text-muted">Reason</dt><dd>{p.failureReason}</dd></>}</dl>
              <details className="mt-3 text-[13px]"><summary className="link">Gateway log</summary><ol className="mt-2 space-y-1.5">{log.filter((l) => l.paymentId === p.id).map((l) => <li key={l.id} className="text-muted">{dateTime(l.createdAt)}: {l.source.replace("_", " ")}, {l.gatewayStatus}{l.httpStatus ? ` (HTTP ${l.httpStatus})` : ""}{l.message ? `, ${l.message}` : ""}</li>)}</ol></details>
              {p.status !== "successful" && <ActionForm action={recheckPayment} submit="Check with Lipila now" button="btn-secondary btn-sm" className="mt-3"><input type="hidden" name="id" value={p.id} /></ActionForm>}
            </div>)) : <p className="text-sm text-muted">No payment was started.</p>}</Panel>
          <Panel title="History and notes"><ol className="space-y-3 text-sm">{events.map((e) => <li key={e.id} className={e.type === "note" ? "rounded-xl bg-brand-tint px-4 py-3" : ""}><span className="whitespace-pre-line">{e.message}</span><span className="block text-[13px] text-muted">{dateTime(e.createdAt)}{e.adminId && `, ${admins.find((a) => a.id === e.adminId)?.name ?? "former administrator"}`}</span></li>)}</ol>
            <ActionForm action={addOrderNote} submit="Add note" button="btn-secondary btn-sm" className="mt-5 space-y-3 border-t border-line pt-5"><input type="hidden" name="id" value={o.id} /><Text label="Internal note" name="note" rows={2} hint="Customers never see notes." /></ActionForm></Panel>
        </div>
        <div className="space-y-5">
          <Panel title="Update order">
            {forward.length > 0 && <div className="space-y-3">{forward.map((s, i) => <ActionForm key={s} action={setOrderStatus} submit={s === "processing" && ["ready_for_collection", "out_for_delivery"].includes(o.status) ? "Back to Processing Order" : `Mark as ${ORDER_STATUS_LABEL[s]}`} button={i === 0 ? "btn-primary btn-sm" : "btn-secondary btn-sm"} className="space-y-2"><input type="hidden" name="id" value={o.id} /><input type="hidden" name="to" value={s} /></ActionForm>)}</div>}
            {next.includes("cancelled") && <ActionForm action={setOrderStatus} submit="Cancel order" button="btn-secondary btn-sm text-bad" confirm="Cancel this order and return the items to stock?"><input type="hidden" name="id" value={o.id} /><input type="hidden" name="to" value="cancelled" /></ActionForm>}
            {next.includes("refunded") && <details className="mt-5 border-t border-line pt-4 text-sm"><summary className="text-bad">Record a refund</summary><ActionForm action={setOrderStatus} submit="Mark as refunded" button="btn-secondary btn-sm text-bad" className="mt-3 space-y-4" confirm="Have you already sent the money back to the customer?"><p className="text-muted">This only records the refund. Send the money to the customer yourself first.</p><input type="hidden" name="id" value={o.id} /><input type="hidden" name="to" value="refunded" /><Toggle name="restock" label="Return the items to stock" /></ActionForm></details>}
            {!next.length && <p className="text-sm text-muted">{o.status === "payment_processing" ? "Waiting for the customer to approve the payment. Orders become Paid only when Lipila confirms it." : "Nothing left to do on this order."}</p>}
          </Panel>
          <Panel title="Customer"><p className="text-sm leading-relaxed"><span className="font-medium">{o.customerName}</span><br /><a className="link" href={`tel:+${o.customerPhone}`}>{displayPhone(o.customerPhone)}</a>{o.customerEmail && <><br /><a className="link break-all" href={`mailto:${o.customerEmail}`}>{o.customerEmail}</a></>}</p><a className="btn-secondary btn-sm mt-4" target="_blank" rel="noopener" href={whatsappUrl(o.customerPhone, `Hello ${o.customerName}, this is Phones Direct about your order ${o.number}.`)}>Message on WhatsApp</a></Panel>
          <Panel title={o.fulfilment === "delivery" ? "Deliver to" : "Collection"}><p className="text-sm leading-relaxed whitespace-pre-line">{delivery ? `${delivery.address}\n${delivery.town}\n${delivery.province} Province` : "The customer will collect this order."}</p>{delivery?.instructions && <p className="mt-3 rounded-xl bg-mist px-4 py-3 text-sm whitespace-pre-line">{delivery.instructions}</p>}</Panel>
        </div>
      </div>
    </>
  );
}
