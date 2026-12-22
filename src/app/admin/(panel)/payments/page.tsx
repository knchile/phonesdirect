import type { Metadata } from "next";
import Link from "next/link";
import { recheckAll } from "@/app/actions/admin";
import { one, pageOf, Pager, Panel, PayBadge, Table, TestBadge, Title } from "@/components/admin/bits";
import { ActionForm } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { PAYMENT_METHOD_LABEL, PAYMENT_STATUS_LABEL, type PaymentStatus } from "@/lib/constants";
import { dateTime } from "@/lib/dates";
import { formatK } from "@/lib/money";
import { listPayments, PAGE } from "@/services/admin";

export const metadata: Metadata = { title: "Payments" };
export default async function Page({ searchParams }: PageProps<"/admin/payments">) {
  await requireAdmin();
  const sp = await searchParams, q = one(sp, "q"), st = one(sp, "status"), page = pageOf(sp);
  const { rows, total } = await listPayments({ q, status: st && st in PAYMENT_STATUS_LABEL ? (st as PaymentStatus) : undefined, page });
  return (
    <>
      <Title action={<ActionForm action={recheckAll} submit="Reconcile open payments" button="btn-secondary btn-sm" className="" />}>Payments</Title>
      <Panel>
        <form className="mb-5 flex flex-wrap gap-3"><input name="q" defaultValue={q} placeholder="Reference or order number" aria-label="Search payments" className="field min-h-10 max-w-xs text-sm" /><select name="status" defaultValue={st ?? ""} aria-label="Status" className="field min-h-10 w-auto text-sm"><option value="">All statuses</option>{Object.entries(PAYMENT_STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select><button className="btn-secondary btn-sm">Search</button></form>
        <Table head={["Reference", "Order", "Method", "Amount", "Status", "Gateway reference", "Date"]} empty={!rows.length && "No payments match."}>{rows.map(({ payment: p, number, orderId }) => <tr key={p.id}><td className="break-all">{p.reference} {p.environment === "sandbox" && <TestBadge />}</td><td><Link href={`/admin/orders/${orderId}`} className="link whitespace-nowrap">{number}</Link></td><td className="whitespace-nowrap">{PAYMENT_METHOD_LABEL[p.method]}</td><td className="tabular-nums">{formatK(p.amount)}</td><td><PayBadge s={p.status} /></td><td className="break-all text-muted">{p.gatewayReference ?? "None"}</td><td className="whitespace-nowrap text-muted">{dateTime(p.createdAt)}</td></tr>)}</Table>
        <Pager page={page} total={total} size={PAGE} params={{ q, status: st }} />
      </Panel>
    </>
  );
}
