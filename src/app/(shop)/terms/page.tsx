import type { Metadata } from "next";
import { PageHead } from "@/components/shop/listing";
import { RichText } from "@/components/ui/rich-text";
import { getSettings } from "@/services/settings";

export const metadata: Metadata = { title: { absolute: "Terms and Conditions | Phones Direct" }, description: "The terms that apply when you buy from Phones Direct.", alternates: { canonical: "/terms" } };
export default async function Page() {
  return <div className="wrap max-w-[840px]"><PageHead title="Terms and Conditions" /><RichText text={(await getSettings()).termsText} /></div>;
}
