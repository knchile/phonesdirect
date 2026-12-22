import Link from "next/link";
import { ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL, type OrderStatus, type PaymentStatus } from "@/lib/constants";

const TONE = { good: "bg-[#e3f4e9] text-good", wait: "bg-[#fff2d6] text-[#7a4a00]", bad: "bg-[#fdeceb] text-bad", idle: "bg-mist text-muted", brand: "bg-brand-tint text-brand" };
const ORDER: Record<OrderStatus, keyof typeof TONE> = { pending_payment: "wait", payment_processing: "wait", paid: "brand", processing: "brand", ready_for_collection: "brand", out_for_delivery: "brand", completed: "good", cancelled: "idle", refunded: "bad" };
const PAY: Record<PaymentStatus, keyof typeof TONE> = { created: "wait", pending: "wait", unknown: "wait", successful: "good", failed: "bad", timed_out: "idle", mismatch: "bad" };
export const OrderBadge = ({ s }: { s: OrderStatus }) => <span className={`chip whitespace-nowrap ${TONE[ORDER[s]]}`}>{ORDER_STATUS_LABEL[s]}</span>;
export const PayBadge = ({ s }: { s: PaymentStatus }) => <span className={`chip whitespace-nowrap ${TONE[PAY[s]]}`}>{PAYMENT_STATUS_LABEL[s]}</span>;
export const TestBadge = () => <span className="chip bg-[#ffe9b8] text-[#5c3c00]">Test</span>;

export const Panel = ({ title, children, action, className = "" }: { title?: string; children: React.ReactNode; action?: React.ReactNode; className?: string }) => (
  <section className={`rounded-2xl border border-line bg-white p-5 sm:p-6 ${className}`}>{title && <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">{title}</h2>{action}</div>}{children}</section>
);
export const Title = ({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) => (
  <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl font-semibold">{children}</h1>{action}</div>
);
export const Table = ({ head, children, empty }: { head: string[]; children: React.ReactNode; empty?: string | false }) => (
  empty ? <p className="py-12 text-center text-muted">{empty}</p> :
  <div className="-mx-5 overflow-x-auto sm:-mx-6"><table className="w-full min-w-[680px] text-sm [&_td]:border-t [&_td]:border-line [&_td]:px-3 [&_td]:py-3 [&_td:first-child]:pl-5 sm:[&_td:first-child]:pl-6 [&_th]:px-3 [&_th]:pb-2 [&_th]:text-left [&_th]:font-medium [&_th]:text-muted [&_th:first-child]:pl-5 sm:[&_th:first-child]:pl-6"><thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>
);

export function Pager({ page, total, size, params }: { page: number; total: number; size: number; params: Record<string, string | undefined> }) {
  const pages = Math.max(1, Math.ceil(total / size));
  if (pages === 1) return null;
  const to = (p: number) => `?${new URLSearchParams({ ...Object.fromEntries(Object.entries(params).filter((e): e is [string, string] => !!e[1])), page: String(p) })}`;
  return <nav aria-label="Pages" className="mt-5 flex items-center justify-between text-sm"><span className="text-muted">Page {page} of {pages}, {total} in total</span><span className="flex gap-2">{page > 1 && <Link className="btn-secondary btn-sm" href={to(page - 1)}>Newer</Link>}{page < pages && <Link className="btn-secondary btn-sm" href={to(page + 1)}>Older</Link>}</span></nav>;
}
/** Search params as plain optional strings. */
export const one = (sp: Record<string, string | string[] | undefined>, k: string) => [sp[k]].flat()[0]?.slice(0, 100) || undefined;
export const pageOf = (sp: Record<string, string | string[] | undefined>) => Math.min(10_000, Math.max(1, Math.trunc(Number(one(sp, "page"))) || 1));
