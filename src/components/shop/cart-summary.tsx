"use client";
import Link from "next/link";
import { useState } from "react";
import { formatK } from "@/lib/money";

export function CartSummary({ subtotal, blocked, zones, delivery, collection }: {
  subtotal: number; blocked: boolean; zones: { province: string; fee: number }[]; delivery: boolean; collection: boolean;
}) {
  const [to, setTo] = useState(collection ? "collection" : "");
  const zone = zones.find((z) => z.province === to);
  const fee = to === "collection" ? 0 : zone?.fee;
  return (
    <aside className="card h-fit p-6 sm:p-8 lg:sticky lg:top-24" aria-label="Order summary">
      <h2 className="text-xl font-semibold">Summary</h2>
      <label className="mt-5 block"><span className="field-label">Collection or delivery to</span>
        <select className="field" value={to} onChange={(e) => setTo(e.target.value)}>
          {!collection && <option value="">Choose a province</option>}
          {collection && <option value="collection">I will collect it</option>}
          {delivery && zones.map((z) => <option key={z.province} value={z.province}>{z.province} Province</option>)}
        </select>
      </label>
      <dl className="mt-6 space-y-2.5 text-[15px] tabular-nums">
        <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatK(subtotal)}</dd></div>
        <div className="flex justify-between"><dt className="text-muted">{to === "collection" ? "Collection" : "Delivery"}</dt><dd>{fee == null ? "Choose a province" : fee ? formatK(fee) : "Free"}</dd></div>
        <div className="flex justify-between border-t border-line pt-4 text-lg font-semibold"><dt>Total</dt><dd>{formatK(subtotal + (fee ?? 0))}</dd></div>
      </dl>
      {blocked ? <p className="mt-6 rounded-xl bg-white px-4 py-3 text-sm text-bad">Fix the marked items before you check out.</p>
        : <Link href={`/checkout${zone ? `?province=${encodeURIComponent(zone.province)}` : ""}`} className="btn-primary mt-6 w-full">Check Out</Link>}
      <p className="mt-4 text-center text-[13px] text-muted">Pay with Airtel Money or MTN MoMo</p>
    </aside>
  );
}
