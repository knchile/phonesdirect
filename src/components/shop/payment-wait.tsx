"use client";
import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { retryPayment } from "@/app/actions/checkout";
import { useActionForm } from "@/components/ui/use-action-form";
import { Submit } from "@/components/ui/submit";
import { PaymentFields } from "./payment-fields";

/** Watches the order on the server. It only displays the result; it cannot change it. */
export function PaymentWait({ token, phone, since, mtn }: { token: string; phone: string; since: string; mtn: boolean }) {
  const router = useRouter();
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    let stop = false, timer: ReturnType<typeof setTimeout>;
    const started = Date.now();
    const tick = async () => {
      try {
        const r = await fetch(`/api/orders/${token}/status`, { cache: "no-store" });
        if (r.ok && ((await r.json()) as { status: string }).status !== "payment_processing") { router.refresh(); return; }
      } catch { /* offline: keep trying */ }
      if (Date.now() - new Date(since).getTime() > 60_000) setSlow(true);
      if (!stop) timer = setTimeout(tick, Date.now() - started > 120_000 ? 15_000 : 4_000);
    };
    timer = setTimeout(tick, 3000);
    return () => { stop = true; clearTimeout(timer); };
  }, [token, since, router]);
  return (
    <div role="status">
      <LoaderCircle className="size-9 animate-spin text-brand" strokeWidth={1.75} aria-hidden />
      <h1 className="mt-6 text-4xl font-semibold sm:text-5xl">Approve the payment on your phone.</h1>
      <p className="mt-4 max-w-lg text-[17px] leading-relaxed text-muted">We sent a payment request to {phone}. Enter your mobile money PIN on that phone to approve it. This page updates by itself once the payment is confirmed.</p>
      {slow && <p className="mt-5 max-w-lg rounded-xl bg-mist px-5 py-4 text-[15px]">Still waiting. {mtn && "MTN requests can arrive late: dial *115# to see and approve it. "}If no request appeared, check that the phone has signal and enough balance. You can close this page: we keep checking, and you can return with your order number.</p>}
    </div>
  );
}

export function RetryPayment({ token, phone, amount }: { token: string; phone: string; amount: string }) {
  const [state, onSubmit, busy] = useActionForm(retryPayment, {});
  return (
    <form onSubmit={onSubmit} className="mt-8 max-w-lg" noValidate>
      <input type="hidden" name="token" value={token} />
      <PaymentFields errors={state.fields} defaultPhone={phone} />
      {state.error && <p role="alert" className="mt-4 text-[15px] text-bad">{state.error}</p>}
      <Submit busy={busy} className="btn-primary mt-6 w-full">Pay {amount}</Submit>
    </form>
  );
}
