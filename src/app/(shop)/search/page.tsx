import type { Metadata } from "next";
import { Listing, PageHead } from "@/components/shop/listing";
import { getPublicProducts } from "@/services/catalogue";

export const metadata: Metadata = { title: "Search", robots: { index: false } };
export default async function Page({ searchParams }: PageProps<"/search">) {
  const sp = await searchParams;
  const q = String([sp.q].flat()[0] ?? "").slice(0, 80);
  return <div className="wrap"><PageHead title={q ? `Results for “${q}”` : "Search"} /><Listing products={await getPublicProducts()} searchParams={sp} /></div>;
}
