import "dotenv/config";
import { eq, isNull } from "drizzle-orm";
import { closeDb, db } from "../src/db";
import { categories, deliveryZones, products, productVariants } from "../src/db/schema";
import { IPHONE_MODELS } from "../src/lib/iphone-models";
import { seedBase } from "./seed";

/**
 * SAMPLE DATA for development. Prices and stock are placeholders, not Phones Direct's.
 * Every product is flagged is_sample: it is labelled on the site and cannot be bought with live payments.
 */
if (process.env.LIPILA_ENV === "production" || process.env.VERCEL_ENV === "production") {
  console.error("Refusing to add sample data to a production store.");
  process.exit(1);
}

type Row = [slug: string, base: number, opts?: { cond?: "new" | "refurbished" | "used"; battery?: number; promo?: number; featured?: boolean; isNew?: boolean; best?: boolean; step?: number }];
const PHONES: Row[] = [
  ["iphone-17-pro-max", 41000, { featured: true, isNew: true }], ["iphone-17-pro", 37000, { featured: true, isNew: true }],
  ["iphone-air", 32000, { isNew: true, featured: true }], ["iphone-17", 26000, { featured: true, isNew: true }],
  ["iphone-16-pro-max", 34000, { featured: true, promo: 0.94, best: true }], ["iphone-16-pro", 29000, { featured: true }], ["iphone-16-plus", 24000], ["iphone-16", 21000, { featured: true }],
  ["iphone-15-pro-max", 24000, { cond: "used", battery: 91, promo: 0.92 }], ["iphone-15-pro", 20000, { cond: "used", battery: 89 }],
  ["iphone-15", 16500, { featured: true, best: true }], ["iphone-14-pro", 16000, { cond: "refurbished", battery: 96 }],
  ["iphone-14", 12500, { cond: "used", battery: 88, promo: 0.9 }], ["iphone-13", 10000, { cond: "used", battery: 86, best: true }], ["iphone-12", 7500, { cond: "used", battery: 84 }],
];

/** Vary the leading colour so the sample grid is not all black phones. */
const rotate = <T,>(a: T[], n: number) => [...a.slice(n % a.length), ...a.slice(0, n % a.length)];

async function main() {
  await seedBase();
  const cats = Object.fromEntries((await db.select().from(categories)).map((c) => [c.slug, c.id]));
  await db.delete(products).where(eq(products.isSample, true));
  const taken = new Set((await db.select({ slug: products.slug }).from(products)).map((p) => p.slug));
  for (const [pi, [slug, base, o = {}]] of PHONES.entries()) {
    if (taken.has(slug)) continue;
    const model = IPHONE_MODELS.find((x) => x.slug === slug)!;
    const [p] = await db.insert(products).values({
      slug, name: model.name, kind: "iphone", categoryId: cats[model.category], artKey: model.art, specs: model.specs, status: "active",
      description: `Sample listing for ${model.name}. Replace this text, the price and the stock in the admin dashboard, and upload photographs of the actual device.`,
      isFeatured: !!o.featured, isNewArrival: !!o.isNew, isBestSeller: !!o.best, isSample: true, publishedAt: new Date(),
    }).returning();
    let sort = 0;
    await db.insert(productVariants).values(model.storage.slice(0, 3).flatMap((storage, si) => rotate(model.colours, pi).map(([colour, colourHex], ci) => {
      const price = (base + si * 3500) * 100;
      return {
        productId: p.id, storage, colour, colourHex, condition: o.cond ?? ("new" as const), batteryHealth: o.battery ?? null, price,
        promoPrice: o.promo ? Math.round((price * o.promo) / 50000) * 50000 : null, stock: (si + ci) % 5 === 4 ? 0 : 4 - si, sort: sort++,
      };
    })));
  }
  const ACC: [string, string, string, number, [string, string][]][] = [
    ["usb-c-power-adapter", "USB-C Power Adapter", "adapter", 650, [["White", "#f7f7f7"]]],
    ["usb-c-charge-cable", "USB-C Charge Cable", "cable", 350, [["White", "#f7f7f7"]]],
    ["silicone-case", "Silicone Case with MagSafe", "case", 850, [["Deep Navy", "#262d4f"], ["Clay", "#c98f6d"], ["Sage", "#a4b092"]]],
    ["wireless-earbuds", "Wireless Earbuds", "earbuds", 4500, [["White", "#f7f7f7"]]],
  ];
  for (const [slug, name, artKey, k, colours] of ACC) {
    if (taken.has(slug)) continue;
    const [p] = await db.insert(products).values({
      slug, name, kind: "accessory", categoryId: cats.accessories, artKey, status: "active", isSample: true, publishedAt: new Date(),
      description: `Sample accessory. Replace this listing with the exact product you stock.`,
    }).returning();
    await db.insert(productVariants).values(colours.map(([colour, colourHex], sort) => ({ productId: p.id, colour, colourHex, price: k * 100, stock: 8, sort })));
  }
  // Placeholder fee so that delivery can be tried out in development.
  if ((await db.select().from(deliveryZones).where(isNull(deliveryZones.fee))).length === 10) {
    await db.update(deliveryZones).set({ fee: 10000, estimate: "Sample fee" }).where(eq(deliveryZones.province, "Lusaka"));
  }
  console.log("Sample products added. Remove them with: npm run db:clear-demo");
  await closeDb();
}
main().catch((e) => { console.error(e); process.exit(1); });
