import "dotenv/config";
import { count } from "drizzle-orm";
import { closeDb, db } from "../src/db";
import { banners, categories, deliveryZones, storeSettings } from "../src/db/schema";
import { PROVINCES } from "../src/lib/constants";
import { defaultSettings } from "../src/lib/settings-schema";

/** Safe to run on production, any number of times: adds missing structure, never products or prices. */
export async function seedBase() {
  await db.insert(categories).values([
    { slug: "iphone-17-series", name: "iPhone 17 Series", kind: "iphone" as const, description: "The newest iPhones, including iPhone 17 Pro and iPhone Air." },
    { slug: "iphone-16-series", name: "iPhone 16 Series", kind: "iphone" as const, description: "Camera Control and A18 performance." },
    { slug: "iphone-15-series", name: "iPhone 15 Series", kind: "iphone" as const, description: "The first iPhones with USB-C." },
    { slug: "iphone-14-series", name: "iPhone 14 Series", kind: "iphone" as const, description: "A dependable everyday iPhone at a lower price." },
    { slug: "other-iphones", name: "Other iPhones", kind: "iphone" as const, description: "Earlier models, from iPhone 11 to iPhone 13." },
    { slug: "accessories", name: "Apple Accessories", kind: "accessory" as const, description: "Chargers, cables, cases and audio." },
  ].map((c, sort) => ({ ...c, sort }))).onConflictDoNothing();
  // No fees are invented: every province starts as "not served" until the shop sets a price.
  await db.insert(deliveryZones).values(PROVINCES.map((province, sort) => ({ province, sort }))).onConflictDoNothing();
  await db.insert(storeSettings).values({ id: 1, data: defaultSettings }).onConflictDoNothing();
  const [{ n }] = await db.select({ n: count() }).from(banners);
  if (n === 0) {
    await db.insert(banners).values([
      {
        placement: "hero", title: "Your Next iPhone Starts Here.",
        body: "Discover the latest Apple iPhones at Phones Direct. Premium devices, great prices and convenient payment options across Zambia.",
        ctaLabel: "Shop iPhones", ctaHref: "/iphones", secondaryLabel: "Explore deals", secondaryHref: "/offers",
      },
      { placement: "promo", title: "Upgrade Your iPhone. Upgrade Your Experience.", body: "See which devices are on offer right now.", ctaLabel: "See current offers", ctaHref: "/offers" },
    ]);
  }
}

if (process.argv[1]?.endsWith("seed.ts")) {
  seedBase().then(() => { console.log("Categories, provinces, settings and banners are in place."); return closeDb(); })
    .catch((e) => { console.error(e); process.exit(1); });
}
