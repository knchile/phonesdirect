import type { Metadata } from "next";
import { createResetLink } from "@/app/actions/admin";
import { one, pageOf, Pager, Panel, Table, Title } from "@/components/admin/bits";
import { ResetLink } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { dateOnly } from "@/lib/dates";
import { displayPhone } from "@/lib/phone";
import { listCustomers, PAGE } from "@/services/admin";

export const metadata: Metadata = { title: "Customers" };
export default async function Page({ searchParams }: PageProps<"/admin/customers">) {
  await requireAdmin();
  const sp = await searchParams, q = one(sp, "q"), page = pageOf(sp);
  const { rows, total } = await listCustomers(q, page);
  return (
    <>
      <Title>Customers</Title>
      <Panel>
        <p className="mb-4 text-sm text-muted">People who created an account. Customers who order without one appear under Orders.</p>
        <form className="mb-5 flex gap-3"><input name="q" defaultValue={q} placeholder="Name or phone" aria-label="Search customers" className="field min-h-10 max-w-xs text-sm" /><button className="btn-secondary btn-sm">Search</button></form>
        <Table head={["Name", "Phone", "Orders", "Joined", "Password"]} empty={!rows.length && "No customer accounts yet."}>{rows.map((c) => <tr key={c.id}><td className="font-medium">{c.name}{c.email && <span className="block font-normal text-muted">{c.email}</span>}</td><td>{displayPhone(c.phone)}</td><td className="tabular-nums">{c.orders}</td><td className="text-muted">{dateOnly(c.createdAt)}</td><td><ResetLink id={c.id} phone={c.phone} action={createResetLink} /></td></tr>)}</Table>
        <Pager page={page} total={total} size={PAGE} params={{ q }} />
      </Panel>
    </>
  );
}
