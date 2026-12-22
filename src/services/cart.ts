import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { cache } from "react";
import { db } from "@/db";
import { cartItems, carts, productImages, products, productVariants } from "@/db/schema";
import { cookieOptions } from "@/lib/auth";
import { MAX_QTY } from "@/lib/constants";
import { newToken, sha256 } from "@/lib/crypto";
import { priceOf } from "./catalogue";

const COOKIE = "pd_cart";
const NINETY_DAYS = 90 * 86_400_000;

export async function currentCartId(): Promise<string | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [c] = await db.select({ id: carts.id }).from(carts).where(eq(carts.tokenHash, sha256(token)));
  return c?.id ?? null;
}

async function ensureCart(): Promise<string> {
  const id = await currentCartId();
  if (id) return id;
  const token = newToken();
  const [c] = await db.insert(carts).values({ tokenHash: sha256(token) }).returning();
  (await cookies()).set(COOKIE, token, cookieOptions(NINETY_DAYS));
  return c.id;
}

export const getCart = cache(async () => {
  const cartId = await currentCartId();
  if (!cartId) return { id: null, lines: [], subtotal: 0, count: 0, hasProblem: false };
  const rows = await db.select({ item: cartItems, variant: productVariants, product: products })
    .from(cartItems)
    .innerJoin(productVariants, eq(productVariants.id, cartItems.variantId))
    .innerJoin(products, eq(products.id, productVariants.productId))
    .where(eq(cartItems.cartId, cartId)).orderBy(asc(cartItems.createdAt));
  const lines = await Promise.all(rows.map(async ({ item, variant, product }) => {
    const [images, siblings] = await Promise.all([
      db.select().from(productImages).where(eq(productImages.productId, product.id)).orderBy(asc(productImages.sort)),
      db.select().from(productVariants).where(and(eq(productVariants.productId, product.id), eq(productVariants.isActive, true))).orderBy(asc(productVariants.sort)),
    ]);
    const available = product.status === "active" && variant.isActive;
    return {
      id: item.id, quantity: item.quantity, variant, product, siblings,
      image: (images.find((i) => i.colour === variant.colour) ?? images[0])?.url ?? null,
      unitPrice: priceOf(variant), lineTotal: priceOf(variant) * item.quantity,
      problem: !available ? "No longer available" : variant.stock === 0 ? "Sold out" : variant.stock < item.quantity ? `Only ${variant.stock} left` : null,
    };
  }));
  return {
    id: cartId, lines,
    subtotal: lines.reduce((n, l) => n + l.lineTotal, 0),
    count: lines.reduce((n, l) => n + l.quantity, 0),
    hasProblem: lines.some((l) => l.problem),
  };
});
export type Cart = Awaited<ReturnType<typeof getCart>>;

async function purchasable(variantId: string) {
  const [row] = await db.select({ stock: productVariants.stock }).from(productVariants)
    .innerJoin(products, eq(products.id, productVariants.productId))
    .where(and(eq(productVariants.id, variantId), eq(productVariants.isActive, true), eq(products.status, "active")));
  return row ?? null;
}

type Result = { ok: true } | { ok: false; error: string };

export async function addItem(variantId: string, quantity: number): Promise<Result> {
  const v = await purchasable(variantId);
  if (!v) return { ok: false, error: "This option is no longer available." };
  if (v.stock === 0) return { ok: false, error: "This option is sold out." };
  const cartId = await ensureCart();
  const cap = Math.min(v.stock, MAX_QTY);
  const [row] = await db.insert(cartItems).values({ cartId, variantId, quantity: Math.min(quantity, cap) })
    .onConflictDoUpdate({ target: [cartItems.cartId, cartItems.variantId], set: { quantity: sql`least(${cartItems.quantity} + ${quantity}, ${cap})` } }).returning();
  await db.update(carts).set({ updatedAt: new Date() }).where(eq(carts.id, cartId));
  return row ? { ok: true } : { ok: false, error: "Could not add to your bag." };
}

export async function setQuantity(itemId: string, quantity: number): Promise<Result> {
  const cartId = await currentCartId();
  if (!cartId) return { ok: false, error: "Your bag is empty." };
  const mine = and(eq(cartItems.id, itemId), eq(cartItems.cartId, cartId));
  if (quantity <= 0) { await db.delete(cartItems).where(mine); return { ok: true }; }
  const [item] = await db.select().from(cartItems).where(mine);
  if (!item) return { ok: false, error: "That item is no longer in your bag." };
  const v = await purchasable(item.variantId);
  if (!v || v.stock === 0) return { ok: false, error: "This option is sold out." };
  await db.update(cartItems).set({ quantity: Math.min(quantity, v.stock, MAX_QTY) }).where(mine);
  return quantity > v.stock ? { ok: false, error: `Only ${v.stock} left.` } : { ok: true };
}

export async function switchVariant(itemId: string, variantId: string): Promise<Result> {
  const cartId = await currentCartId();
  if (!cartId) return { ok: false, error: "Your bag is empty." };
  const [item] = await db.select({ quantity: cartItems.quantity, productId: productVariants.productId }).from(cartItems)
    .innerJoin(productVariants, eq(productVariants.id, cartItems.variantId))
    .where(and(eq(cartItems.id, itemId), eq(cartItems.cartId, cartId)));
  const [target] = await db.select({ productId: productVariants.productId }).from(productVariants).where(eq(productVariants.id, variantId));
  if (!item || !target || item.productId !== target.productId) return { ok: false, error: "That option is not available." };
  const added = await addItem(variantId, item.quantity);
  if (!added.ok) return added;
  await db.delete(cartItems).where(and(eq(cartItems.id, itemId), eq(cartItems.cartId, cartId)));
  return { ok: true };
}
