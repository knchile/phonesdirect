"use server";
import { and, desc, eq, gt, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { customers, customerSessions, orderEvents, orderItems, orders } from "@/db/schema";
import { endCustomerSession, getCustomer, startCustomerSession } from "@/lib/auth";
import { PROVINCES, type OrderStatus } from "@/lib/constants";
import { hashPassword, sha256, verifyNothing, verifyPassword } from "@/lib/crypto";
import { normalisePhone } from "@/lib/phone";
import { clientIp } from "@/lib/request";
import { rateLimit } from "@/services/rate-limit";
import type { FormState } from "./checkout";

const SLOW = "Too many attempts. Please wait 15 minutes and try again.";
const password = z.string().min(8, "Use at least 8 characters").max(200);

export async function register(_: FormState, form: FormData): Promise<FormState> {
  if (!(await rateLimit("register", await clientIp(), 10, 3600))) return { error: SLOW };
  const phone = normalisePhone(String(form.get("phone") ?? ""));
  const r = z.object({ name: z.string().trim().min(3, "Enter your full name").max(100), password }).safeParse(Object.fromEntries(form));
  if (!r.success || !phone) {
    const fields: Record<string, string> = phone ? {} : { phone: "Enter a Zambian mobile number" };
    for (const i of r.error?.issues ?? []) fields[String(i.path[0])] ??= i.message;
    return { fields };
  }
  const [c] = await db.insert(customers).values({ name: r.data.name, phone, passwordHash: await hashPassword(r.data.password) }).onConflictDoNothing().returning();
  if (!c) return { error: "An account with this number already exists. Sign in instead." };
  await startCustomerSession(c.id);
  redirect("/account");
}

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const phone = normalisePhone(String(form.get("phone") ?? "")), pw = String(form.get("password") ?? "").slice(0, 200);
  if (!phone || !pw) return { error: "Enter your phone number and password." };
  if (!(await rateLimit("login-ip", await clientIp(), 30, 900)) || !(await rateLimit("login-phone", phone, 8, 900))) return { error: SLOW };
  const c = await db.query.customers.findFirst({ where: eq(customers.phone, phone) });
  if (!(c ? await verifyPassword(pw, c.passwordHash) : await verifyNothing(pw))) return { error: "That phone number and password do not match." };
  await startCustomerSession(c!.id);
  redirect("/account");
}

export async function signOut() { await endCustomerSession(); redirect("/account"); }

export async function saveProfile(_: FormState, form: FormData): Promise<FormState & { ok?: boolean }> {
  const me = await getCustomer();
  if (!me) redirect("/account");
  const r = z.object({
    name: z.string().trim().min(3, "Enter your full name").max(100), email: z.union([z.literal(""), z.email("Check the email address")]),
    address: z.string().trim().max(300), town: z.string().trim().max(80), province: z.union([z.literal(""), z.enum(PROVINCES)]),
  }).safeParse(Object.fromEntries(form));
  if (!r.success) return { fields: Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message])) };
  const { name, email, address, town, province } = r.data;
  await db.update(customers).set({ name, email: email || null, address: address || null, town: town || null, province: province || null }).where(eq(customers.id, me.id));
  revalidatePath("/account");
  return { ok: true };
}

export async function resetPassword(_: FormState, form: FormData): Promise<FormState> {
  if (!(await rateLimit("reset", await clientIp(), 10, 3600))) return { error: SLOW };
  const p = password.safeParse(form.get("password"));
  if (!p.success) return { fields: { password: p.error.issues[0].message } };
  const [c] = await db.update(customers).set({ passwordHash: await hashPassword(p.data), resetTokenHash: null, resetExpiresAt: null })
    .where(and(eq(customers.resetTokenHash, sha256(String(form.get("token") ?? ""))), gt(customers.resetExpiresAt, new Date()))).returning();
  if (!c) return { error: "This link has expired. Ask us on WhatsApp for a new one." };
  await db.delete(customerSessions).where(eq(customerSessions.customerId, c.id));
  await startCustomerSession(c.id);
  redirect("/account");
}

export type Tracked = {
  number: string; status: OrderStatus; fulfilment: "delivery" | "collection"; placed: string;
  items: { name: string; label: string; quantity: number }[]; history: { label: string; at: string }[];
};

/** Shows progress only. Address, payment number and amounts need the private order link or an account. */
export async function trackOrder(_: { error?: string; order?: Tracked }, form: FormData): Promise<{ error?: string; order?: Tracked }> {
  const number = String(form.get("number") ?? "").trim().toUpperCase(), phone = normalisePhone(String(form.get("phone") ?? ""));
  if (!/^PD-\d{4}-\d{5,}$/.test(number)) return { error: "Enter your order number as it appears on your confirmation, for example PD-2026-00001." };
  if (!phone) return { error: "Enter the phone number you used for the order." };
  if (!(await rateLimit("track", await clientIp(), 20, 900))) return { error: SLOW };
  const o = await db.query.orders.findFirst({ where: and(eq(orders.number, number), eq(orders.customerPhone, phone)) });
  if (!o) return { error: "We could not find an order with that number and phone. Check both and try again." };
  const [items, events] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, o.id)),
    db.select().from(orderEvents).where(and(eq(orderEvents.orderId, o.id), inArray(orderEvents.type, ["status"]))).orderBy(desc(orderEvents.id)),
  ]);
  return { order: {
    number: o.number, status: o.status, fulfilment: o.fulfilment, placed: o.createdAt.toISOString(),
    items: items.map((i) => ({ name: i.productName, label: i.variantLabel, quantity: i.quantity })),
    history: events.flatMap((e) => (e.status ? [{ label: e.status, at: e.createdAt.toISOString() }] : [])),
  } };
}
