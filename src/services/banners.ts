import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { banners } from "@/db/schema";

export type Banner = typeof banners.$inferSelect;
export const getActiveBanners = () => db.select().from(banners).where(eq(banners.isActive, true)).orderBy(asc(banners.sort), asc(banners.createdAt));
export const getAllBanners = () => db.select().from(banners).orderBy(asc(banners.placement), asc(banners.sort));
export const getBanner = async (id: string) => (await db.select().from(banners).where(and(eq(banners.id, id))))[0] ?? null;
