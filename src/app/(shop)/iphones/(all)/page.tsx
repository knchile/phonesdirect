import type { Metadata } from "next";
import Link from "next/link";
import { Listing, PageHead } from "@/components/shop/listing";
import { getCategories, getPublicProducts } from "@/services/catalogue";

export const metadata: Metadata = {
  title: "iPhone Prices in Zambia: Shop All iPhones",
  description: "Compare iPhone prices in Zambia. Filter by model, storage, colour and condition, and pay in Kwacha with Airtel Money or MTN MoMo.",
  alternates: { canonical: "/iphones" },
};

export default async function Page({ searchParams }: PageProps<"/iphones">) {
  const [products, categories] = await Promise.all([getPublicProducts("iphone"), getCategories()]);
  return (
    <div className="wrap">
      <PageHead title="Shop iPhones">Prices are in Kwacha. Ask us on WhatsApp about the colours and battery health available.</PageHead>
      <nav aria-label="Series" className="-mx-5 mb-8 flex gap-2 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:px-0">
        {categories.filter((c) => c.kind === "iphone").map((c) => <Link key={c.id} href={`/iphones/${c.slug}`} className="btn-secondary btn-sm shrink-0">{c.name}</Link>)}
      </nav>
      <Listing products={products} searchParams={await searchParams} />
    </div>
  );
}
