"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { addItem, setQuantity, switchVariant } from "@/services/cart";

const uuid = z.uuid();
const qty = z.number().int().min(0).max(100);
const bad = { ok: false as const, error: "Something went wrong. Refresh the page and try again." };

export async function addToCart(variantId: string, quantity = 1) {
  if (!uuid.safeParse(variantId).success || !qty.min(1).safeParse(quantity).success) return bad;
  const r = await addItem(variantId, quantity);
  if (r.ok) revalidatePath("/", "layout");
  return r;
}

export async function buyNow(variantId: string, quantity = 1) {
  const r = await addToCart(variantId, quantity);
  if (!r.ok) return r;
  redirect("/checkout");
}

export async function updateQuantity(itemId: string, quantity: number) {
  if (!uuid.safeParse(itemId).success || !qty.safeParse(quantity).success) return bad;
  const r = await setQuantity(itemId, quantity);
  revalidatePath("/", "layout");
  return r;
}

export async function changeVariant(itemId: string, variantId: string) {
  if (!uuid.safeParse(itemId).success || !uuid.safeParse(variantId).success) return bad;
  const r = await switchVariant(itemId, variantId);
  revalidatePath("/", "layout");
  return r;
}
