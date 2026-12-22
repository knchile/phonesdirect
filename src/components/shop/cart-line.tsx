"use client";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useTransition } from "react";
import { changeVariant, updateQuantity } from "@/app/actions/cart";
import { formatK } from "@/lib/money";
import { toast } from "./toaster";

export function CartControls({ id, quantity, max, variantId, options, name }: {
  id: string; quantity: number; max: number; variantId: string; name: string; options: { id: string; label: string; price: number; stock: number }[];
}) {
  const [pending, start] = useTransition();
  const run = (f: () => Promise<{ ok: boolean; error?: string }>) => start(async () => { const r = await f(); if (!r.ok) toast(r.error ?? "Please try again.", "error"); });
  return (
    <div className={`mt-3 space-y-3 transition ${pending ? "opacity-50" : ""}`}>
      {options.length > 1 && (
        <select className="field min-h-11 max-w-md text-sm" value={variantId} disabled={pending} aria-label={`Options for ${name}`} onChange={(e) => run(() => changeVariant(id, e.target.value))}>
          {options.map((o) => <option key={o.id} value={o.id} disabled={o.stock === 0 && o.id !== variantId}>{o.label}: {o.stock ? formatK(o.price) : "sold out"}</option>)}
        </select>
      )}
      <div className="flex items-center gap-4">
        <div className="flex items-center rounded-full border border-line" role="group" aria-label={`Quantity of ${name}`}>
          <button type="button" className="grid size-11 place-items-center disabled:opacity-30" aria-label="One fewer" disabled={pending || quantity <= 1} onClick={() => run(() => updateQuantity(id, quantity - 1))}><Minus className="size-4" /></button>
          <span className="w-6 text-center text-sm tabular-nums">{quantity}</span>
          <button type="button" className="grid size-11 place-items-center disabled:opacity-30" aria-label="One more" disabled={pending || quantity >= max} onClick={() => run(() => updateQuantity(id, quantity + 1))}><Plus className="size-4" /></button>
        </div>
        <button type="button" className="inline-flex min-h-11 items-center gap-1.5 text-sm text-muted hover:text-bad" disabled={pending} onClick={() => run(() => updateQuantity(id, 0))} aria-label={`Remove ${name}`}><Trash2 className="size-4" />Remove</button>
      </div>
    </div>
  );
}
