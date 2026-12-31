import type { Metadata } from "next";
import { Listing, PageHead } from "@/components/shop/listing";
import { getPublicProducts } from "@/services/catalogue";

export const metadata: Metadata = {
  title: "iPhone Deals and Special Offers in Zambia", description: "iPhones and accessories currently on offer at Phones Direct, with the previous and current price in Kwacha.", alternates: { canonical: "/offers" },
};
export default async function Page({ searchParams }: PageProps<"/offers">) {
  const products = (await getPublicProducts()).map((p) => ({ ...p, variants: p.variants.filter((v) => v.promoPrice != null) })).filter((p) => p.variants.length);
  return <div className="wrap"><PageHead title="Special Offers">Devices with a reduced price today.</PageHead><Listing products={products} searchParams={await searchParams} /></div>;
}
