import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { FakeLipila } from "./fake-lipila";

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgresql://pd:pd@localhost:5432/pd_test";
if (!/test/.test(new URL(process.env.DATABASE_URL).pathname)) throw new Error("TEST_DATABASE_URL must point at a database with 'test' in its name: it is wiped.");

const { db, closeDb, schema: s } = await import("@/db");
const O = await import("@/services/orders");
const gw = new FakeLipila();
let variantId: string;

beforeAll(async () => {
  await migrate(db, { migrationsFolder: "./drizzle" });
  await gw.start();
  Object.assign(process.env, { LIPILA_API_KEY: "test-key", LIPILA_ENV: "sandbox", LIPILA_BASE_URL: gw.url });
});
afterAll(async () => { await gw.stop(); await closeDb(); });

beforeEach(async () => {
  await db.execute(sql`truncate payment_transactions, payments, orders, order_counters, products, categories, carts, delivery_zones, webhook_events cascade`);
  gw.mode = "pending"; gw.amountOverride = undefined; gw.initiations = [];
  const [c] = await db.insert(s.categories).values({ slug: "c", name: "C", kind: "iphone" }).returning();
  const [p] = await db.insert(s.products).values({ slug: "p", name: "Test Phone", kind: "iphone", categoryId: c.id, status: "active" }).returning();
  [{ id: variantId }] = await db.insert(s.productVariants).values({ productId: p.id, storage: "256GB", price: 1_000_000, promoPrice: 900_000, stock: 2 }).returning();
  await db.insert(s.deliveryZones).values([{ province: "Lusaka", fee: 5_000 }, { province: "Western", fee: null }]);
});

const cart = async (quantity = 1) => {
  const [c] = await db.insert(s.carts).values({ tokenHash: randomUUID() }).returning();
  await db.insert(s.cartItems).values({ cartId: c.id, variantId, quantity });
  return c.id;
};
const place = async (o: Partial<Parameters<typeof O.placeOrder>[0]> = {}, quantity = 1) => O.placeOrder({
  cartId: o.cartId ?? await cart(quantity), idempotencyKey: randomUUID(), customerId: null, name: "Test Buyer", phone: "260971234567", email: null,
  fulfilment: "collection", delivery: null, expectedTotal: 900_000 * quantity, ...o,
});
const stock = async () => (await db.select().from(s.productVariants).where(eq(s.productVariants.id, variantId)))[0].stock;
const get = async (id: string) => (await O.getOrderDetail({ id }))!;
const pay = (id: string) => O.startPayment(id, "airtel_money", "260971234567");
const age = async (id: string) => {
  await db.execute(sql`update payments set created_at = now() - interval '2 hours', last_checked_at = now() - interval '1 hour' where order_id = ${id}`);
  await db.execute(sql`update orders set reserved_until = now() - interval '1 hour' where id = ${id}`);
};

it("numbers orders, reserves stock and keeps the price paid", async () => {
  const order = await place();
  expect(order.number).toMatch(/^PD-\d{4}-00001$/);
  expect(await stock()).toBe(1);
  await db.update(s.productVariants).set({ price: 5_000_000, promoPrice: null });
  await db.delete(s.products);
  const d = await get(order.id);
  expect(d.items[0]).toMatchObject({ productName: "Test Phone", unitPrice: 900_000, variantId: null });
  expect((await place({ cartId: randomUUID(), idempotencyKey: order.idempotencyKey })).id).toBe(order.id);
});

it("adds the delivery fee set by the shop and refuses unserved provinces", async () => {
  const delivery = { address: "Plot 1", town: "Lusaka", province: "Lusaka", instructions: null };
  expect((await place({ fulfilment: "delivery", delivery, expectedTotal: 905_000 })).total).toBe(905_000);
  await expect(place({ fulfilment: "delivery", delivery: { ...delivery, province: "Western" } })).rejects.toThrow(/do not deliver/);
});

it("refuses a stale price", () => expect(place({ expectedTotal: 1 })).rejects.toThrow(/Prices have changed/));

it("never oversells when many people buy at once", async () => {
  const carts = await Promise.all(Array.from({ length: 8 }, () => cart()));
  const r = await Promise.allSettled(carts.map((cartId) => place({ cartId })));
  expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(2);
  expect(await stock()).toBe(0);
});

it("creates one order when the same form is submitted twice at once", async () => {
  const cartId = await cart(), idempotencyKey = randomUUID();
  const [a, b] = await Promise.all([place({ cartId, idempotencyKey }), place({ cartId, idempotencyKey })]);
  expect(a.id).toBe(b.id);
  expect(await stock()).toBe(1);
});

it("marks an order paid only after a status check confirms it", async () => {
  const order = await place();
  await pay(order.id);
  expect((await get(order.id)).order.status).toBe("payment_processing");
  expect(gw.initiations[0]).toMatchObject({ amount: 9000, currency: "ZMW", accountNumber: "260971234567" });
  gw.mode = "successful";
  const [p] = (await get(order.id)).payments;
  await Promise.all([O.reconcilePayment(p.id), O.reconcilePayment(p.id, "webhook"), O.reconcilePayment(p.id)]);
  const d = await get(order.id);
  expect(d.order).toMatchObject({ status: "paid", needsReview: false });
  expect(d.events.filter((e) => e.status === "paid")).toHaveLength(1);
  expect((await db.select().from(s.products))[0].unitsSold).toBe(1);
  expect(await stock()).toBe(1);
});

it("does not charge twice while a payment is waiting", async () => {
  const order = await place();
  await Promise.all([pay(order.id), pay(order.id), pay(order.id)]);
  expect(gw.initiations).toHaveLength(1);
});

it("lets the customer retry after a failure with a new reference", async () => {
  const order = await place();
  await pay(order.id);
  gw.mode = "failed";
  await O.reconcilePayment((await get(order.id)).payments[0].id);
  let d = await get(order.id);
  expect(d.order.status).toBe("pending_payment");
  expect(d.payments[0]).toMatchObject({ status: "failed", failureReason: "LOW_BALANCE_OR_PAYEE_LIMIT_REACHED_OR_NOT_ALLOWED" });
  gw.mode = "pending";
  await pay(order.id);
  d = await get(order.id);
  expect(new Set(gw.initiations.map((i) => i.referenceId)).size).toBe(2);
  expect(d.order.status).toBe("payment_processing");
});

it("handles an outright rejection", async () => {
  const order = await place();
  gw.mode = "reject";
  await pay(order.id);
  const d = await get(order.id);
  expect(d.order.status).toBe("pending_payment");
  expect(d.payments[0].failureReason).toBe("Invalid account number");
});

it("treats a gateway crash as unknown, not failed, then reconciles", async () => {
  const order = await place();
  gw.mode = "error500";
  await pay(order.id);
  let d = await get(order.id);
  expect(d.payments[0].status).toBe("unknown");
  expect(d.order.status).toBe("payment_processing");
  gw.mode = "successful";
  await O.reconcilePayment(d.payments[0].id);
  d = await get(order.id);
  expect(d.order.status).toBe("paid");
  expect(gw.initiations).toHaveLength(1);
});

it("holds a payment of the wrong amount for a human", async () => {
  const order = await place();
  await pay(order.id);
  gw.mode = "successful"; gw.amountOverride = 1;
  await O.reconcilePayment((await get(order.id)).payments[0].id);
  const d = await get(order.id);
  expect(d.order).toMatchObject({ needsReview: true, paidAt: null });
  expect(d.order.status).not.toBe("paid");
  expect(d.payments[0].status).toBe("mismatch");
});

it("expires unpaid orders and returns the stock, once", async () => {
  const a = await place(), b = await place();
  await pay(b.id);
  await age(a.id); await age(b.id);
  await O.runHousekeeping(); await O.runHousekeeping();
  expect((await get(a.id)).order.status).toBe("cancelled");
  expect((await get(b.id)).order.status).toBe("cancelled");
  expect((await get(b.id)).payments[0].status).toBe("timed_out");
  expect(await stock()).toBe(2);
});

it("honours money that arrives after the order was cancelled", async () => {
  const order = await place();
  await pay(order.id); await age(order.id);
  await O.runHousekeeping();
  gw.mode = "successful";
  await O.reconcilePayment((await get(order.id)).payments[0].id);
  expect((await get(order.id)).order).toMatchObject({ status: "paid", needsReview: true, stockReserved: true });
  expect(await stock()).toBe(1);
});

it("flags late money when the stock has gone", async () => {
  const order = await place();
  await pay(order.id); await age(order.id);
  await O.runHousekeeping();
  await db.update(s.productVariants).set({ stock: 0 });
  gw.mode = "successful";
  await O.reconcilePayment((await get(order.id)).payments[0].id);
  expect((await get(order.id)).order).toMatchObject({ status: "paid", needsReview: true, stockReserved: false });
  expect(await stock()).toBe(0);
});

it("restocks on refund only when asked and blocks illegal changes", async () => {
  const [admin] = await db.insert(s.adminUsers).values({ email: `${randomUUID()}@t`, name: "A", passwordHash: "x" }).returning();
  const order = await place();
  await expect(O.changeOrderStatus(order.id, "completed", admin.id, false)).rejects.toThrow();
  await pay(order.id); gw.mode = "successful";
  await O.reconcilePayment((await get(order.id)).payments[0].id);
  await O.changeOrderStatus(order.id, "processing", admin.id, false);
  await O.changeOrderStatus(order.id, "refunded", admin.id, true);
  expect(await stock()).toBe(2);
});

it("will not sell sample data or check sandbox payments on the live gateway", async () => {
  const order = await place();
  await pay(order.id);
  await db.update(s.products).set({ isSample: true });
  process.env.LIPILA_ENV = "production";
  try {
    await expect(place()).rejects.toThrow(/sample data/);
    expect(await O.reconcilePayment((await get(order.id)).payments[0].id)).toBe("skipped");
  } finally { process.env.LIPILA_ENV = "sandbox"; }
});
