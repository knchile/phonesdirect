import type { Metadata } from "next";
import { changeAdminPassword, saveDelivery, saveStoreSettings } from "@/app/actions/admin";
import { Panel, Title } from "@/components/admin/bits";
import { ActionForm, ImageField, Text, Toggle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { PROVINCES } from "@/lib/constants";
import { siteUrl } from "@/lib/env";
import { displayPhone } from "@/lib/phone";
import { getGateway } from "@/services/payments";
import { getSettings, getZones } from "@/services/settings";

export const metadata: Metadata = { title: "Settings" };
export default async function Page() {
  await requireAdmin();
  const [s, zones] = await Promise.all([getSettings(), getZones()]);
  const gw = getGateway();
  const checks: [string, boolean][] = [["Lipila API key added", !!gw], ["Lipila is live (not sandbox)", gw?.environment === "production"], ["Lipila webhook secret added", !!process.env.LIPILA_WEBHOOK_SECRET], ["Scheduled payment checks secured", (process.env.CRON_SECRET?.length ?? 0) >= 16], ["Photo storage ready", !!process.env.CLOUDINARY_API_SECRET || !process.env.VERCEL], ["Site address uses https", siteUrl().startsWith("https://")]];
  return (
    <>
      <Title>Settings</Title>
      <div className="space-y-5">
        <Panel title="Ready to open?"><ul className="grid gap-2 text-sm sm:grid-cols-2">{checks.map(([l, ok]) => <li key={l} className="flex items-center gap-2.5"><span aria-hidden className={`size-2.5 rounded-full ${ok ? "bg-good" : "bg-[#e0a100]"}`} />{l}<span className="text-muted">{ok ? "Yes" : "Not yet"}</span></li>)}</ul></Panel>
        <Panel title="Store information"><ActionForm action={saveStoreSettings}><div className="grid gap-4 sm:grid-cols-2">
          <Text label="Store name" name="storeName" defaultValue={s.storeName} /><Text label="Tagline" name="tagline" defaultValue={s.tagline} />
          <Text label="Phone" name="phone" defaultValue={displayPhone(s.phone)} /><Text label="WhatsApp number" name="whatsapp" defaultValue={displayPhone(s.whatsapp)} />
          <Text label="Email (optional)" name="email" type="email" defaultValue={s.email} /><Text label="Opening hours (optional)" name="openingHours" defaultValue={s.openingHours} />
          <div className="sm:col-span-2"><Text label="Shop address (optional)" name="address" rows={2} defaultValue={s.address} /></div>
          <Text label="TikTok link" name="tiktokUrl" defaultValue={s.tiktokUrl} /><Text label="Facebook link" name="facebookUrl" defaultValue={s.facebookUrl} /><Text label="Instagram link" name="instagramUrl" defaultValue={s.instagramUrl} />
        </div><ImageField name="logoUrl" label="Logo" value={s.logoUrl} hint="A wide logo with a transparent background. Without one, the built-in logo is shown." /></ActionForm></Panel>
        <Panel title="Delivery and collection">
          <ActionForm action={saveDelivery} submit="Save fees"><p className="text-sm text-muted">Leave a fee empty if you do not deliver to that province. Enter 0 for free delivery.</p>
            <div className="grid gap-x-6 gap-y-3 lg:grid-cols-2">{PROVINCES.map((p, i) => { const z = zones.find((x) => x.province === p); return <div key={p} className="grid grid-cols-[7.5rem_1fr_1.4fr] items-center gap-2 text-sm"><span>{p}</span><input name={`fee_${i}`} inputMode="decimal" aria-label={`Fee for ${p} in Kwacha`} placeholder="K" className="field min-h-10 px-3 text-sm" defaultValue={z?.fee == null ? "" : z.fee / 100} /><input name={`estimate_${i}`} aria-label={`Note for ${p}`} placeholder="Note, e.g. how it is sent" className="field min-h-10 px-3 text-sm" defaultValue={z?.estimate} /></div>; })}</div></ActionForm>
          <div className="mt-7 border-t border-line pt-6"><ActionForm action={saveStoreSettings}><input type="hidden" name="has_deliveryEnabled" value="1" /><input type="hidden" name="has_collectionEnabled" value="1" /><div className="grid gap-4 sm:grid-cols-2"><Toggle name="deliveryEnabled" label="Offer delivery" defaultChecked={s.deliveryEnabled} /><Toggle name="collectionEnabled" label="Offer collection" defaultChecked={s.collectionEnabled} />
            <Text label="Delivery information" name="deliveryInfo" rows={3} defaultValue={s.deliveryInfo} /><Text label="Collection information" name="collectionInfo" rows={3} defaultValue={s.collectionInfo} />
            <div className="sm:col-span-2"><Text label="Warranty information (optional)" name="warrantyInfo" rows={3} defaultValue={s.warrantyInfo} hint="Shown on product pages only when you fill it in." /></div></div></ActionForm></div>
        </Panel>
        <Panel title="Payments"><ActionForm action={saveStoreSettings}><Text label="Largest order that can be paid online (K)" name="maxPaymentAmount" inputMode="decimal" defaultValue={s.maxPaymentAmount == null ? "" : s.maxPaymentAmount / 100} hint="Mobile money wallets have limits per transaction and per day. Ask Lipila, Airtel and MTN for the limits that apply, then enter them here. Larger orders are sent to WhatsApp." /></ActionForm></Panel>
        <Panel title="Pages"><ActionForm action={saveStoreSettings}><p className="text-sm text-muted">Start a line with “## ” for a heading and “- ” for a list. The privacy policy and terms are starting drafts: have them checked by a lawyer before you open.</p><Text label="About Phones Direct" name="aboutText" rows={10} defaultValue={s.aboutText} /><Text label="Privacy policy" name="privacyText" rows={10} defaultValue={s.privacyText} /><Text label="Terms and conditions" name="termsText" rows={10} defaultValue={s.termsText} /></ActionForm></Panel>
        <Panel title="Google"><ActionForm action={saveStoreSettings}><Text label="Homepage title" name="seoTitle" maxLength={70} defaultValue={s.seoTitle} /><Text label="Homepage description" name="seoDescription" rows={2} maxLength={170} defaultValue={s.seoDescription} /></ActionForm></Panel>
        <Panel title="Your password"><ActionForm action={changeAdminPassword} submit="Change password"><div className="grid gap-4 sm:grid-cols-2"><Text label="Current password" name="current" type="password" autoComplete="current-password" /><Text label="New password" name="next" type="password" autoComplete="new-password" hint="At least 12 characters" /></div></ActionForm></Panel>
      </div>
    </>
  );
}
