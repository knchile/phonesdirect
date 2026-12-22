import "server-only";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/db";
import { adminSessions, adminUsers, customers, customerSessions } from "@/db/schema";
import { newToken, sha256 } from "./crypto";
import { siteUrl } from "./env";

export const ADMIN_COOKIE = "pd_admin";
const CUSTOMER_COOKIE = "pd_customer";
const DAY = 86_400_000;

export const cookieOptions = (maxAgeMs: number, path = "/") => ({
  httpOnly: true,
  secure: siteUrl().startsWith("https://"),
  sameSite: "lax" as const,
  path,
  maxAge: Math.floor(maxAgeMs / 1000),
});

export async function startAdminSession(adminId: string) {
  const token = newToken();
  await db.insert(adminSessions).values({ tokenHash: sha256(token), adminId, expiresAt: new Date(Date.now() + DAY / 2) });
  await db.update(adminUsers).set({ lastLoginAt: new Date() }).where(eq(adminUsers.id, adminId));
  (await cookies()).set(ADMIN_COOKIE, token, cookieOptions(DAY / 2));
}

export const getAdmin = cache(async () => {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token) return null;
  const [row] = await db.select({ id: adminUsers.id, name: adminUsers.name, email: adminUsers.email })
    .from(adminSessions).innerJoin(adminUsers, eq(adminUsers.id, adminSessions.adminId))
    .where(and(eq(adminSessions.tokenHash, sha256(token)), gt(adminSessions.expiresAt, new Date()), eq(adminUsers.isActive, true)));
  return row ?? null;
});

/** Call first in every admin page, action and route handler. */
export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

export async function endAdminSession() {
  const jar = await cookies();
  const token = jar.get(ADMIN_COOKIE)?.value;
  if (token) await db.delete(adminSessions).where(eq(adminSessions.tokenHash, sha256(token)));
  jar.delete(ADMIN_COOKIE);
}

export async function startCustomerSession(customerId: string) {
  const token = newToken();
  await db.insert(customerSessions).values({ tokenHash: sha256(token), customerId, expiresAt: new Date(Date.now() + 30 * DAY) });
  (await cookies()).set(CUSTOMER_COOKIE, token, cookieOptions(30 * DAY));
}

export const getCustomer = cache(async () => {
  const token = (await cookies()).get(CUSTOMER_COOKIE)?.value;
  if (!token) return null;
  const [row] = await db.select({
    id: customers.id, name: customers.name, phone: customers.phone, email: customers.email,
    address: customers.address, town: customers.town, province: customers.province,
  }).from(customerSessions).innerJoin(customers, eq(customers.id, customerSessions.customerId))
    .where(and(eq(customerSessions.tokenHash, sha256(token)), gt(customerSessions.expiresAt, new Date())));
  return row ?? null;
});

export async function endCustomerSession() {
  const jar = await cookies();
  const token = jar.get(CUSTOMER_COOKIE)?.value;
  if (token) await db.delete(customerSessions).where(eq(customerSessions.tokenHash, sha256(token)));
  jar.delete(CUSTOMER_COOKIE);
}
