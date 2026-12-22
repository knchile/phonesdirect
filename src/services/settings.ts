import { asc, eq } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { deliveryZones, storeSettings } from "@/db/schema";
import { readSettings, settingsSchema, type StoreSettings } from "@/lib/settings-schema";

export const getSettings = cache(async (): Promise<StoreSettings> => {
  const [row] = await db.select().from(storeSettings).where(eq(storeSettings.id, 1));
  return readSettings(row?.data ?? {});
});

export async function saveSettings(patch: Partial<StoreSettings>) {
  const [row] = await db.select().from(storeSettings).where(eq(storeSettings.id, 1));
  const data = settingsSchema.parse({ ...readSettings(row?.data ?? {}), ...patch });
  await db.insert(storeSettings).values({ id: 1, data }).onConflictDoUpdate({ target: storeSettings.id, set: { data } });
}

export const getZones = cache(() => db.select().from(deliveryZones).orderBy(asc(deliveryZones.sort)));
