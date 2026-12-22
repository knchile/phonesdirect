import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductBuyer } from "@/components/shop/product-buyer";
import { ProductGrid } from "@/components/shop/product-card";
import { RichText } from "@/components/ui/rich-text";
import { siteUrl } from "@/lib/env";
import { formatK } from "@/lib/money";
import { jsonLd, productJsonLd } from "@/lib/seo";
import { getPublicProduct, getPublicProducts, leadVariant, priceOf, type Product } from "@/services/catalogue";
import { getSettings, getZones } from "@/services/settings";

type Props = PageProps<"/products/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getPublicProduct((await params).slug);
  if (!p) return {};
  const from = formatK(priceOf(leadVariant(p.variants)));
  const title = p.seoTitle || `${p.name} Price in Zambia`;
  const description = p.seoDescription || `Buy ${p.name} in Zambia from ${from}. Choose ${p.kind === "iphone" ? "storage, colour and condition" : "your options"} and pay with Airtel Money or MTN MoMo.`;
  return {
    title, description, alternates: { canonical: `/products/${p.slug}` },
    robots: p.isSample ? { index: false } : undefined, // placeholder prices must not reach Google
    openGraph: { title, description, url: `/products/${p.slug}`, ...(p.images[0] ? { images: [p.images[0].url] } : {}) },
  };
}

const toListing = (product: Product) => ({ product, matching: product.variants, variant: leadVariant(product.variants) });

export default async function Page({ params, searchParams }: Props) {
  const [{ slug }, { v }] = await Promise.all([params, searchParams]);
  const [p, s, zones, all] = await Promise.all([getPublicProduct(slug), getSettings(), getZones(), getPublicProducts()]);
  if (!p) notFound();
  const url = `${siteUrl()}/products/${p.slug}`;
  const initial = p.variants.find((x) => x.id === v) ?? leadVariant(p.variants);
  const related = all.filter((x) => x.kind === p.kind && x.id !== p.id).sort((a, b) => Number(b.categoryId === p.categoryId) - Number(a.categoryId === p.categoryId)).slice(0, 4).map(toListing);
  const accessories = p.kind === "iphone" ? all.filter((x) => x.kind === "accessory").slice(0, 4).map(toListing) : [];
  const parent = p.kind === "iphone" ? ["iPhones", "/iphones"] : ["Accessories", "/accessories"];
  const served = zones.filter((z) => z.fee != null);
  return (
    <div className="wrap">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(productJsonLd(p))} />
      <nav aria-label="Breadcrumb" className="py-5 text-[13px] text-muted">
        <Link href={parent[1]} className="hover:text-ink">{parent[0]}</Link>
        {p.kind === "iphone" && <> / <Link href={`/iphones/${p.category.slug}`} className="hover:text-ink">{p.category.name}</Link></>}
      </nav>
      <ProductBuyer
        product={{ name: p.name, slug: p.slug, kind: p.kind, artKey: p.artKey, tagline: p.tagline, isSample: p.isSample }}
        variants={p.variants.map(({ id, storage, colour, colourHex, condition, batteryHealth, sim, price, promoPrice, stock }) => ({ id, storage, colour, colourHex, condition, batteryHealth, sim, price, promoPrice, stock }))}
        images={p.images.map(({ id, url, alt, colour }) => ({ id, url, alt, colour }))} initialId={initial.id} url={url} whatsapp={s.whatsapp} />

      <div className="grid gap-14 pt-20 sm:pt-28 lg:grid-cols-2 lg:gap-16">
        {p.description && <section><h2 className="mb-5 text-2xl font-semibold sm:text-3xl">About this {p.kind === "iphone" ? "iPhone" : "product"}</h2><RichText text={p.description} /></section>}
        {p.specs.length > 0 && (
          <section><h2 className="mb-3 text-2xl font-semibold sm:text-3xl">Specifications</h2>
            <dl>{p.specs.map((x) => <div key={x.label} className="grid grid-cols-[9rem_1fr] gap-4 border-b border-line py-3.5 text-[15px]"><dt className="text-muted">{x.label}</dt><dd>{x.value}</dd></div>)}</dl>
          </section>
        )}
      </div>

      <section className="card mt-20 grid gap-8 p-7 sm:p-12 md:grid-cols-2" aria-label="Delivery and collection">
        {s.deliveryEnabled && <div><h2 className="text-xl font-semibold">Delivery</h2><p className="mt-2 text-[15px] leading-relaxed text-muted">{s.deliveryInfo}</p>
          {served.length > 0 && <ul className="mt-4 text-[15px]">{served.map((z) => <li key={z.province} className="flex justify-between gap-4 border-b border-line py-2"><span>{z.province}{z.estimate && <span className="text-muted">, {z.estimate}</span>}</span><span className="tabular-nums">{z.fee ? formatK(z.fee) : "Free"}</span></li>)}</ul>}</div>}
        {s.collectionEnabled && <div><h2 className="text-xl font-semibold">Collection</h2><p className="mt-2 text-[15px] leading-relaxed whitespace-pre-line text-muted">{s.collectionInfo}</p>{s.address && <p className="mt-3 text-[15px] whitespace-pre-line">{s.address}</p>}</div>}
        {s.warrantyInfo && <div className="md:col-span-2"><h2 className="text-xl font-semibold">Warranty</h2><p className="mt-2 text-[15px] leading-relaxed whitespace-pre-line text-muted">{s.warrantyInfo}</p></div>}
      </section>

      {accessories.length > 0 && <section className="pt-24"><h2 className="h-section mb-8">Goes well with it</h2><ProductGrid items={accessories} /></section>}
      {related.length > 0 && <section className="pt-24"><h2 className="h-section mb-8">You may also like</h2><ProductGrid items={related} /></section>}
    </div>
  );
}
