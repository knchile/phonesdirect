import type { Metadata } from "next";
import Link from "next/link";
import { CartControls } from "@/components/shop/cart-line";
import { CartSummary } from "@/components/shop/cart-summary";
import { PageHead } from "@/components/shop/listing";
import { ProductImage } from "@/components/shop/product-image";
import { MAX_QTY } from "@/lib/constants";
import { formatK } from "@/lib/money";
import { variantLabel } from "@/lib/variant";
import { getCart } from "@/services/cart";
import { priceOf } from "@/services/catalogue";
import { getSettings, getZones } from "@/services/settings";

export const metadata: Metadata = { title: "Shopping Bag", robots: { index: false } };

export default async function CartPage() {
  const [cart, s, zones] = await Promise.all([getCart(), getSettings(), getZones()]);
  if (!cart.lines.length) {
    return <div className="wrap"><PageHead title="Your bag is empty.">Items you add stay here for your next visit.</PageHead><Link href="/iphones" className="btn-primary">Shop iPhones</Link></div>;
  }
  return (
    <div className="wrap">
      <PageHead title="Your bag" />
      <div className="grid gap-10 lg:grid-cols-[1fr_380px] lg:gap-16">
        <ul className="border-t border-line">
          {cart.lines.map((l) => (
            <li key={l.id} className="grid grid-cols-[88px_1fr] gap-5 border-b border-line py-7 sm:grid-cols-[132px_1fr] sm:gap-8">
              <Link href={`/products/${l.product.slug}?v=${l.variant.id}`} className="card relative block aspect-[4/5] rounded-2xl p-3" tabIndex={-1} aria-hidden>
                <div className="relative h-full"><ProductImage product={{ ...l.product, images: l.image ? [{ id: "", productId: "", url: l.image, alt: "", colour: null, sort: 0 }] : [] }} variant={l.variant} sizes="132px" /></div>
              </Link>
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <h2 className="text-lg font-semibold"><Link href={`/products/${l.product.slug}?v=${l.variant.id}`}>{l.product.name}</Link></h2>
                  <p className="font-medium tabular-nums">{formatK(l.lineTotal)}</p>
                </div>
                <p className="mt-1 text-sm text-muted">{variantLabel(l.variant)}</p>
                {l.quantity > 1 && <p className="mt-1 text-sm text-muted tabular-nums">{formatK(l.unitPrice)} each</p>}
                {l.problem && <p className="mt-2 text-sm font-medium text-bad" role="alert">{l.problem}</p>}
                <CartControls id={l.id} quantity={l.quantity} max={Math.min(l.variant.stock, MAX_QTY)} variantId={l.variant.id} name={l.product.name}
                  options={l.siblings.map((v) => ({ id: v.id, label: variantLabel(v), price: priceOf(v), stock: v.stock }))} />
              </div>
            </li>
          ))}
        </ul>
        <CartSummary subtotal={cart.subtotal} blocked={cart.hasProblem} delivery={s.deliveryEnabled} collection={s.collectionEnabled}
          zones={zones.flatMap((z) => (z.fee == null ? [] : [{ province: z.province, fee: z.fee }]))} />
      </div>
    </div>
  );
}
