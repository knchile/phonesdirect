import type { Metadata } from "next";
import { PageHead } from "@/components/shop/listing";
import { TikTokIcon, WhatsAppIcon } from "@/components/ui/icons";
import { displayPhone, whatsappUrl } from "@/lib/phone";
import { getSettings } from "@/services/settings";

export const metadata: Metadata = { title: "Contact Us", description: "Call or WhatsApp Phones Direct on 0964 790 638 about iPhones, orders and delivery in Zambia.", alternates: { canonical: "/contact" } };
export default async function Page() {
  const s = await getSettings();
  const rows = [
    ["Phone", <a key="p" className="link" href={`tel:+${s.phone}`}>{displayPhone(s.phone)}</a>],
    s.email && ["Email", <a key="e" className="link" href={`mailto:${s.email}`}>{s.email}</a>],
    s.address && ["Address", s.address], s.openingHours && ["Opening hours", s.openingHours],
  ].filter(Boolean) as [string, React.ReactNode][];
  return (
    <div className="wrap max-w-[920px]">
      <PageHead title="Talk to us">WhatsApp is the quickest way to reach us. Ask about a device, an order or delivery to your area.</PageHead>
      <div className="flex flex-wrap gap-3">
        <a href={whatsappUrl(s.whatsapp, `Hello ${s.storeName}, `)} target="_blank" rel="noopener" className="btn-primary"><WhatsAppIcon className="size-5" />Chat on WhatsApp</a>
        {s.tiktokUrl && <a href={s.tiktokUrl} target="_blank" rel="noopener" className="btn-secondary"><TikTokIcon className="size-5" />Follow on TikTok</a>}
      </div>
      <dl className="mt-14 border-t border-line">{rows.map(([k, v]) => <div key={k} className="grid gap-1 border-b border-line py-5 sm:grid-cols-[12rem_1fr]"><dt className="text-muted">{k}</dt><dd className="text-[17px] whitespace-pre-line">{v}</dd></div>)}</dl>
    </div>
  );
}
