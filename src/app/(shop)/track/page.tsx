import type { Metadata } from "next";
import { PageHead } from "@/components/shop/listing";
import { TrackForm } from "@/components/shop/track-form";

export const metadata: Metadata = { title: "Track Your Order", description: "Check the progress of your Phones Direct order with your order number and phone number.", alternates: { canonical: "/track" } };
export default function Page() {
  return <div className="wrap max-w-[920px]"><PageHead title="Track your order">Enter your order number and the phone number you used at checkout.</PageHead><TrackForm /></div>;
}
