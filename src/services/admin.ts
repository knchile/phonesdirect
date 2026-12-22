import { and, count, desc, eq, gte, ilike, inArray, lte, or, sql, sum, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { customers, orders, payments, products, productVariants } from "@/db/schema";
import { LOW_STOCK, PAID_STATUSES, type OrderStatus, type PaymentStatus } from "@/lib/constants";

export const PAGE = 25;
const like = (q: string) => `%${q.trim().replace(/[%_\\]/g, "\\$&")}%`;
/** Lusaka is UTC+2 all year. */
const day = (d: string | undefined, end = false) => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(`${d}T${end ? "23:59:59.999" : "00:00:00"}+02:00`) : undefined);

export async function dashboard() {
  const live = eq(orders.isTest, false);
  const since = new Date(Date.now() - 29 * 86_400_000);
  const [[sales], [total], [pending], [done], [review], [available], low, recent, daily] = await Promise.all([
    db.select({ v: sum(orders.total) }).from(orders).where(and(live, inArray(orders.status, PAID_STATUSES))),
    db.select({ v: count() }).from(orders).where(live),
    db.select({ v: count() }).from(orders).where(and(live, inArray(orders.status, ["paid", "processing", "ready_for_collection", "out_for_delivery"]))),
    db.select({ v: count() }).from(orders).where(and(live, eq(orders.status, "completed"))),
    db.select({ v: count() }).from(orders).where(eq(orders.needsReview, true)),
    db.select({ v: sql<number>`count(distinct ${products.id})::int` }).from(products).innerJoin(productVariants, eq(productVariants.productId, products.id))
      .where(and(eq(products.status, "active"), eq(productVariants.isActive, true), sql`${productVariants.stock} > 0`)),
    db.select({ id: products.id, name: products.name, variant: productVariants }).from(productVariants).innerJoin(products, eq(products.id, productVariants.productId))
      .where(and(eq(products.status, "active"), eq(productVariants.isActive, true), lte(productVariants.stock, LOW_STOCK))).orderBy(productVariants.stock, products.name).limit(40),
    db.select({ payment: payments, number: orders.number, orderId: orders.id }).from(payments).innerJoin(orders, eq(orders.id, payments.orderId)).orderBy(desc(payments.createdAt)).limit(8),
    db.select({ day: sql<string>`to_char(${orders.paidAt} at time zone 'Africa/Lusaka', 'YYYY-MM-DD')`, v: sum(orders.total) }).from(orders)
      .where(and(live, inArray(orders.status, PAID_STATUSES), gte(orders.paidAt, since))).groupBy(sql`1`),
  ]);
  const byDay = new Map(daily.map((d) => [d.day, Number(d.v)]));
  const series = Array.from({ length: 30 }, (_, i) => {
    const key = new Date(Date.now() - (29 - i) * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Africa/Lusaka" });
    return { day: key, value: byDay.get(key) ?? 0 };
  });
  return { sales: Number(sales.v ?? 0), orders: total.v, pending: pending.v, completed: done.v, review: review.v, available: available.v, low, recent, series };
}

export async function listOrders(f: { q?: string; status?: OrderStatus; from?: string; to?: string; review?: boolean; page: number }) {
  const from = day(f.from), to = day(f.to, true);
  const digits = f.q?.replace(/\D/g, "").replace(/^0/, "") ?? "";
  const where: SQL | undefined = and(
    f.q?.trim() ? or(ilike(orders.number, like(f.q)), ilike(orders.customerName, like(f.q)), digits.length >= 4 ? ilike(orders.customerPhone, `%${digits}%`) : undefined) : undefined,
    f.status ? eq(orders.status, f.status) : undefined, f.review ? eq(orders.needsReview, true) : undefined,
    from ? gte(orders.createdAt, from) : undefined, to ? lte(orders.createdAt, to) : undefined,
  );
  const [rows, [n]] = await Promise.all([
    db.select().from(orders).where(where).orderBy(desc(orders.createdAt)).limit(PAGE).offset((f.page - 1) * PAGE), db.select({ v: count() }).from(orders).where(where),
  ]);
  return { rows, total: n.v };
}

export async function listPayments(f: { q?: string; status?: PaymentStatus; page: number }) {
  const where = and(
    f.q?.trim() ? or(ilike(payments.reference, like(f.q)), ilike(orders.number, like(f.q)), ilike(payments.gatewayReference, like(f.q))) : undefined,
    f.status ? eq(payments.status, f.status) : undefined,
  );
  const base = () => db.select({ payment: payments, number: orders.number, orderId: orders.id }).from(payments).innerJoin(orders, eq(orders.id, payments.orderId)).where(where);
  const [rows, [n]] = await Promise.all([
    base().orderBy(desc(payments.createdAt)).limit(PAGE).offset((f.page - 1) * PAGE),
    db.select({ v: count() }).from(payments).innerJoin(orders, eq(orders.id, payments.orderId)).where(where),
  ]);
  return { rows, total: n.v };
}

export async function listCustomers(q: string | undefined, page: number) {
  const digits = q?.replace(/\D/g, "").replace(/^0/, "") ?? "";
  const where = q?.trim() ? or(ilike(customers.name, like(q)), digits.length >= 4 ? ilike(customers.phone, `%${digits}%`) : undefined) : undefined;
  const [rows, [n]] = await Promise.all([
    db.select({ id: customers.id, name: customers.name, phone: customers.phone, email: customers.email, createdAt: customers.createdAt,
      orders: sql<number>`(select count(*)::int from orders o where o.customer_id = customers.id)` }).from(customers).where(where).orderBy(desc(customers.createdAt)).limit(PAGE).offset((page - 1) * PAGE),
    db.select({ v: count() }).from(customers).where(where),
  ]);
  return { rows, total: n.v };
}
