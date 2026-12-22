import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { deleteProduct } from "@/app/actions/admin";
import { ProductEditor } from "@/components/admin/product-editor";
import { QuickForm } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { getAdminProduct, getCategories } from "@/services/catalogue";

export const metadata: Metadata = { title: "Edit Product" };
const k = (n: number | null) => (n == null ? "" : String(n / 100));
export default async function Page({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [p, categories, sp] = await Promise.all([getAdminProduct(id), getCategories(), searchParams]);
  if (!p) notFound();
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-end gap-4 text-sm">{sp.saved && <span role="status" className="mr-auto text-good">Product added.</span>}{p.status === "active" && <Link className="link" href={`/products/${p.slug}`} target="_blank">View in shop</Link>}
        <QuickForm action={deleteProduct} values={{ id: p.id }} className="min-h-10 text-bad" confirm={`Delete ${p.name} for good? Past orders keep their details. To hide it instead, set it to Archived.`}>Delete product</QuickForm></div>
      {/* Keyed on updatedAt so that ids and stock reload after each save. */}
      <ProductEditor key={p.updatedAt.getTime()} categories={categories} initial={{
        id: p.id, name: p.name, slug: p.slug, kind: p.kind, categoryId: p.categoryId, artKey: p.artKey ?? "", tagline: p.tagline, description: p.description, specs: p.specs, status: p.status,
        isFeatured: p.isFeatured, isNewArrival: p.isNewArrival, isBestSeller: p.isBestSeller, isSample: p.isSample, seoTitle: p.seoTitle ?? "", seoDescription: p.seoDescription ?? "",
        variants: p.variants.map((v) => ({ id: v.id, storage: v.storage ?? "", colour: v.colour ?? "", colourHex: v.colourHex ?? "#d9d9de", condition: v.condition, battery: v.batteryHealth ? String(v.batteryHealth) : "", sim: v.sim ?? "", price: k(v.price), promo: k(v.promoPrice), stock: String(v.stock), stockWas: v.stock, isActive: v.isActive })),
        images: p.images.map((i) => ({ url: i.url, alt: i.alt, colour: i.colour ?? "" })),
      }} />
    </>
  );
}
