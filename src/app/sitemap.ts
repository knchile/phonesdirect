import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";
import { getCategories, getPublicProducts } from "@/services/catalogue";

export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories] = await Promise.all([getPublicProducts(), getCategories()]);
  const u = (p: string) => `${siteUrl()}${p}`;
  return [
    ...["/", "/iphones", "/accessories", "/offers", "/about", "/contact", "/track", "/privacy", "/terms"].map((p) => ({ url: u(p) })),
    ...categories.filter((c) => c.kind === "iphone" && products.some((p) => p.categoryId === c.id && !p.isSample)).map((c) => ({ url: u(`/iphones/${c.slug}`) })),
    ...products.filter((p) => !p.isSample).map((p) => ({ url: u(`/products/${p.slug}`), lastModified: p.updatedAt, images: p.images.map((i) => new URL(i.url, siteUrl()).href) })),
  ];
}
