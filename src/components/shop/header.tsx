"use client";
import { Menu, Search, ShoppingBag, User, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Logo } from "@/components/ui/logo";

const NAV = [["Home", "/"], ["Shop iPhones", "/iphones"], ["Accessories", "/accessories"], ["Special Offers", "/offers"], ["Contact", "/contact"]] as const;
const icon = "relative grid size-11 place-items-center rounded-full transition hover:bg-mist";

export function Header({ name, logoUrl, count }: { name: string; logoUrl: string; count: number }) {
  const path = usePathname();
  const menu = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLDialogElement>(null);
  useEffect(() => { menu.current?.close(); search.current?.close(); }, [path]);
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <header className="sticky top-0 z-40 border-b border-black/5 bg-white/88 backdrop-blur-xl">
      <div className="wrap flex h-16 items-center justify-between gap-4">
        <Link href="/" aria-label={`${name} home`}><Logo name={name} logoUrl={logoUrl} /></Link>
        <nav aria-label="Main" className="hidden items-center gap-7 text-sm lg:flex">
          {NAV.map(([label, href]) => (
            <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}
              className={`py-2 transition hover:text-ink ${active(href) ? "font-medium text-ink" : "text-muted"}`}>{label}</Link>
          ))}
        </nav>
        <div className="-mr-2 flex items-center">
          <button type="button" className={icon} aria-label="Search" onClick={() => search.current?.showModal()}><Search className="size-5" strokeWidth={1.75} /></button>
          <Link href="/account" className={`${icon} hidden sm:grid`} aria-label="Your account"><User className="size-5" strokeWidth={1.75} /></Link>
          <Link href="/cart" className={icon} aria-label={`Shopping bag, ${count} ${count === 1 ? "item" : "items"}`}>
            <ShoppingBag className="size-5" strokeWidth={1.75} />
            {count > 0 && <span className="absolute top-1 right-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand px-1 text-[11px] font-semibold text-white tabular-nums">{count}</span>}
          </Link>
          <button type="button" className={`${icon} lg:hidden`} aria-label="Menu" onClick={() => menu.current?.showModal()}><Menu className="size-5" strokeWidth={1.75} /></button>
        </div>
      </div>

      <dialog ref={menu} aria-label="Menu" className="fixed inset-0 m-0 h-dvh w-full bg-white p-0">
        <div className="wrap flex h-16 items-center justify-between">
          <Logo name={name} logoUrl={logoUrl} />
          <button type="button" className={`${icon} -mr-2`} aria-label="Close menu" onClick={() => menu.current?.close()}><X className="size-5" /></button>
        </div>
        <nav aria-label="Mobile" className="wrap pt-6">
          {[...NAV, ["Track an Order", "/track"], ["Your Account", "/account"], ["About", "/about"]].map(([label, href], i) => (
            <Link key={href} href={href} onClick={() => menu.current?.close()} style={{ animationDelay: `${i * 25}ms` }}
              className={`rise block border-b border-line py-4 font-semibold tracking-tight ${i < NAV.length ? "text-2xl" : "text-base text-muted"}`}>{label}</Link>
          ))}
        </nav>
      </dialog>

      <dialog ref={search} aria-label="Search" className="fixed inset-x-0 top-0 m-0 w-full bg-white p-0 shadow-xl" onClick={(e) => { if (e.target === search.current) search.current?.close(); }}>
        <form action="/search" className="wrap flex items-center gap-3 py-6" onSubmit={() => search.current?.close()}>
          <Search className="size-6 shrink-0 text-soft" strokeWidth={1.75} />
          <input name="q" type="search" autoFocus required placeholder="Search iPhones and accessories" aria-label="Search" enterKeyHint="search"
            className="min-h-12 w-full bg-transparent text-xl outline-none placeholder:text-soft sm:text-2xl" />
          <button type="button" className={icon} aria-label="Close search" onClick={() => search.current?.close()}><X className="size-5" /></button>
        </form>
      </dialog>
    </header>
  );
}
