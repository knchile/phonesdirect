"use client";
import { useState } from "react";
import { networkOf, normalisePhone } from "@/lib/phone";

export function Field({ name, label, error, hint, optional, ...p }: React.ComponentProps<"input"> & { name: string; label: string; error?: string; hint?: string; optional?: boolean }) {
  return (
    <div>
      <label htmlFor={name} className="field-label">{label}{optional && <span className="font-normal text-muted"> (optional)</span>}</label>
      <input id={name} name={name} className={`field ${error ? "border-bad" : ""}`} aria-invalid={!!error} aria-describedby={error || hint ? `${name}-note` : undefined} {...p} />
      {(error || hint) && <p id={`${name}-note`} className={`mt-1.5 text-[13px] ${error ? "text-bad" : "text-muted"}`}>{error ?? hint}</p>}
    </div>
  );
}

const METHODS = [["airtel_money", "Airtel Money", "097, 077, 057"], ["mtn_momo", "MTN MoMo", "096, 076, 056"]] as const;

/** Picks the network from the number as it is typed; the customer can still change it. */
export function PaymentFields({ errors, defaultPhone = "" }: { errors?: Record<string, string>; defaultPhone?: string }) {
  const detect = (v: string) => { const n = normalisePhone(v); const net = n && networkOf(n); return net === "zamtel" ? null : net; };
  const [method, setMethod] = useState<string>(detect(defaultPhone) ?? "");
  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="sr-only">Payment method</legend>
        <div className="grid grid-cols-2 gap-3">
          {METHODS.map(([v, label, prefixes]) => (
            <label key={v} className={`rounded-xl border p-4 transition has-focus-visible:outline-2 has-focus-visible:outline-brand ${method === v ? "border-ink ring-1 ring-ink" : "border-line hover:border-soft"}`}>
              <input type="radio" name="method" value={v} checked={method === v} onChange={() => setMethod(v)} className="sr-only" />
              <span className={`mb-3 block h-1.5 w-8 rounded-full ${v === "airtel_money" ? "bg-[#e40000]" : "bg-[#ffcb05]"}`} />
              <span className="block font-semibold">{label}</span><span className="block text-[13px] text-muted">{prefixes}</span>
            </label>
          ))}
        </div>
        {errors?.method && <p className="mt-1.5 text-[13px] text-bad">{errors.method}</p>}
      </fieldset>
      <Field name="payerPhone" label="Mobile money number" type="tel" inputMode="tel" autoComplete="tel" placeholder="0964 790 638" defaultValue={defaultPhone} error={errors?.payerPhone}
        hint="We send the payment request to this phone. You approve it with your PIN." onChange={(e) => { const n = detect(e.target.value); if (n) setMethod(n); }} />
    </div>
  );
}
