export const PROVINCES = [
  "Lusaka", "Copperbelt", "Central", "Eastern", "Luapula", "Muchinga", "Northern", "North-Western", "Southern", "Western",
] as const;

export const CONDITION_LABEL = { new: "Brand New", refurbished: "Refurbished", used: "Used" } as const;
export type Condition = keyof typeof CONDITION_LABEL;

export const PAYMENT_METHOD_LABEL = { airtel_money: "Airtel Money", mtn_momo: "MTN MoMo" } as const;
export type PaymentMethod = keyof typeof PAYMENT_METHOD_LABEL;

export const ORDER_STATUS_LABEL = {
  pending_payment: "Pending Payment",
  payment_processing: "Payment Processing",
  paid: "Paid",
  processing: "Processing Order",
  ready_for_collection: "Ready for Collection",
  out_for_delivery: "Out for Delivery",
  completed: "Completed",
  cancelled: "Cancelled",
  refunded: "Refunded",
} as const;
export type OrderStatus = keyof typeof ORDER_STATUS_LABEL;

export const PAYMENT_STATUS_LABEL = {
  created: "Starting", pending: "Awaiting approval", unknown: "Being checked", successful: "Successful",
  failed: "Failed", timed_out: "Timed out", mismatch: "Amount mismatch",
} as const;
export type PaymentStatus = keyof typeof PAYMENT_STATUS_LABEL;

/** Statuses that count as revenue. */
export const PAID_STATUSES: OrderStatus[] = ["paid", "processing", "ready_for_collection", "out_for_delivery", "completed"];

/**
 * What an administrator may do by hand. "Paid" is deliberately unreachable:
 * only a verified gateway result can set it.
 */
export function allowedTransitions(from: OrderStatus, fulfilment: "delivery" | "collection"): OrderStatus[] {
  const out: OrderStatus = fulfilment === "delivery" ? "out_for_delivery" : "ready_for_collection";
  switch (from) {
    case "pending_payment": return ["cancelled"];
    case "paid": return ["processing", out, "refunded"];
    case "processing": return [out, "refunded"];
    case "ready_for_collection":
    case "out_for_delivery": return ["completed", "processing", "refunded"];
    case "completed": return ["refunded"];
    default: return [];
  }
}

export const LOW_STOCK = 2;
export const MAX_QTY = 10;
