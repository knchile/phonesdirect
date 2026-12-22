import { CircleCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderProgress } from "@/components/shop/order-progress";
import { PaymentWait, RetryPayment } from "@/components/shop/payment-wait";
import { PAYMENT_METHOD_LABEL } from "@/lib/constants";
import { explainFailure } from "@/lib/payment-messages";
import { formatK } from "@/lib/money";
import { displayPhone, whatsappUrl } from "@/lib/phone";
import { getOrderDetail } from "@/services/orders";
import { getSettings } from "@/services/settings";

export const metadata: Metadata = { title: "Your Order", robots: { index: false } };

export default async function Page({ params }: PageProps<"/order/[token]">) {
  const [d, s] = await Promise.all([getOrderDetail({ accessToken: (await params).token }), getSettings()]);
  if (!d) notFound();
  const { order, items, delivery, payments } = d;
  const last = payments[0], paid = payments.find((p) => p.status === "successful");
  const help = whatsappUrl(s.whatsapp, `Hello ${s.storeName}, I need help with order ${order.number}.`);
  const mismatch = last?.status === "mismatch";
  return (
    <div className="wrap max-w-[920px] pt-14 sm:pt-20">
      {mismatch ? (
        <><h1 className="text-4xl font-semibold sm:text-5xl">We are checking your payment.</h1><p className="mt-4 max-w-lg text-[17px] text-muted">The amount received does not match this order, so a person needs to look at it. Please do not pay again. Message us and quote {order.number}.</p></>
      ) : order.status === "payment_processing" && last ? (
        <PaymentWait token={order.accessToken} phone={displayPhone(last.payerPhone)} since={last.createdAt.toISOString()} mtn={last.method === "mtn_momo"} />
      ) : order.status === "pending_payment" ? (
        <>
          <h1 className="text-4xl font-semibold sm:text-5xl">{last ? "The payment did not go through." : "Complete your payment."}</h1>
          <p className="mt-4 max-w-lg text-[17px] leading-relaxed text-muted">{last?.status === "failed" ? `${explainFailure(last.failureReason)} ` : ""}Your items are held until {order.reservedUntil.toLocaleTimeString("en-GB", { timeZone: "Africa/Lusaka", hour: "2-digit", minute: "2-digit" })}. Try again below, or use another number.</p>
          <RetryPayment key={payments.length} token={order.accessToken} phone={displayPhone(last?.payerPhone ?? order.customerPhone)} amount={formatK(order.total)} />
        </>
      ) : order.status === "cancelled" ? (
        <><h1 className="text-4xl font-semibold sm:text-5xl">This order was cancelled.</h1><p className="mt-4 max-w-lg text-[17px] text-muted">It was not paid in time, or it was cancelled by the shop. If money left your account, message us and quote {order.number}.</p><Link href="/iphones" className="btn-primary mt-7">Shop iPhones</Link></>
      ) : (
        <>
          {order.status === "paid" && <CircleCheck className="size-11 text-good" strokeWidth={1.5} aria-hidden />}
          <h1 className="mt-5 text-4xl font-semibold sm:text-5xl">{order.status === "paid" ? "Payment confirmed. Thank you." : order.status === "completed" ? "Order complete." : order.status === "refunded" ? "This order was refunded." : "Your order is on its way to you."}</h1>
          <p className="mt-4 max-w-lg text-[17px] leading-relaxed text-muted">Keep your order number, <strong className="text-ink">{order.number}</strong>. {order.status === "paid" && `We will contact you on ${displayPhone(order.customerPhone)} to arrange ${order.fulfilment}.`}</p>
          <div className="card mt-9 p-6 sm:p-9"><OrderProgress status={order.status} fulfilment={order.fulfilment} /></div>
        </>
      )}

      <section className="mt-14 grid gap-10 border-t border-line pt-10 sm:grid-cols-[1.3fr_1fr]">
        <div>
          <h2 className="text-xl font-semibold">Order {order.number}</h2>
          <ul className="mt-3">{items.map((i) => <li key={i.id} className="flex justify-between gap-4 border-b border-line py-3.5 text-[15px]"><div><p className="font-medium">{i.quantity > 1 && `${i.quantity} × `}{i.productName}</p><p className="text-[13px] text-muted">{i.variantLabel}</p></div><p className="tabular-nums">{formatK(i.lineTotal)}</p></li>)}</ul>
          <dl className="mt-4 space-y-2 text-[15px] tabular-nums">
            {order.fulfilment === "delivery" && <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd>{order.deliveryFee ? formatK(order.deliveryFee) : "Free"}</dd></div>}
            <div className="flex justify-between text-lg font-semibold"><dt>Total</dt><dd>{formatK(order.total)}</dd></div>
          </dl>
        </div>
        <div className="space-y-6 text-[15px]">
          <div><h3 className="font-semibold">{order.fulfilment === "delivery" ? "Deliver to" : "Collection"}</h3><p className="mt-1 leading-relaxed whitespace-pre-line text-muted">{delivery ? `${order.customerName}\n${delivery.address}\n${delivery.town}, ${delivery.province}` : `${order.customerName}\n${s.address || s.collectionInfo}`}</p></div>
          {paid && <div><h3 className="font-semibold">Payment</h3><p className="mt-1 leading-relaxed text-muted">{PAYMENT_METHOD_LABEL[paid.method]}, {displayPhone(paid.payerPhone)}<br />Reference {paid.reference}</p></div>}
          <a href={help} target="_blank" rel="noopener" className="link">Get help on WhatsApp</a>
        </div>
      </section>
    </div>
  );
}
