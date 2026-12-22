"use server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { adminSessions, adminUsers, banners, customers, deliveryZones, orderEvents, orders, products } from "@/db/schema";
import { endAdminSession, requireAdmin, startAdminSession } from "@/lib/auth";
import { ORDER_STATUS_LABEL, PROVINCES, type OrderStatus } from "@/lib/constants";
import { hashPassword, newToken, sha256, verifyNothing, verifyPassword } from "@/lib/crypto";
import { siteUrl } from "@/lib/env";
import { parseKwacha } from "@/lib/money";
import { normalisePhone } from "@/lib/phone";
import { clientIp } from "@/lib/request";
import { settingsSchema } from "@/lib/settings-schema";
import { changeOrderStatus, OrderError, reconcilePayment, runHousekeeping } from "@/services/orders";
import { EditorError, productInput, saveProduct as persist } from "@/services/product-editor";
import { rateLimit } from "@/services/rate-limit";
import { saveSettings } from "@/services/settings";

export type State = { error?: string; ok?: string };
const uuid = (v: unknown) => z.uuid().parse(v);
const refresh = () => revalidatePath("/", "layout");

export async function adminLogin(_: State, form: FormData): Promise<State> {
  const email = String(form.get("email") ?? "").trim().toLowerCase(), password = String(form.get("password") ?? "").slice(0, 200);
  if (!(await rateLimit("admin-ip", await clientIp(), 20, 900)) || !(await rateLimit("admin-email", email, 8, 900))) return { error: "Too many attempts. Wait 15 minutes and try again." };
  const a = await db.query.adminUsers.findFirst({ where: and(eq(adminUsers.email, email), eq(adminUsers.isActive, true)) });
  if (!(a ? await verifyPassword(password, a.passwordHash) : await verifyNothing(password))) return { error: "That email and password do not match." };
  await startAdminSession(a!.id);
  redirect("/admin");
}
export async function adminLogout() { await endAdminSession(); redirect("/admin/login"); }

export async function changeAdminPassword(_: State, form: FormData): Promise<State> {
  const me = await requireAdmin();
  if (!(await rateLimit("admin-pw", me.id, 8, 900))) return { error: "Too many attempts. Wait 15 minutes and try again." };
  const next = String(form.get("next") ?? "");
  if (next.length < 12 || next.length > 200) return { error: "Use a new password of at least 12 characters." };
  const a = await db.query.adminUsers.findFirst({ where: eq(adminUsers.id, me.id) });
  if (!a || !(await verifyPassword(String(form.get("current") ?? "").slice(0, 200), a.passwordHash))) return { error: "Your current password is not correct." };
  await db.update(adminUsers).set({ passwordHash: await hashPassword(next) }).where(eq(adminUsers.id, me.id));
  await db.delete(adminSessions).where(eq(adminSessions.adminId, me.id));
  await startAdminSession(me.id);
  return { ok: "Password changed. Other devices have been signed out." };
}

/* ---------- products ---------- */

export async function saveProduct(input: unknown): Promise<{ error?: string; id?: string }> {
  const me = await requireAdmin();
  const r = productInput.safeParse(input);
  if (!r.success) {
    const i = r.error.issues[0];
    const row = i.path[0] === "variants" && typeof i.path[1] === "number" ? ` (option ${i.path[1] + 1})` : "";
    return { error: `${i.message}${row}` };
  }
  try { const id = await persist(r.data, me.id); refresh(); return { id }; } catch (e) {
    if (e instanceof EditorError) return { error: e.message };
    console.error("[product]", e);
    return { error: "The product could not be saved. Please try again." };
  }
}

export async function deleteProduct(form: FormData) {
  await requireAdmin();
  await db.delete(products).where(eq(products.id, uuid(form.get("id"))));
  refresh(); redirect("/admin/products");
}
export async function toggleFeatured(form: FormData) {
  await requireAdmin();
  await db.update(products).set({ isFeatured: form.get("on") === "1" }).where(eq(products.id, uuid(form.get("id"))));
  refresh();
}
export async function removeSampleData() {
  await requireAdmin();
  await db.delete(products).where(eq(products.isSample, true));
  await db.update(deliveryZones).set({ fee: null, estimate: "" }).where(eq(deliveryZones.estimate, "Sample fee"));
  refresh();
}

/* ---------- orders and payments ---------- */

export async function setOrderStatus(_: State, form: FormData): Promise<State> {
  const me = await requireAdmin();
  const to = String(form.get("to"));
  if (!(to in ORDER_STATUS_LABEL)) return { error: "Choose a status." };
  try { await changeOrderStatus(uuid(form.get("id")), to as OrderStatus, me.id, form.get("restock") === "on"); } catch (e) {
    if (e instanceof OrderError) return { error: e.message };
    throw e;
  }
  refresh();
  return { ok: "Status updated." };
}
export async function addOrderNote(_: State, form: FormData): Promise<State> {
  const me = await requireAdmin();
  const message = String(form.get("note") ?? "").trim().slice(0, 2000);
  if (!message) return { error: "Write a note first." };
  await db.insert(orderEvents).values({ orderId: uuid(form.get("id")), type: "note", message, adminId: me.id });
  refresh();
  return { ok: "Note added." };
}
export async function resolveReview(form: FormData) {
  const me = await requireAdmin();
  const orderId = uuid(form.get("id"));
  await db.update(orders).set({ needsReview: false }).where(eq(orders.id, orderId));
  await db.insert(orderEvents).values({ orderId, type: "note", message: "Marked as dealt with", adminId: me.id });
  refresh();
}
export async function recheckPayment(_: State, form: FormData): Promise<State> {
  await requireAdmin();
  const state = await reconcilePayment(uuid(form.get("id")));
  refresh();
  return state === "skipped" ? { error: "This payment belongs to a different Lipila environment, or Lipila is not configured." }
    : state === "unknown" ? { error: "Lipila could not confirm a status. Try again shortly." } : { ok: `Lipila says: ${state}.` };
}
export async function recheckAll(): Promise<State> {
  await requireAdmin();
  const r = await runHousekeeping(40);
  refresh();
  return { ok: `Checked ${r.checked} payments, expired ${r.expired} orders.` };
}

export async function createResetLink(_: State & { link?: string }, form: FormData): Promise<State & { link?: string }> {
  await requireAdmin();
  const token = newToken();
  await db.update(customers).set({ resetTokenHash: sha256(token), resetExpiresAt: new Date(Date.now() + 3_600_000) }).where(eq(customers.id, uuid(form.get("id"))));
  return { link: `${siteUrl()}/account/reset?token=${token}` };
}

/* ---------- website ---------- */

const href = z.string().trim().max(300).regex(/^(\/(?!\/)\S*|https:\/\/\S+)?$/, "Links must start with / or https://");
const image = z.string().regex(/^(\/media\/[\w-]+\.webp|https:\/\/res\.cloudinary\.com\/\S+)?$/).transform((v) => v || null);
export async function saveBanner(_: State, form: FormData): Promise<State> {
  await requireAdmin();
  const r = z.object({
    placement: z.enum(["hero", "promo"]), eyebrow: z.string().trim().max(80), title: z.string().trim().min(2, "Enter a headline").max(120), body: z.string().trim().max(400),
    ctaLabel: z.string().trim().max(40), ctaHref: href, secondaryLabel: z.string().trim().max(40).default(""), secondaryHref: href.default(""), imageUrl: image,
  }).safeParse(Object.fromEntries(form));
  if (!r.success) return { error: r.error.issues[0].message };
  const data = { ...r.data, isActive: form.get("isActive") === "on" };
  const id = String(form.get("id") ?? "");
  if (id) await db.update(banners).set(data).where(eq(banners.id, uuid(id))); else await db.insert(banners).values(data);
  refresh();
  if (!id) redirect("/admin/homepage");
  return { ok: "Saved." };
}
export async function deleteBanner(form: FormData) { await requireAdmin(); await db.delete(banners).where(eq(banners.id, uuid(form.get("id")))); refresh(); }

/** One action for every settings form: only the fields that were on the form are changed. */
export async function saveStoreSettings(_: State, form: FormData): Promise<State> {
  await requireAdmin();
  const patch: Record<string, unknown> = {};
  for (const key of Object.keys(settingsSchema.shape)) if (form.has(key)) patch[key] = form.get(key);
  for (const key of ["phone", "whatsapp"]) if (key in patch) {
    const n = normalisePhone(String(patch[key]));
    if (!n) return { error: "Enter a Zambian mobile number, for example 0964 790 638." };
    patch[key] = n;
  }
  for (const key of ["deliveryEnabled", "collectionEnabled"]) if (form.has(`has_${key}`)) patch[key] = form.get(key) === "on";
  if ("maxPaymentAmount" in patch) {
    const raw = String(patch.maxPaymentAmount).trim();
    patch.maxPaymentAmount = raw ? parseKwacha(raw) : null;
    if (raw && !patch.maxPaymentAmount) return { error: "Enter the limit as an amount in Kwacha, or leave it empty." };
  }
  if (form.has("trust_title_0")) {
    patch.trust = [0, 1, 2, 3].map((i) => ({ title: String(form.get(`trust_title_${i}`) ?? "").trim(), body: String(form.get(`trust_body_${i}`) ?? "").trim() })).filter((t) => t.title && t.body);
  }
  try { await saveSettings(patch); } catch (e) {
    if (e instanceof z.ZodError) return { error: `Check “${String(e.issues[0].path[0])}”: ${e.issues[0].message}` };
    throw e;
  }
  refresh();
  return { ok: "Saved." };
}

export async function saveDelivery(_: State, form: FormData): Promise<State> {
  await requireAdmin();
  const rows: (typeof deliveryZones.$inferInsert)[] = [];
  for (const [i, province] of PROVINCES.entries()) {
    const raw = String(form.get(`fee_${i}`) ?? "").trim();
    const fee = raw ? parseKwacha(raw) : null;
    if (raw && fee == null) return { error: `The fee for ${province} is not a valid amount.` };
    rows.push({ province, fee, estimate: String(form.get(`estimate_${i}`) ?? "").trim().slice(0, 80), sort: i });
  }
  await db.transaction(async (tx) => {
    for (const r of rows) await tx.insert(deliveryZones).values(r).onConflictDoUpdate({ target: deliveryZones.province, set: { fee: r.fee, estimate: r.estimate } });
  });
  refresh();
  return { ok: "Delivery fees saved." };
}
