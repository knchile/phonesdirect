import { and, asc, eq, ilike, inArray, ne, or, type SQL } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { categories, productImages, products, productVariants } from "@/db/schema";
import type { Condition } from "@/lib/constants";
import { storageSize } from "@/lib/variant";

export type Variant = typeof productVariants.$inferSelect;
export type Image = typeof productImages.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Product = typeof products.$inferSelect & { variants: Variant[]; images: Image[]; category: Category };

export const priceOf = (v: Pick<Variant, "price" | "promoPrice">) => v.promoPrice ?? v.price;

async function load(where?: SQL): Promise<Product[]> {
  const rows = await db.select().from(products).innerJoin(categories, eq(categories.id, products.categoryId))
    .where(where).orderBy(asc(categories.sort), asc(products.createdAt), asc(products.name));
  if (!rows.length) return [];
  const ids = rows.map((r) => r.products.id);
  const [variants, images] = await Promise.all([
    db.select().from(productVariants).where(inArray(productVariants.productId, ids)).orderBy(asc(productVariants.sort)),
    db.select().from(productImages).where(inArray(productImages.productId, ids)).orderBy(asc(productImages.sort)),
  ]);
  return rows.map((r) => ({
    ...r.products,
    category: r.categories,
    variants: variants.filter((v) => v.productId === r.products.id),
    images: images.filter((i) => i.productId === r.products.id),
  }));
}

/** Public products only, with only their purchasable variants. */
export const getPublicProducts = cache(async (kind?: "iphone" | "accessory"): Promise<Product[]> => {
  const list = await load(and(eq(products.status, "active"), kind ? eq(products.kind, kind) : undefined));
  return list.map((p) => ({ ...p, variants: p.variants.filter((v) => v.isActive) })).filter((p) => p.variants.length > 0);
});

export const getPublicProduct = cache(async (slug: string): Promise<Product | null> => {
  const [p] = await load(and(eq(products.status, "active"), eq(products.slug, slug)));
  if (!p) return null;
  const variants = p.variants.filter((v) => v.isActive);
  return variants.length ? { ...p, variants } : null;
});

export async function getAdminProducts(q?: string, status?: "draft" | "active" | "archived"): Promise<Product[]> {
  const term = q?.trim() ? `%${q.trim().replace(/[%_\\]/g, "\\$&")}%` : null;
  return load(and(
    term ? or(ilike(products.name, term), ilike(products.slug, term)) : undefined,
    status ? eq(products.status, status) : ne(products.status, "archived"),
  ));
}
export const getAdminProduct = async (id: string): Promise<Product | null> => (await load(eq(products.id, id)))[0] ?? null;

export const getCategories = cache(() => db.select().from(categories).orderBy(asc(categories.sort)));

/* ---------- filtering ---------- */

export const SORTS = {
  featured: "Featured", newest: "Newest", "price-asc": "Price: Low to High", "price-desc": "Price: High to Low", popular: "Most Popular",
} as const;
export type Sort = keyof typeof SORTS;

export type Filters = {
  q?: string;
  model: string[]; storage: string[]; colour: string[]; condition: Condition[];
  min?: number; max?: number; // ngwee
  inStock: boolean; isNew: boolean; best: boolean; offers: boolean;
  sort: Sort;
};

export type Listing = { product: Product; variant: Variant; matching: Variant[] };

/** A product is listed when at least one single variant satisfies every variant-level filter together. */
export function applyFilters(list: Product[], f: Filters): Listing[] {
  const words = (f.q ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  const out: Listing[] = [];
  for (const product of list) {
    if (f.model.length && !f.model.includes(product.slug)) continue;
    if (f.isNew && !product.isNewArrival) continue;
    if (f.best && !product.isBestSeller) continue;
    const matching = product.variants.filter((v) => {
      const price = priceOf(v);
      const hay = `${product.name} ${product.category.name} ${v.storage ?? ""} ${v.colour ?? ""}`.toLowerCase();
      return (!f.storage.length || (v.storage != null && f.storage.includes(v.storage)))
        && (!f.colour.length || (v.colour != null && f.colour.includes(v.colour)))
        && (!f.condition.length || f.condition.includes(v.condition))
        && (f.min == null || price >= f.min) && (f.max == null || price <= f.max)
        && (!f.inStock || v.stock > 0) && (!f.offers || v.promoPrice != null)
        && words.every((w) => hay.includes(w));
    });
    if (matching.length) out.push({ product, matching, variant: leadVariant(matching) });
  }
  const price = (l: Listing) => priceOf(l.variant);
  const newest = (l: Listing) => (l.product.publishedAt ?? l.product.createdAt).getTime();
  const by: Record<Sort, (a: Listing, b: Listing) => number> = {
    featured: (a, b) => Number(b.product.isFeatured) - Number(a.product.isFeatured),
    newest: (a, b) => newest(b) - newest(a),
    "price-asc": (a, b) => price(a) - price(b),
    "price-desc": (a, b) => price(b) - price(a),
    popular: (a, b) => b.product.unitsSold - a.product.unitsSold || Number(b.product.isBestSeller) - Number(a.product.isBestSeller),
  };
  return out.sort(by[f.sort]);
}

/** The variant a card represents: the cheapest one in stock, otherwise the cheapest. */
export function leadVariant(variants: Variant[]): Variant {
  return [...variants].sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0) || priceOf(a) - priceOf(b))[0];
}

const uniq = <T,>(a: T[]) => [...new Set(a)];

export function facets(list: Product[]) {
  const vs = list.flatMap((p) => p.variants);
  return {
    models: list.map((p) => ({ value: p.slug, label: p.name })),
    storage: uniq(vs.flatMap((v) => v.storage ?? [])).sort((a, b) => storageSize(a) - storageSize(b)),
    colours: uniq(vs.flatMap((v) => v.colour ?? [])).sort().map((name) => ({ name, hex: vs.find((v) => v.colour === name)?.colourHex ?? "#ccc" })),
    conditions: uniq(vs.map((v) => v.condition)),
  };
}

type Params = Record<string, string | string[] | undefined>;
export function parseFilters(sp: Params): Filters {
  const many = (k: string) => [sp[k]].flat().flatMap((v) => v?.split(",") ?? []).filter(Boolean).slice(0, 30);
  const one = (k: string) => [sp[k]].flat()[0];
  const kwacha = (k: string) => { const v = one(k); const n = v ? Number(v) : NaN; return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : undefined; };
  const sort = one("sort");
  return {
    q: one("q")?.slice(0, 80), model: many("model"), storage: many("storage"), colour: many("colour"),
    condition: many("condition").filter((c): c is Condition => c === "new" || c === "refurbished" || c === "used"),
    min: kwacha("min"), max: kwacha("max"),
    inStock: one("stock") === "1", isNew: one("new") === "1", best: one("best") === "1", offers: one("offers") === "1",
    sort: sort && sort in SORTS ? (sort as Sort) : "featured",
  };
}
