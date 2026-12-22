"use server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { getCustomer } from "@/lib/auth";
import { PROVINCES } from "@/lib/constants";
import { formatK } from "@/lib/money";
import { networkOf, normalisePhone } from "@/lib/phone";
import { clientIp } from "@/lib/request";
import { currentCartId } from "@/services/cart";
import { OrderError, placeOrder, runHousekeeping, startPayment } from "@/services/orders";
import { getGateway } from "@/services/payments";
import { rateLimit } from "@/services/rate-limit";
import { getSettings } from "@/services/settings";

export type FormState = { error?: string; fields?: Record<string, string> };

const phone = z.string().transform((v, ctx) => {
  const n = normalisePhone(v);
  if (!n) { ctx.addIssue({ code: "custom", message: "Enter a Zambian mobile number, for example 0964 790 638" }); return z.NEVER; }
  return n;
});
const payer = z.object({ method: z.enum(["airtel_money", "mtn_momo"], { error: "Choose how you want to pay" }), payerPhone: phone })
  .superRefine((v, ctx) => {
    if (networkOf(v.payerPhone) !== v.method) {
      ctx.addIssue({ code: "custom", path: ["payerPhone"], message: v.method === "airtel_money" ? "That is not an Airtel number (097, 077 or 057)" : "That is not an MTN number (096, 076 or 056)" });
    }
  });
const base = z.object({
  key: z.uuid(), expectedTotal: z.coerce.number().int().positive(),
  name: z.string().trim().min(3, "Enter your full name").max(100),
  phone,
  email: z.union([z.literal(""), z.email("Check the email address").max(200)]),
});
const delivery = z.object({
  address: z.string().trim().min(5, "Enter your street, plot or a landmark").max(300),
  town: z.string().trim().min(2, "Enter your town or city").max(80),
  province: z.enum(PROVINCES, { error: "Choose your province" }),
  instructions: z.string().trim().max(500).transform((v) => v || null),
});

const errorsOf = (...results: { success: boolean; error?: z.ZodError }[]) => {
  const fields: Record<string, string> = {};
  for (const r of results) for (const i of r.error?.issues ?? []) fields[String(i.path[0])] ??= i.message;
  return fields;
};

export async function submitCheckout(_: FormState, form: FormData): Promise<FormState> {
  const data = Object.fromEntries(form);
  const isDelivery = data.fulfilment === "delivery";
  const b = base.safeParse(data), p = payer.safeParse(data), d = isDelivery ? delivery.safeParse(data) : null;
  if (!b.success || !p.success || (d && !d.success)) {
    const fields = errorsOf(b, p, ...(d ? [d] : []));
    return { fields, error: fields.key || fields.expectedTotal ? "Refresh the page and try again." : "Check the highlighted fields." };
  }
  if (!(await rateLimit("checkout", await clientIp(), 20, 3600))) return { error: "Too many attempts. Wait a while, or message us on WhatsApp." };

  const [settings, cartId, customer] = await Promise.all([getSettings(), currentCartId(), getCustomer()]);
  if (!getGateway()) return { error: "Online payment is not active yet. Please order on WhatsApp." };
  if (!(isDelivery ? settings.deliveryEnabled : settings.collectionEnabled)) return { error: "That option is not available. Choose another." };
  if (settings.maxPaymentAmount && b.data.expectedTotal > settings.maxPaymentAmount) {
    return { error: `Orders above ${formatK(settings.maxPaymentAmount)} cannot be paid in one mobile money payment. Please message us on WhatsApp.` };
  }

  let token: string;
  try {
    const existing = cartId ? null : await db.query.orders.findFirst({ where: eq(orders.idempotencyKey, b.data.key) });
    if (!cartId && !existing) return { error: "Your bag is empty." };
    const order = existing ?? await placeOrder({
      cartId: cartId!, idempotencyKey: b.data.key, customerId: customer?.id ?? null, name: b.data.name, phone: b.data.phone, email: b.data.email || null,
      fulfilment: isDelivery ? "delivery" : "collection", delivery: d?.data ?? null, expectedTotal: b.data.expectedTotal,
    });
    token = order.accessToken;
    if (order.status === "pending_payment") await startPayment(order.id, p.data.method, p.data.payerPhone);
  } catch (e) {
    if (e instanceof OrderError) { revalidatePath("/checkout"); return { error: e.message }; }
    console.error("[checkout]", e);
    return { error: "We could not place your order. You have not been charged. Please try again." };
  }
  after(() => runHousekeeping(5).catch((e) => console.error("[housekeeping]", e)));
  revalidatePath("/", "layout"); // the bag is empty now
  redirect(`/order/${token}`);
}

export async function retryPayment(_: FormState, form: FormData): Promise<FormState> {
  const p = payer.safeParse(Object.fromEntries(form));
  if (!p.success) return { fields: errorsOf(p) };
  if (!(await rateLimit("checkout", await clientIp(), 20, 3600))) return { error: "Too many attempts. Wait a while, or message us on WhatsApp." };
  const token = String(form.get("token") ?? "");
  const [order] = await db.select({ id: orders.id }).from(orders).where(and(eq(orders.accessToken, token)));
  if (!order) return { error: "Order not found." };
  try { await startPayment(order.id, p.data.method, p.data.payerPhone); } catch (e) {
    if (e instanceof OrderError) return { error: e.message };
    console.error("[retry]", e);
    return { error: "We could not start the payment. Please try again." };
  }
  revalidatePath(`/order/${token}`);
  return {};
}
