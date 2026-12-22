import { ArrowRight, BadgeCheck, MessageCircle, Smartphone, Tag } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { AccessoryArt, PhoneArt } from "@/components/art/device";
import { ProductGrid } from "@/components/shop/product-card";
import { TikTokIcon } from "@/components/ui/icons";
import { siteUrl } from "@/lib/env";
import { jsonLd } from "@/lib/seo";
import { getActiveBanners, type Banner } from "@/services/banners";
import { getCategories, getPublicProducts, leadVariant } from "@/services/catalogue";
import { getSettings } from "@/services/settings";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const CATEGORY_ART: Record<string, [art: string, hex: string]> = {
  "iphone-17-series": ["pro-plateau", "#d9763c"], "iphone-16-series": ["dual-vertical", "#9aadf6"], "iphone-15-series": ["pro-square", "#9b968c"],
  "iphone-14-series": ["pro-square", "#594f63"], "other-iphones": ["dual-diagonal", "#a7c1d9"],
};
const TRUST_ICONS = [BadgeCheck, Tag, Smartphone, MessageCircle];

function Hero({ b }: { b: Banner }) {
  return (
    <section className="relative overflow-hidden bg-brand-deep text-white">
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(60%_70%_at_72%_58%,#4a3a94_0%,#271c5a_42%,transparent_75%)]" />
      <div className="wrap relative grid items-center gap-4 pt-14 lg:min-h-[640px] lg:grid-cols-[1fr_1.05fr] lg:pt-0">
        <div className="rise relative z-10 max-w-xl">
          {b.eyebrow && <p className="mb-4 text-sm text-white/70">{b.eyebrow}</p>}
          <h1 className="text-[2.75rem] leading-[1.02] font-semibold sm:text-6xl lg:text-[4.5rem]">{b.title}</h1>
          {b.body && <p className="mt-5 max-w-md text-[17px] leading-relaxed text-white/75">{b.body}</p>}
          <div className="mt-8 flex flex-wrap gap-3">
            {b.ctaLabel && <Link href={b.ctaHref || "/iphones"} className="btn bg-white text-ink hover:bg-brand-tint">{b.ctaLabel}</Link>}
            {b.secondaryLabel && <Link href={b.secondaryHref || "/offers"} className="btn border border-white/35 text-white hover:border-white">{b.secondaryLabel}</Link>}
          </div>
        </div>
        {b.imageUrl ? (
          <div className="rise relative h-[380px] sm:h-[480px] lg:h-[640px]" style={{ animationDelay: "120ms" }}>
            <Image src={b.imageUrl} alt="" fill preload sizes="(min-width:1024px) 640px, 100vw" className="object-contain" />
          </div>
        ) : (
          <div aria-hidden className="relative mx-auto h-[330px] w-full max-w-[600px] sm:h-[450px] lg:h-[640px]">
            <div className="rise absolute top-[13%] left-[3%] w-[37%]" style={{ animationDelay: "260ms" }}><PhoneArt art="pro-plateau" hex="#3c4d70" className="w-full -rotate-6" /></div>
            <div className="rise absolute top-[13%] right-[3%] w-[37%]" style={{ animationDelay: "340ms" }}><PhoneArt art="pro-plateau" hex="#dcdde0" className="w-full rotate-6" /></div>
            <div className="rise absolute top-[5%] left-[27%] w-[46%]" style={{ animationDelay: "120ms" }}><PhoneArt art="pro-plateau" hex="#dd7a3f" className="w-full drop-shadow-[0_30px_50px_rgb(0_0_0/0.5)]" /></div>
          </div>
        )}
      </div>
    </section>
  );
}

export default async function Home() {
  const [s, banners, products, categories] = await Promise.all([getSettings(), getActiveBanners(), getPublicProducts(), getCategories()]);
  const hero = banners.find((b) => b.placement === "hero");
  const promos = banners.filter((b) => b.placement === "promo");
  const featured = products.filter((p) => p.isFeatured).slice(0, 8).map((product) => ({ product, matching: product.variants, variant: leadVariant(product.variants) }));
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd({
        "@context": "https://schema.org", "@type": "Store", name: s.storeName, url: siteUrl(), description: s.description, telephone: `+${s.phone}`,
        currenciesAccepted: "ZMW", areaServed: "ZM", ...(s.address ? { address: { "@type": "PostalAddress", streetAddress: s.address, addressCountry: "ZM" } } : {}),
        sameAs: [s.tiktokUrl, s.facebookUrl, s.instagramUrl].filter(Boolean),
      })} />
      {hero ? <Hero b={hero} /> : <h1 className="sr-only">{s.storeName}</h1>}

      <section className="wrap pt-20 sm:pt-28" aria-labelledby="featured">
        <div className="mb-8 flex items-end justify-between gap-4 sm:mb-12">
          <h2 id="featured" className="h-section">Featured iPhones</h2>
          <Link href="/iphones" className="link inline-flex shrink-0 items-center gap-1 py-2 text-sm">See all <ArrowRight className="size-4" /></Link>
        </div>
        {featured.length ? <ProductGrid items={featured} /> : (
          <div className="card px-6 py-16 text-center">
            <p className="text-lg font-medium">New stock is being added.</p>
            <p className="mt-1 text-muted">Browse everything we have, or message us and ask for the iPhone you want.</p>
            <Link href="/iphones" className="btn-primary mt-6">Shop iPhones</Link>
          </div>
        )}
      </section>

      <section className="wrap pt-24 sm:pt-32" aria-labelledby="categories">
        <h2 id="categories" className="h-section mb-8 sm:mb-12">Find your series</h2>
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
          {categories.map((c) => {
            const [art, hex] = CATEGORY_ART[c.slug] ?? ["pro-square", "#c2bcb2"];
            return (
              <Link key={c.id} href={c.kind === "accessory" ? "/accessories" : `/iphones/${c.slug}`} className="card group relative flex h-60 flex-col overflow-hidden p-5 sm:h-80 sm:p-7">
                <h3 className="text-lg leading-tight font-semibold sm:text-2xl">{c.name}</h3>
                <p className="mt-1.5 hidden max-w-[15rem] text-sm text-muted sm:block">{c.description}</p>
                <div aria-hidden className="absolute -right-2 -bottom-24 w-32 transition-transform duration-500 ease-(--ease-out-soft) group-hover:-translate-y-3 sm:right-6 sm:-bottom-36 sm:w-44">
                  {c.kind === "accessory" ? <AccessoryArt art="earbuds" hex="#fafafa" className="-mb-2 w-full -translate-y-24 sm:-translate-y-36" /> : <PhoneArt art={art} hex={hex} className="w-full drop-shadow-xl" />}
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {promos.map((b) => (
        <section key={b.id} className="wrap pt-24 sm:pt-32">
          <div className="relative grid overflow-hidden rounded-[2rem] bg-brand-tint sm:grid-cols-[1.2fr_1fr]">
            <div className="p-8 sm:p-14">
              {b.eyebrow && <p className="mb-3 text-sm text-brand">{b.eyebrow}</p>}
              <h2 className="h-section max-w-md text-brand-deep">{b.title}</h2>
              {b.body && <p className="mt-4 max-w-sm text-brand-deep/75">{b.body}</p>}
              {b.ctaLabel && <Link href={b.ctaHref || "/offers"} className="btn-primary mt-7">{b.ctaLabel}</Link>}
            </div>
            <div className="relative h-56 sm:h-auto">
              {b.imageUrl ? <Image src={b.imageUrl} alt="" fill sizes="(min-width:640px) 45vw, 100vw" className="object-cover" /> : (
                <div aria-hidden className="absolute inset-0">
                  <PhoneArt art="dual-diagonal" hex="#e8cfd0" className="absolute top-10 left-[16%] w-36 -rotate-12 sm:top-16 sm:w-44" />
                  <PhoneArt art="air" hex="#d5e3ee" className="absolute top-4 left-[46%] w-36 rotate-6 drop-shadow-xl sm:top-8 sm:w-44" />
                </div>
              )}
            </div>
          </div>
        </section>
      ))}

      {s.trust.length > 0 && (
        <section className="wrap pt-24 sm:pt-32" aria-labelledby="why">
          <h2 id="why" className="h-section mb-10 sm:mb-14">Why shop with {s.storeName}?</h2>
          <ul className="grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
            {s.trust.map((t, i) => {
              const Icon = TRUST_ICONS[i % TRUST_ICONS.length];
              return (
                <li key={t.title} className="border-t border-ink pt-5">
                  <Icon className="size-6 text-brand" strokeWidth={1.6} aria-hidden />
                  <h3 className="mt-4 text-lg font-semibold">{t.title}</h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{t.body}</p>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {s.tiktokUrl && (
        <section className="wrap pt-24 sm:pt-32">
          <div className="flex flex-col items-start justify-between gap-7 rounded-[2rem] bg-ink p-8 text-white sm:flex-row sm:items-center sm:p-14">
            <div>
              <h2 className="h-section">See it on TikTok first.</h2>
              <p className="mt-3 max-w-md text-white/70">Follow @{s.tiktokUrl.split("@")[1] ?? "phonesdirect"} for new arrivals and a closer look at the phones we sell.</p>
            </div>
            <a href={s.tiktokUrl} target="_blank" rel="noopener" className="btn shrink-0 bg-white text-ink hover:bg-brand-tint"><TikTokIcon className="size-5" />Follow on TikTok</a>
          </div>
        </section>
      )}
    </>
  );
}
