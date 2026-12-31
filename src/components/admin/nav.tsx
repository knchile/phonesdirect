"use client";
import { CreditCard, ExternalLink, House, LayoutDashboard, LogOut, Package, Settings, ShoppingCart, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { adminLogout } from "@/app/actions/admin";

const LINKS = [["/admin", "Overview", LayoutDashboard], ["/admin/orders", "Orders", ShoppingCart], ["/admin/products", "Products", Package], ["/admin/payments", "Payments", CreditCard], ["/admin/customers", "Customers", Users], ["/admin/homepage", "Homepage", House], ["/admin/settings", "Settings", Settings]] as const;

export function AdminNav({ name }: { name: string }) {
  const path = usePathname();
  return (
    <aside className="border-b border-line bg-white lg:fixed lg:inset-y-0 lg:w-60 lg:border-r lg:border-b-0">
      <div className="flex items-center justify-between px-5 py-4 lg:block lg:py-6"><p className="font-semibold">Phones Direct <span className="font-normal text-muted">Admin</span></p><p className="text-[13px] text-muted lg:mt-1">{name}</p></div>
      <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:block lg:space-y-1">
        {LINKS.map(([href, label, Icon]) => {
          const on = href === "/admin" ? path === href : path.startsWith(href);
          return <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-3 text-sm font-medium transition ${on ? "bg-brand text-white" : "text-ink/75 hover:bg-mist"}`}><Icon className="size-[18px]" strokeWidth={1.75} />{label}</Link>;
        })}
        <Link href="/" target="_blank" className="flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-3 text-sm text-muted hover:bg-mist lg:mt-6"><ExternalLink className="size-[18px]" strokeWidth={1.75} />View shop</Link>
        <form action={adminLogout}><button className="flex min-h-11 w-full shrink-0 items-center gap-3 rounded-xl px-3 text-sm whitespace-nowrap text-muted hover:bg-mist"><LogOut className="size-[18px]" strokeWidth={1.75} />Sign out</button></form>
      </nav>
    </aside>
  );
}
