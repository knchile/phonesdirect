import { Check } from "lucide-react";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/constants";

export function OrderProgress({ status, fulfilment }: { status: OrderStatus; fulfilment: "delivery" | "collection" }) {
  if (status === "cancelled" || status === "refunded") return <p className="font-medium">{ORDER_STATUS_LABEL[status]}</p>;
  const steps: OrderStatus[] = ["paid", "processing", fulfilment === "delivery" ? "out_for_delivery" : "ready_for_collection", "completed"];
  const at = steps.indexOf(status);
  return (
    <ol className="grid gap-4 sm:grid-cols-4 sm:gap-3">
      {steps.map((s, i) => (
        <li key={s} aria-current={i === at ? "step" : undefined} className={`flex items-center gap-3 sm:block ${i <= at ? "" : "text-soft"}`}>
          <span className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold sm:mb-3 ${i <= at ? "bg-brand text-white" : "bg-white ring-1 ring-line"}`}>{i <= at ? <Check className="size-4" /> : i + 1}</span>
          <span className={`text-[15px] ${i === at ? "font-semibold" : ""}`}>{ORDER_STATUS_LABEL[s]}</span>
        </li>
      ))}
    </ol>
  );
}
