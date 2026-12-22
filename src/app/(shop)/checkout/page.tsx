import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/shop/checkout-form";
import { PageHead } from "@/components/shop/listing";
import { getCustomer } from "@/lib/auth";
import { formatK } from "@/lib/money";
import { whatsappUrl } from "@/lib/phone";
import { variantLabel } from "@/lib/variant";
import { getCart } from "@/services/cart";
import { getGateway } from "@/services/payments";
import { getSettings, getZones } from "@/services/settings";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function Page({ searchParams }: PageProps<"/checkout">) {
  const [cart, s, zones, customer, sp] = await Promise.all([getCart(), getSettings(), getZones(), getCustomer(), searchParams]);
  if (!cart.lines.length) redirect("/cart");
  const lines = cart.lines.map((l) => ({ id: l.id, name: l.product.name, label: variantLabel(l.variant), quantity: l.quantity, total: l.lineTotal }));
  const served = zones.flatMap((z) => (z.fee == null ? [] : [{ province: z.province, fee: z.fee, estimate: z.estimate }]));
  const text = [`Hello ${s.storeName}, I would like to order:`, ...lines.map((l) => `• ${l.quantity} × ${l.name} (${l.label}), ${formatK(l.total)}`), `Subtotal: ${formatK(cart.subtotal)}`].join("\n");
  return (
    <div className="wrap">
      <PageHead title="Checkout" />
      <CheckoutForm orderKey={randomUUID()} subtotal={cart.subtotal} lines={lines} zones={served} delivery={s.deliveryEnabled} collection={s.collectionEnabled}
        collectionInfo={s.collectionInfo} address={s.address} customer={customer} blocked={cart.hasProblem}
        province={served.some((z) => z.province === sp.province) ? String(sp.province) : ""} whatsappHref={getGateway() ? null : whatsappUrl(s.whatsapp, text)} />
    </div>
  );
}
