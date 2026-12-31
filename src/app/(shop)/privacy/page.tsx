import type { Metadata } from "next";
import { PageHead } from "@/components/shop/listing";
import { RichText } from "@/components/ui/rich-text";
import { getSettings } from "@/services/settings";

export const metadata: Metadata = { title: { absolute: "Privacy Policy | Phones Direct" }, description: "How Phones Direct collects, uses and protects your information.", alternates: { canonical: "/privacy" } };
export default async function Page() {
  return <div className="wrap max-w-[840px]"><PageHead title="Privacy Policy" /><RichText text={(await getSettings()).privacyText} /></div>;
}
