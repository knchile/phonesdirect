import type { Metadata } from "next";
import { PageHead } from "@/components/shop/listing";
import { RichText } from "@/components/ui/rich-text";
import { getSettings } from "@/services/settings";

export const metadata: Metadata = { title: { absolute: "About Phone Direct | Phone Direct" }, description: "Phone Direct is a Zambian retailer of iPhones and accessories. Learn how we sell, describe condition and take payment.", alternates: { canonical: "/about" } };
export default async function Page() {
  return <div className="wrap max-w-[840px]"><PageHead title="About Phone Direct" /><RichText text={(await getSettings()).aboutText} /></div>;
}
