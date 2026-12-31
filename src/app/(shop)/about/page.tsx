import type { Metadata } from "next";
import { PageHead } from "@/components/shop/listing";
import { RichText } from "@/components/ui/rich-text";
import { getSettings } from "@/services/settings";

export const metadata: Metadata = { title: { absolute: "About Phones Direct | Phones Direct" }, description: "Phones Direct is a Zambian retailer of iPhones and accessories. Learn how we sell, describe condition and take payment.", alternates: { canonical: "/about" } };
export default async function Page() {
  return <div className="wrap max-w-[840px]"><PageHead title="About Phones Direct" /><RichText text={(await getSettings()).aboutText} /></div>;
}
