import { TriangleAlert } from "lucide-react";
import Link from "next/link";
import { PayBadge, Panel, Table, Title } from "@/components/admin/bits";
import { SalesChart } from "@/components/admin/sales-chart";
import { requireAdmin } from "@/lib/auth";
import { PAYMENT_METHOD_LABEL } from "@/lib/constants";
import { dateTime } from "@/lib/dates";
import { formatK } from "@/lib/money";
import { variantLabel } from "@/lib/variant";
import { dashboard } from "@/services/admin";

export default async function Page() {
  await requireAdmin();
  const d = await dashboard();
  const tiles: [string, string | number, string][] = [["Total sales", formatK(d.sales), "/admin/payments?status=successful"], ["Total orders", d.orders, "/admin/orders"], ["Orders to fulfil", d.pending, "/admin/orders?status=paid"], ["Completed orders", d.completed, "/admin/orders?status=completed"], ["Products available", d.available, "/admin/products"], ["Low-stock options", d.low.length === 40 ? "40+" : d.low.length, "#low"]];
  return (
    <>
      <Title>Overview</Title>
      {d.review > 0 && <Link href="/admin/orders?review=1" className="mb-6 flex items-center gap-3 rounded-2xl bg-[#fdeceb] px-5 py-4 text-[15px] font-medium text-bad"><TriangleAlert className="size-5 shrink-0" />{d.review} {d.review === 1 ? "order needs" : "orders need"} your attention because of a payment problem.</Link>}
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">{tiles.map(([k, v, href]) => <Link key={k} href={href} className="rounded-2xl border border-line bg-white p-4 transition hover:border-soft"><dt className="text-[13px] text-muted">{k}</dt><dd className="mt-1.5 text-2xl font-semibold tabular-nums">{v}</dd></Link>)}</dl>
      <div className="mt-5 grid gap-5">
        <Panel title="Sales in the last 30 days"><SalesChart data={d.series} /></Panel>
        <Panel title="Recent transactions" action={<Link href="/admin/payments" className="link text-sm">See all</Link>}>
          <Table head={["Order", "Method", "Amount", "Status", "Date"]} empty={!d.recent.length && "No payments yet."}>{d.recent.map(({ payment: p, number, orderId }) => <tr key={p.id}><td><Link href={`/admin/orders/${orderId}`} className="link">{number}</Link></td><td>{PAYMENT_METHOD_LABEL[p.method]}</td><td className="tabular-nums">{formatK(p.amount)}</td><td><PayBadge s={p.status} /></td><td className="text-muted">{dateTime(p.createdAt)}</td></tr>)}</Table>
        </Panel>
        <div id="low"><Panel title="Low stock"><Table head={["Product", "Option", "Left"]} empty={!d.low.length && "Every active option has stock."}>{d.low.map((l) => <tr key={l.variant.id}><td><Link href={`/admin/products/${l.id}`} className="link">{l.name}</Link></td><td className="text-muted">{variantLabel(l.variant)}</td><td className={`font-medium tabular-nums ${l.variant.stock ? "text-warn" : "text-bad"}`}>{l.variant.stock || "Sold out"}</td></tr>)}</Table></Panel></div>
      </div>
    </>
  );
}
