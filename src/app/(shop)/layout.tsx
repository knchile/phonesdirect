import type { Metadata } from "next";
import { Footer } from "@/components/shop/footer";
import { Header } from "@/components/shop/header";
import { Toaster } from "@/components/shop/toaster";
import { WhatsAppIcon } from "@/components/ui/icons";
import { whatsappUrl } from "@/lib/phone";
import { getCart } from "@/services/cart";
import { getPublicProducts } from "@/services/catalogue";
import { getGateway } from "@/services/payments";
import { getSettings } from "@/services/settings";

// Stock and prices must always be current, so shop pages are rendered per request.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: { default: s.seoTitle, template: `%s | ${s.storeName}` },
    description: s.seoDescription,
    openGraph: { siteName: s.storeName, locale: "en_ZM", type: "website" },
    twitter: { card: "summary_large_image" },
  };
}

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [s, cart, products] = await Promise.all([getSettings(), getCart(), getPublicProducts()]);
  const notice = products.some((p) => p.isSample) ? "Preview store: products marked Sample have placeholder prices and stock."
    : getGateway()?.environment === "sandbox" ? "Test mode: payments on this site are not real yet." : null;
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-white">Skip to content</a>
      {notice && <p className="bg-[#ffe9b8] px-4 py-2 text-center text-[13px] text-[#5c3c00]">{notice}</p>}
      <Header name={s.storeName} logoUrl={s.logoUrl} count={cart.count} />
      <main id="main" className="min-h-[60vh]">{children}</main>
      <Footer s={s} />
      <a href={whatsappUrl(s.whatsapp, `Hello ${s.storeName}, I have a question.`)} target="_blank" rel="noopener" aria-label="Chat with us on WhatsApp"
        className="fixed right-4 bottom-4 z-40 grid size-14 place-items-center rounded-full bg-[#1fa855] text-white shadow-lg transition hover:scale-105 sm:right-6 sm:bottom-6">
        <WhatsAppIcon className="size-7" />
      </a>
      <Toaster />
    </>
  );
}
