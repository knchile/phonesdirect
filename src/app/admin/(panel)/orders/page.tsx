import { TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { one, OrderBadge, pageOf, Pager, Panel, Table, TestBadge, Title } from "@/components/admin/bits";
import { requireAdmin } from "@/lib/auth";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/constants";
import { dateTime } from "@/lib/dates";
import { formatK } from "@/lib/money";
import { displayPhone } from "@/lib/phone";
import { listOrders, PAGE } from "@/services/admin";

export const metadata: Metadata = { title: "Orders" };
export default async function Page({ searchParams }: PageProps<"/admin/orders">) {
  await requireAdmin();
  const sp = await searchParams, page = pageOf(sp), st = one(sp, "status");
  const f = { q: one(sp, "q"), from: one(sp, "from"), to: one(sp, "to"), review: one(sp, "review") };
  const { rows, total } = await listOrders({ ...f, review: f.review === "1", status: st && st in ORDER_STATUS_LABEL ? (st as OrderStatus) : undefined, page });
  return (
    <>
      <Title>Orders</Title>
      <Panel>
        <form className="mb-5 flex flex-wrap items-end gap-3 text-[13px]">
          <label className="min-w-52 flex-1">Search<input name="q" defaultValue={f.q} placeholder="Order number, name or phone" className="field min-h-10 text-sm" /></label>
          <label>Status<select name="status" defaultValue={st ?? ""} className="field min-h-10 text-sm"><option value="">All</option>{Object.entries(ORDER_STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          <label>From<input type="date" name="from" defaultValue={f.from} className="field min-h-10 text-sm" /></label><label>To<input type="date" name="to" defaultValue={f.to} className="field min-h-10 text-sm" /></label>
          <button className="btn-secondary btn-sm">Apply</button>{(f.q || st || f.from || f.to || f.review) && <Link href="/admin/orders" className="link py-2.5">Clear</Link>}
        </form>
        <Table head={["Order", "Customer", "Total", "Status", "Fulfilment", "Placed"]} empty={!rows.length && "No orders match."}>
          {rows.map((o) => <tr key={o.id}><td><Link href={`/admin/orders/${o.id}`} className="link inline-flex items-center gap-1.5">{o.needsReview && <TriangleAlert className="size-4 text-bad" aria-label="Needs attention" />}{o.number}</Link> {o.isTest && <TestBadge />}</td><td>{o.customerName}<span className="block text-muted">{displayPhone(o.customerPhone)}</span></td><td className="tabular-nums">{formatK(o.total)}</td><td><OrderBadge s={o.status} /></td><td className="capitalize">{o.fulfilment}</td><td className="text-muted">{dateTime(o.createdAt)}</td></tr>)}
        </Table>
        <Pager page={page} total={total} size={PAGE} params={{ ...f, status: st }} />
      </Panel>
    </>
  );
}
