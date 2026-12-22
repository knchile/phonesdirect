import type { Metadata } from "next";
import Link from "next/link";
import { deleteBanner, saveBanner, saveStoreSettings } from "@/app/actions/admin";
import { Panel, Title } from "@/components/admin/bits";
import { ActionForm, ImageField, QuickForm, Text, Toggle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { getAllBanners, type Banner } from "@/services/banners";
import { getSettings } from "@/services/settings";

export const metadata: Metadata = { title: "Homepage" };

function BannerForm({ b, placement }: { b?: Banner; placement: "hero" | "promo" }) {
  return (
    <ActionForm action={saveBanner} submit={b ? "Save" : "Add"}>
      <input type="hidden" name="id" value={b?.id ?? ""} /><input type="hidden" name="placement" value={placement} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Text label="Headline" name="title" defaultValue={b?.title} required /><Text label="Small text above (optional)" name="eyebrow" defaultValue={b?.eyebrow} />
        <div className="sm:col-span-2"><Text label="Text" name="body" rows={2} defaultValue={b?.body} /></div>
        <Text label="Button" name="ctaLabel" defaultValue={b?.ctaLabel} /><Text label="Button link" name="ctaHref" defaultValue={b?.ctaHref} placeholder="/iphones" />
        {placement === "hero" && <><Text label="Second button" name="secondaryLabel" defaultValue={b?.secondaryLabel} /><Text label="Second button link" name="secondaryHref" defaultValue={b?.secondaryHref} placeholder="/offers" /></>}
      </div>
      <ImageField name="imageUrl" label="Picture" value={b?.imageUrl ?? null} hint={placement === "hero" ? "A phone on a transparent background works best. Without a picture, the built-in artwork is shown." : "Without a picture, the built-in artwork is shown."} />
      <Toggle name="isActive" label="Show on the homepage" defaultChecked={b?.isActive ?? true} />
    </ActionForm>
  );
}

export default async function Page() {
  await requireAdmin();
  const [all, s] = await Promise.all([getAllBanners(), getSettings()]);
  const heroes = all.filter((b) => b.placement === "hero"), promos = all.filter((b) => b.placement === "promo");
  return (
    <>
      <Title action={<Link href="/" target="_blank" className="btn-secondary btn-sm">View homepage</Link>}>Homepage</Title>
      <div className="space-y-5">
        <Panel title="Main banner">{heroes.length ? heroes.slice(0, 1).map((b) => <BannerForm key={b.id} b={b} placement="hero" />) : <BannerForm placement="hero" />}</Panel>
        {promos.map((b, i) => <Panel key={b.id} title={`Promotion ${i + 1}`} action={<QuickForm action={deleteBanner} values={{ id: b.id }} className="min-h-10 text-sm text-bad" confirm="Delete this promotion?">Delete</QuickForm>}><BannerForm b={b} placement="promo" /></Panel>)}
        <Panel><details><summary className="font-semibold">Add a promotion</summary><div className="pt-5"><BannerForm placement="promo" /></div></details></Panel>
        <Panel title="Featured products"><p className="text-sm text-muted">Choose featured products with the star in the <Link href="/admin/products" className="link">product list</Link>. The first eight are shown.</p></Panel>
        <Panel title="Why shop with us"><p className="mb-4 text-sm text-muted">Only promise what you can keep. Leave both boxes empty to hide a point.</p><ActionForm action={saveStoreSettings}><div className="grid gap-5 sm:grid-cols-2">{[0, 1, 2, 3].map((i) => <div key={i} className="space-y-3"><Text label={`Point ${i + 1}`} name={`trust_title_${i}`} defaultValue={s.trust[i]?.title} maxLength={60} /><Text label="Text" name={`trust_body_${i}`} rows={2} defaultValue={s.trust[i]?.body} maxLength={240} /></div>)}</div></ActionForm></Panel>
      </div>
    </>
  );
}
