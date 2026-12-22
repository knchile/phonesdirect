import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { signOut } from "@/app/actions/account";
import { ProfileForm, SignInOrRegister } from "@/components/shop/account-forms";
import { PageHead } from "@/components/shop/listing";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { getCustomer } from "@/lib/auth";
import { ORDER_STATUS_LABEL } from "@/lib/constants";
import { dateOnly } from "@/lib/dates";
import { formatK } from "@/lib/money";
import { whatsappUrl } from "@/lib/phone";
import { getSettings } from "@/services/settings";

export const metadata: Metadata = { title: "Your Account", robots: { index: false } };

export default async function Page() {
  const [me, s] = await Promise.all([getCustomer(), getSettings()]);
  if (!me) return <div className="wrap"><PageHead title="Your account">Sign in to see your orders and check out faster. You can also order without an account.</PageHead><SignInOrRegister helpHref={whatsappUrl(s.whatsapp, `Hello ${s.storeName}, I need a link to reset my account password.`)} /></div>;
  const mine = await db.select().from(orders).where(eq(orders.customerId, me.id)).orderBy(desc(orders.createdAt)).limit(50);
  return (
    <div className="wrap">
      <PageHead title={`Hello, ${me.name.split(" ")[0]}.`} />
      <div className="grid gap-16 lg:grid-cols-[1.3fr_1fr]">
        <section><h2 className="mb-4 text-2xl font-semibold">Orders</h2>
          {mine.length ? <ul className="border-t border-line">{mine.map((o) => (
            <li key={o.id}><Link href={`/order/${o.accessToken}`} className="flex items-center justify-between gap-4 border-b border-line py-5 hover:text-brand"><span><span className="block font-medium">{o.number}</span><span className="text-sm text-muted">{dateOnly(o.createdAt)}, {ORDER_STATUS_LABEL[o.status]}</span></span><span className="tabular-nums">{formatK(o.total)}</span></Link></li>))}</ul>
            : <p className="text-muted">Orders you place while signed in appear here. <Link className="link" href="/iphones">Shop iPhones</Link></p>}
        </section>
        <section><h2 className="mb-5 text-2xl font-semibold">Your details</h2><ProfileForm c={me} /><form action={signOut} className="mt-8 border-t border-line pt-4"><button className="link min-h-11">Sign out</button></form></section>
      </div>
    </div>
  );
}
