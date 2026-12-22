import type { Metadata } from "next";
import { Listing, PageHead } from "@/components/shop/listing";
import { getPublicProducts } from "@/services/catalogue";

export const metadata: Metadata = {
  title: "iPhone Accessories in Zambia", description: "Chargers, cables, cases and audio for your iPhone, priced in Kwacha.", alternates: { canonical: "/accessories" },
};
export default async function Page({ searchParams }: PageProps<"/accessories">) {
  return <div className="wrap"><PageHead title="Accessories">Chargers, cables, cases and audio for your iPhone.</PageHead><Listing products={await getPublicProducts("accessory")} searchParams={await searchParams} showModels={false} /></div>;
}
