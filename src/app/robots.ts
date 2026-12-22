import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";

export const dynamic = "force-dynamic";
export default function robots(): MetadataRoute.Robots {
  // Preview deployments and http test servers must not appear in Google.
  if (!siteUrl().startsWith("https://") || (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production")) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/cart", "/checkout", "/account", "/order/", "/search"] }, sitemap: `${siteUrl()}/sitemap.xml` };
}
