import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Listing, PageHead } from "@/components/shop/listing";
import { getCategories, getPublicProducts } from "@/services/catalogue";

type Props = PageProps<"/iphones/[series]">;
const find = async (slug: string) => (await getCategories()).find((c) => c.slug === slug && c.kind === "iphone");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await find((await params).series);
  if (!c) return {};
  return {
    title: `${c.name} Prices in Zambia`,
    description: `Buy ${c.name} online in Zambia. See Kwacha prices, storage, colours and condition. ${c.description}`.slice(0, 165),
    alternates: { canonical: `/iphones/${c.slug}` },
  };
}

export default async function Page({ params, searchParams }: Props) {
  const c = await find((await params).series);
  if (!c) notFound();
  const products = (await getPublicProducts("iphone")).filter((p) => p.categoryId === c.id);
  return <div className="wrap"><PageHead title={c.name}>{c.description}</PageHead><Listing products={products} searchParams={await searchParams} /></div>;
}
