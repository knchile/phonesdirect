import { and, asc, desc, eq, inArray, isNull, lt, notExists, or, sql } from "drizzle-orm";
import { db, type Tx } from "@/db";
import {
  cartItems, deliveryDetails, deliveryZones, inventoryMovements, orderCounters, orderEvents, orderItems, orders,
  payments, paymentTransactions, productImages, products, productVariants,
} from "@/db/schema";
import { ORDER_STATUS_LABEL, PAYMENT_METHOD_LABEL, allowedTransitions, type OrderStatus, type PaymentMethod } from "@/lib/constants";
import { newToken } from "@/lib/crypto";
import { holdMinutes, siteUrl } from "@/lib/env";
import { formatK } from "@/lib/money";
import { variantLabel } from "@/lib/variant";
import { getGateway, type GatewayResult } from "./payments";

export type Order = typeof orders.$inferSelect;
export type Payment = typeof payments.$inferSelect;
const OPEN = ["created", "pending", "unknown"] as const;

/** A problem the customer can understand and act on. */
export class OrderError extends Error {}

export type PlaceOrderInput = {
  cartId: string;
  idempotencyKey: string;
  customerId: string | null;
  name: string;
  phone: string;
  email: string | null;
  fulfilment: "delivery" | "collection";
  delivery: { address: string; town: string; province: string; instructions: string | null } | null;
  /** The total the customer was looking at when they pressed the button. */
  expectedTotal: number;
};

const minutesFromNow = (m: number) => new Date(Date.now() + m * 60_000);

/* ------------------------------------------------------------------ */
/* Placing an order                                                    */
/* ------------------------------------------------------------------ */

export async function placeOrder(input: PlaceOrderInput): Promise<Order> {
  const existing = await db.query.orders.findFirst({ where: eq(orders.idempotencyKey, input.idempotencyKey) });
  if (existing) return existing;

  try {
    return await db.transaction(async (tx) => {
      const lines = await tx.select({ item: cartItems, variant: productVariants, product: products })
        .from(cartItems)
        .innerJoin(productVariants, eq(productVariants.id, cartItems.variantId))
        .innerJoin(products, eq(products.id, productVariants.productId))
        .where(eq(cartItems.cartId, input.cartId))
        .orderBy(asc(productVariants.id)) // a fixed lock order prevents deadlocks
        .for("update");
      if (!lines.length) throw new OrderError("Your bag is empty.");

      const gateway = getGateway();
      for (const { item, variant, product } of lines) {
        const label = [product.name, variantLabel(variant)].filter(Boolean).join(", ");
        if (product.status !== "active" || !variant.isActive) throw new OrderError(`${label} is no longer available. Remove it from your bag to continue.`);
        if (variant.stock < item.quantity) {
          throw new OrderError(variant.stock === 0 ? `${label} has just sold out.` : `Only ${variant.stock} of ${label} left. Reduce the quantity to continue.`);
        }
        if (product.isSample && gateway?.environment === "production") throw new OrderError(`${product.name} is sample data and cannot be bought.`);
      }

      let deliveryFee = 0;
      if (input.fulfilment === "delivery") {
        if (!input.delivery) throw new OrderError("Enter a delivery address.");
        const [zone] = await tx.select().from(deliveryZones).where(eq(deliveryZones.province, input.delivery.province));
        if (zone?.fee == null) throw new OrderError(`We do not deliver to ${input.delivery.province} yet. Choose collection or message us on WhatsApp.`);
        deliveryFee = zone.fee;
      }

      const subtotal = lines.reduce((n, l) => n + (l.variant.promoPrice ?? l.variant.price) * l.item.quantity, 0);
      const total = subtotal + deliveryFee;
      if (total !== input.expectedTotal) {
        throw new OrderError(`Prices have changed. The new total is ${formatK(total)}. Check your order and try again.`);
      }

      const year = Number(new Intl.DateTimeFormat("en", { timeZone: "Africa/Lusaka", year: "numeric" }).format(new Date()));
      const [counter] = await tx.insert(orderCounters).values({ year, value: 1 })
        .onConflictDoUpdate({ target: orderCounters.year, set: { value: sql`${orderCounters.value} + 1` } }).returning();

      const [order] = await tx.insert(orders).values({
        number: `PD-${year}-${String(counter.value).padStart(5, "0")}`,
        accessToken: newToken(24),
        idempotencyKey: input.idempotencyKey,
        customerId: input.customerId,
        fulfilment: input.fulfilment,
        customerName: input.name,
        customerPhone: input.phone,
        customerEmail: input.email,
        subtotal, deliveryFee, total,
        reservedUntil: minutesFromNow(holdMinutes()),
        isTest: gateway?.environment !== "production",
      }).returning();

      const images = await tx.select().from(productImages)
        .where(inArray(productImages.productId, lines.map((l) => l.product.id))).orderBy(asc(productImages.sort));
      await tx.insert(orderItems).values(lines.map(({ item, variant, product }) => {
        const own = images.filter((i) => i.productId === product.id);
        const unitPrice = variant.promoPrice ?? variant.price;
        return {
          orderId: order.id, variantId: variant.id, productName: product.name, variantLabel: variantLabel(variant),
          imageUrl: (own.find((i) => i.colour === variant.colour) ?? own[0])?.url ?? null,
          unitPrice, quantity: item.quantity, lineTotal: unitPrice * item.quantity,
        };
      }));
      if (input.fulfilment === "delivery") await tx.insert(deliveryDetails).values({ orderId: order.id, ...input.delivery! });

      for (const { item, variant } of lines) {
        await tx.update(productVariants).set({ stock: sql`${productVariants.stock} - ${item.quantity}` }).where(eq(productVariants.id, variant.id));
        await tx.insert(inventoryMovements).values({ variantId: variant.id, delta: -item.quantity, reason: "order_reserved", orderId: order.id });
      }
      await tx.insert(orderEvents).values({ orderId: order.id, type: "status", status: "pending_payment", message: "Order placed" });
      await tx.delete(cartItems).where(eq(cartItems.cartId, input.cartId));
      return order;
    });
  } catch (e) {
    // Two identical submits raced: the loser returns the winner's order.
    const winner = await db.query.orders.findFirst({ where: eq(orders.idempotencyKey, input.idempotencyKey) });
    if (winner) return winner;
    throw e;
  }
}

/* ------------------------------------------------------------------ */
/* Paying                                                              */
/* ------------------------------------------------------------------ */

export async function startPayment(orderId: string, method: PaymentMethod, payerPhone: string): Promise<void> {
  const gateway = getGateway();
  if (!gateway) throw new OrderError("Mobile money payments are not active yet. Please message us on WhatsApp.");

  const payment = await db.transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
    if (!order) throw new OrderError("Order not found.");
    if (order.status === "payment_processing") return null; // already waiting for the customer: do not charge twice
    if (order.status !== "pending_payment") throw new OrderError(`This order is ${ORDER_STATUS_LABEL[order.status].toLowerCase()} and cannot be paid.`);
    if (order.reservedUntil < new Date()) throw new OrderError("This order has expired. Please place it again.");

    const [{ attempts }] = await tx.select({ attempts: sql<number>`count(*)::int` }).from(payments).where(eq(payments.orderId, orderId));
    if (attempts >= 8) throw new OrderError("Too many payment attempts. Please message us on WhatsApp.");
    const [row] = await tx.insert(payments).values({
      orderId, provider: gateway.name, environment: gateway.environment, method, payerPhone, amount: order.total,
      // Readable for support, unguessable for everyone else.
      reference: `${order.number}-${attempts + 1}-${newToken(6).replace(/[-_]/g, "x")}`,
    }).returning();
    await tx.update(orders).set({ status: "payment_processing" }).where(eq(orders.id, orderId));
    await tx.insert(orderEvents).values({ orderId, type: "status", status: "payment_processing", message: `${PAYMENT_METHOD_LABEL[method]} payment started` });
    return { row, number: order.number };
  });
  if (!payment) return;

  const base = siteUrl();
  const result = await gateway.initiate({
    reference: payment.row.reference,
    amount: payment.row.amount,
    phone: payerPhone,
    narration: `Phones Direct ${payment.number}`,
    callbackUrl: base.startsWith("https://") ? `${base}/api/webhooks/lipila` : undefined,
  });
  await applyResult(payment.row.id, result, "initiate");
}

/** Ask the gateway about one payment and record the answer. This is the only path to "paid". */
export async function reconcilePayment(paymentId: string, source: "status_check" | "webhook" = "status_check"): Promise<GatewayResult["state"] | "skipped"> {
  const gateway = getGateway();
  const payment = await db.query.payments.findFirst({ where: eq(payments.id, paymentId) });
  if (!gateway || !payment || payment.provider !== gateway.name || payment.environment !== gateway.environment) return "skipped";
  if (payment.status === "successful") return "successful";
  const result = await gateway.checkStatus(payment.reference);
  await applyResult(paymentId, result, source);
  return result.state;
}

async function applyResult(paymentId: string, result: GatewayResult, source: "initiate" | "status_check" | "webhook") {
  await db.transaction(async (tx) => {
    const [ref] = await tx.select({ orderId: payments.orderId }).from(payments).where(eq(payments.id, paymentId));
    const [order] = await tx.select().from(orders).where(eq(orders.id, ref.orderId)).for("update");
    const [payment] = await tx.select().from(payments).where(eq(payments.id, paymentId)).for("update");

    await tx.insert(paymentTransactions).values({
      paymentId, source, gatewayStatus: result.rawStatus ?? result.state, httpStatus: result.httpStatus,
      payload: result.payload ?? null, message: result.message,
    });
    const set = (v: Partial<typeof payments.$inferInsert>) => tx.update(payments)
      .set({ lastCheckedAt: new Date(), gatewayReference: result.gatewayReference ?? payment.gatewayReference, ...v })
      .where(eq(payments.id, paymentId));

    if (payment.status === "successful") return;
    const isOpen = (OPEN as readonly string[]).includes(payment.status);

    switch (result.state) {
      case "successful": {
        if (source === "initiate") return void (await set({ status: "pending" }));
        if (result.amount !== payment.amount || result.currency !== payment.currency) {
          await set({ status: "mismatch", failureReason: `Gateway reported ${result.currency ?? "?"} ${result.amount == null ? "no amount" : result.amount / 100}` });
          await flag(tx, order.id, `Payment ${payment.reference} succeeded at the gateway but the amount or currency does not match this order. Check it in the Lipila dashboard.`);
          return;
        }
        await set({ status: "successful", completedAt: new Date(), failureReason: null });
        await markPaid(tx, order, payment);
        return;
      }
      case "failed":
        if (payment.status === "failed" || payment.status === "mismatch") return void (await set({}));
        await set({ status: "failed", completedAt: new Date(), failureReason: result.message ?? "Payment was not completed" });
        if (isOpen && order.status === "payment_processing") {
          await tx.update(orders).set({ status: "pending_payment", reservedUntil: minutesFromNow(holdMinutes()) }).where(eq(orders.id, order.id));
          await tx.insert(orderEvents).values({ orderId: order.id, type: "status", status: "pending_payment", message: "Payment was not completed" });
        }
        return;
      case "pending":
        return void (await set(isOpen ? { status: "pending" } : {}));
      case "unknown":
        return void (await set(payment.status === "created" ? { status: "unknown" } : {}));
    }
  });
}

async function flag(tx: Tx, orderId: string, message: string) {
  await tx.update(orders).set({ needsReview: true }).where(eq(orders.id, orderId));
  await tx.insert(orderEvents).values({ orderId, type: "system", message });
}

async function markPaid(tx: Tx, order: Order, payment: Payment) {
  if (order.paidAt) {
    return flag(tx, order.id, `A second payment (${payment.reference}) also succeeded. The customer may need a refund of ${formatK(payment.amount)}.`);
  }
  let stockReserved = order.stockReserved;
  if (!stockReserved) {
    // The money arrived after the hold was released. Take the stock back if it is still there.
    const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id)).orderBy(asc(orderItems.variantId));
    const ids = items.flatMap((i) => i.variantId ?? []);
    const stock = ids.length
      ? await tx.select({ id: productVariants.id, stock: productVariants.stock }).from(productVariants).where(inArray(productVariants.id, ids)).orderBy(asc(productVariants.id)).for("update")
      : [];
    stockReserved = items.every((i) => (stock.find((s) => s.id === i.variantId)?.stock ?? 0) >= i.quantity);
    if (stockReserved) await moveStock(tx, order.id, -1);
    await flag(tx, order.id, stockReserved
      ? "This payment arrived after the order had been cancelled. Stock was still available and has been reserved again."
      : "This payment arrived after the order had been cancelled and the stock has been sold. Contact the customer to replace or refund.");
  }
  await tx.update(orders).set({ status: "paid", paidAt: new Date(), stockReserved }).where(eq(orders.id, order.id));
  await tx.insert(orderEvents).values({ orderId: order.id, type: "status", status: "paid", message: `Payment of ${formatK(payment.amount)} verified` });
  await tx.execute(sql`
    update products p set units_sold = p.units_sold + s.qty
    from (select v.product_id, sum(i.quantity)::int as qty from order_items i
          join product_variants v on v.id = i.variant_id where i.order_id = ${order.id} group by v.product_id) s
    where p.id = s.product_id`);
}

/** direction 1 returns an order's items to stock, -1 takes them. */
async function moveStock(tx: Tx, orderId: string, direction: 1 | -1) {
  const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId)).orderBy(asc(orderItems.variantId));
  for (const i of items) {
    if (!i.variantId) continue;
    const delta = direction * i.quantity;
    await tx.update(productVariants).set({ stock: sql`${productVariants.stock} + ${delta}` }).where(eq(productVariants.id, i.variantId));
    await tx.insert(inventoryMovements).values({ variantId: i.variantId, delta, reason: direction === 1 ? "order_released" : "order_reserved", orderId });
  }
}

async function cancel(tx: Tx, order: Order, message: string, adminId?: string) {
  if (order.stockReserved) await moveStock(tx, order.id, 1);
  await tx.update(orders).set({ status: "cancelled", stockReserved: false }).where(eq(orders.id, order.id));
  await tx.insert(orderEvents).values({ orderId: order.id, type: "status", status: "cancelled", message, adminId });
}

/* ------------------------------------------------------------------ */
/* Reconciliation and expiry (cron, admin visits, checkout)            */
/* ------------------------------------------------------------------ */

export async function runHousekeeping(limit = 25): Promise<{ checked: number; expired: number }> {
  const cutoff = minutesFromNow(-holdMinutes());
  // 1. Re-check open payments, and recently timed-out ones in case the money arrived late.
  const due = await db.select({ id: payments.id }).from(payments).where(and(
    or(
      inArray(payments.status, [...OPEN]),
      and(eq(payments.status, "timed_out"), sql`${payments.createdAt} > now() - interval '48 hours'`),
    ),
    or(isNull(payments.lastCheckedAt), lt(payments.lastCheckedAt, minutesFromNow(-0.5))),
    lt(payments.createdAt, minutesFromNow(-0.5)),
  )).orderBy(asc(payments.lastCheckedAt)).limit(limit);
  const results = await Promise.allSettled(due.map((p) => reconcilePayment(p.id)));
  for (const r of results) if (r.status === "rejected") console.error("[reconcile]", r.reason);

  // 2. Give up on payments nobody approved, freeing the stock.
  let expired = 0;
  const stale = await db.select({ id: payments.id, orderId: payments.orderId }).from(payments)
    .where(and(inArray(payments.status, [...OPEN]), lt(payments.createdAt, cutoff))).limit(limit);
  for (const p of stale) {
    await db.transaction(async (tx) => {
      const [order] = await tx.select().from(orders).where(eq(orders.id, p.orderId)).for("update");
      const [payment] = await tx.select().from(payments).where(eq(payments.id, p.id)).for("update");
      if (!(OPEN as readonly string[]).includes(payment.status)) return;
      await tx.update(payments).set({ status: "timed_out", failureReason: "Not approved in time" }).where(eq(payments.id, p.id));
      if (order.status === "payment_processing") { await cancel(tx, order, "Payment was not approved in time"); expired++; }
    });
  }

  // 3. Orders that never got as far as an open payment.
  const abandoned = await db.select({ id: orders.id }).from(orders).where(and(
    eq(orders.status, "pending_payment"), lt(orders.reservedUntil, new Date()),
    notExists(db.select({ x: sql`1` }).from(payments).where(and(eq(payments.orderId, orders.id), inArray(payments.status, [...OPEN])))),
  )).limit(limit);
  for (const o of abandoned) {
    await db.transaction(async (tx) => {
      const [order] = await tx.select().from(orders).where(eq(orders.id, o.id)).for("update");
      if (order.status !== "pending_payment" || order.reservedUntil > new Date()) return;
      await cancel(tx, order, "Not paid in time");
      expired++;
    });
  }
  await db.execute(sql`delete from rate_limits where reset_at < now() - interval '1 day'`);
  await db.execute(sql`delete from admin_sessions where expires_at < now()`);
  await db.execute(sql`delete from customer_sessions where expires_at < now()`);
  await db.execute(sql`delete from carts where updated_at < now() - interval '90 days'`);
  return { checked: due.length, expired };
}

/* ------------------------------------------------------------------ */
/* Administration                                                      */
/* ------------------------------------------------------------------ */

export async function changeOrderStatus(orderId: string, to: OrderStatus, adminId: string, restock: boolean) {
  await db.transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
    if (!order) throw new OrderError("Order not found.");
    if (!allowedTransitions(order.status, order.fulfilment).includes(to)) {
      throw new OrderError(`An order that is ${ORDER_STATUS_LABEL[order.status]} cannot be changed to ${ORDER_STATUS_LABEL[to]}.`);
    }
    if (to === "cancelled") return cancel(tx, order, "Cancelled by the shop", adminId);
    if (to === "refunded" && restock && order.stockReserved) {
      await moveStock(tx, order.id, 1);
      await tx.update(orders).set({ stockReserved: false }).where(eq(orders.id, orderId));
    }
    await tx.update(orders).set({ status: to }).where(eq(orders.id, orderId));
    await tx.insert(orderEvents).values({
      orderId, type: "status", status: to, adminId,
      message: to === "refunded" ? `Marked as refunded${restock ? " and returned to stock" : ""}` : ORDER_STATUS_LABEL[to],
    });
  });
}

export async function getOrderDetail(where: { id: string } | { accessToken: string }) {
  const order = await db.query.orders.findFirst({
    where: "id" in where ? eq(orders.id, where.id) : eq(orders.accessToken, where.accessToken),
  });
  if (!order) return null;
  const [items, [delivery], attempts, events] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, order.id)),
    db.select().from(deliveryDetails).where(eq(deliveryDetails.orderId, order.id)),
    db.select().from(payments).where(eq(payments.orderId, order.id)).orderBy(desc(payments.createdAt)),
    db.select().from(orderEvents).where(eq(orderEvents.orderId, order.id)).orderBy(asc(orderEvents.id)),
  ]);
  return { order, items, delivery: delivery ?? null, payments: attempts, events };
}
export type OrderDetail = NonNullable<Awaited<ReturnType<typeof getOrderDetail>>>;
