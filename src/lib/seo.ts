import type { Product } from "@/services/catalogue";
import { toDecimal } from "./money";
import { siteUrl } from "./env";

/** Prevents "</script>" inside product text from closing the tag. */
export const jsonLd = (data: unknown) => ({ __html: JSON.stringify(data).replace(/</g, "\\u003c") });

const CONDITION = { new: "NewCondition", refurbished: "RefurbishedCondition", used: "UsedCondition" } as const;

export function productJsonLd(p: Product) {
  const url = `${siteUrl()}/products/${p.slug}`;
  return {
    "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.description || p.name, url,
    category: p.category.name,
    ...(p.kind === "iphone" ? { brand: { "@type": "Brand", name: "Apple" } } : {}),
    ...(p.images.length ? { image: p.images.map((i) => new URL(i.url, siteUrl()).href) } : {}),
    offers: p.variants.map((v) => ({
      "@type": "Offer", url: `${url}?v=${v.id}`, sku: v.id, priceCurrency: "ZMW", price: toDecimal(v.promoPrice ?? v.price),
      availability: `https://schema.org/${v.stock > 0 ? "InStock" : "OutOfStock"}`,
      itemCondition: `https://schema.org/${CONDITION[v.condition]}`,
      name: [p.name, v.storage, v.colour].filter(Boolean).join(" "),
    })),
  };
}
