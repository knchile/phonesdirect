import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { displayPhone, whatsappUrl } from "@/lib/phone";
import type { StoreSettings } from "@/lib/settings-schema";

export function Footer({ s }: { s: StoreSettings }) {
  const cols: [string, [string, string][]][] = [
    ["Shop", [["All iPhones", "/iphones"], ["Accessories", "/accessories"], ["Special Offers", "/offers"], ["Shopping Bag", "/cart"]]],
    ["Help", [["Track an Order", "/track"], ["Your Account", "/account"], ["Contact Us", "/contact"]]],
    ["Company", [["About Phones Direct", "/about"], ["Privacy Policy", "/privacy"], ["Terms and Conditions", "/terms"]]],
  ];
  const social = [["TikTok", s.tiktokUrl], ["Facebook", s.facebookUrl], ["Instagram", s.instagramUrl]].filter(([, u]) => u);
  return (
    <footer className="mt-24 border-t border-line bg-mist">
      <div className="wrap grid gap-10 py-14 sm:grid-cols-3 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div className="sm:col-span-3 lg:col-span-1">
          <Logo name={s.storeName} logoUrl={s.logoUrl} />
          <p className="mt-4 max-w-xs text-sm text-muted">{s.tagline}</p>
          <p className="mt-4 flex flex-col items-start gap-1 text-sm">
            <a className="link py-1" href={`tel:+${s.phone}`}>{displayPhone(s.phone)}</a>
            <a className="link py-1" href={whatsappUrl(s.whatsapp)} target="_blank" rel="noopener">Chat on WhatsApp</a>
          </p>
        </div>
        {cols.map(([title, links]) => (
          <nav key={title} aria-label={title}>
            <h2 className="text-sm font-semibold tracking-normal">{title}</h2>
            <ul className="mt-3 text-sm text-muted">{links.map(([l, h]) => <li key={h}><Link href={h} className="inline-block py-1.5 hover:text-ink">{l}</Link></li>)}
              {title === "Company" && social.map(([l, h]) => <li key={h}><a href={h} target="_blank" rel="noopener" className="inline-block py-1.5 hover:text-ink">{l}</a></li>)}
            </ul>
          </nav>
        ))}
      </div>
      <div className="wrap border-t border-line py-6 pr-24 text-xs leading-relaxed text-muted">
        <p>© {new Date().getFullYear()} {s.storeName}. Prices in Zambian Kwacha (ZMW).</p>
        <p className="mt-1">{s.storeName} is an independent retailer and is not affiliated with or endorsed by Apple Inc. iPhone and Apple are trademarks of Apple Inc.</p>
        <p className="mt-3">This site is designed and maintained by <a href="https://www.ntangitech.com" target="_blank" rel="noopener" className="link inline-block py-1">Ntangi Technologies</a>.</p>
      </div>
    </footer>
  );
}
