import { and, eq, inArray, ne, notInArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { inventoryMovements, productImages, products, productVariants } from "@/db/schema";

const nn = (max: number) => z.string().trim().max(max).transform((v) => v || null).nullable();

export const productInput = z.object({
  id: z.uuid().nullable(),
  name: z.string().trim().min(2, "Enter a product name").max(120),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "The web address can only use letters, numbers and dashes").max(120),
  kind: z.enum(["iphone", "accessory"]), categoryId: z.uuid("Choose a category"), artKey: nn(40),
  tagline: z.string().trim().max(160), description: z.string().trim().max(6000),
  specs: z.array(z.object({ label: z.string().trim().min(1).max(60), value: z.string().trim().min(1).max(300) })).max(40),
  status: z.enum(["draft", "active", "archived"]), isFeatured: z.boolean(), isNewArrival: z.boolean(), isBestSeller: z.boolean(), isSample: z.boolean(),
  seoTitle: nn(70), seoDescription: nn(170),
  variants: z.array(z.object({
    id: z.uuid().nullable(), storage: nn(20), colour: nn(40), colourHex: z.string().regex(/^#[0-9a-f]{6}$/i).nullable(),
    condition: z.enum(["new", "refurbished", "used"]), batteryHealth: z.number().int().min(1).max(100).nullable(), sim: nn(60),
    price: z.number({ error: "Every option needs a price" }).int().positive("Every option needs a price").max(2_000_000_000),
    promoPrice: z.number().int().positive().nullable(), stock: z.number().int().min(0).max(100_000),
    /** The stock shown when the page was opened, so that sales made meanwhile are not overwritten. */
    stockWas: z.number().int().min(0), isActive: z.boolean(),
  }).refine((v) => v.promoPrice == null || v.promoPrice < v.price, "An offer price must be lower than the normal price")).min(1, "Add at least one option with a price").max(200),
  images: z.array(z.object({ url: z.string().regex(/^(\/media\/[\w-]+\.webp|https:\/\/res\.cloudinary\.com\/\S+)$/), alt: z.string().trim().max(200), colour: nn(40) })).max(40),
});
export type ProductInput = z.infer<typeof productInput>;
export class EditorError extends Error {}

export async function saveProduct(p: ProductInput, adminId: string): Promise<string> {
  const keys = p.variants.map((v) => [v.storage, v.colour, v.condition, v.batteryHealth, v.sim].join("|").toLowerCase());
  if (new Set(keys).size !== keys.length) throw new EditorError("Two options are identical. Combine them and add up the stock.");
  return db.transaction(async (tx) => {
    const [clash] = await tx.select({ id: products.id }).from(products).where(and(eq(products.slug, p.slug), p.id ? ne(products.id, p.id) : undefined));
    if (clash) throw new EditorError("Another product already uses that web address.");
    const { id, variants, images, ...fields } = p;
    let productId = id;
    if (id) {
      const [cur] = await tx.select().from(products).where(eq(products.id, id)).for("update");
      if (!cur) throw new EditorError("This product no longer exists.");
      await tx.update(products).set({ ...fields, publishedAt: cur.publishedAt ?? (p.status === "active" ? new Date() : null) }).where(eq(products.id, id));
    } else {
      [{ id: productId }] = await tx.insert(products).values({ ...fields, publishedAt: p.status === "active" ? new Date() : null }).returning({ id: products.id });
    }
    const kept = variants.flatMap((v) => v.id ?? []);
    await tx.delete(productVariants).where(and(eq(productVariants.productId, productId!), kept.length ? notInArray(productVariants.id, kept) : undefined));
    // Park the existing rows so that swapping two options cannot trip the unique constraint midway.
    if (kept.length) await tx.update(productVariants).set({ sim: sql`'~' || ${productVariants.id}` }).where(and(eq(productVariants.productId, productId!), inArray(productVariants.id, kept)));
    for (const [sort, { id: vid, stock, stockWas, ...v }] of variants.entries()) {
      let variantId = vid, delta = stock;
      if (vid) {
        delta = stock - stockWas;
        const [row] = await tx.update(productVariants).set({ ...v, sort, stock: sql`greatest(0, ${productVariants.stock} + ${delta})` })
          .where(and(eq(productVariants.id, vid), eq(productVariants.productId, productId!))).returning({ id: productVariants.id });
        if (!row) throw new EditorError("An option was changed by someone else. Reload the page and try again.");
      } else {
        [{ id: variantId }] = await tx.insert(productVariants).values({ ...v, stock, sort, productId: productId! }).returning({ id: productVariants.id });
      }
      if (delta) await tx.insert(inventoryMovements).values({ variantId: variantId!, delta, reason: "admin_adjustment", adminId });
    }
    await tx.delete(productImages).where(eq(productImages.productId, productId!));
    if (images.length) await tx.insert(productImages).values(images.map((i, sort) => ({ ...i, sort, productId: productId! })));
    return productId!;
  });
}
