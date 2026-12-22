import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { orders, payments } from "@/db/schema";
import { reconcilePayment } from "@/services/orders";

export async function GET(_: Request, { params }: RouteContext<"/api/orders/[token]/status">) {
  const { token } = await params;
  const find = () => db.query.orders.findFirst({ where: eq(orders.accessToken, token), columns: { id: true, status: true } });
  let order = await find();
  if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (order.status === "payment_processing") {
    const open = (await db.select().from(payments).where(eq(payments.orderId, order.id)))
      .find((p) => ["created", "pending", "unknown"].includes(p.status) && Date.now() - (p.lastCheckedAt ?? p.createdAt).getTime() > 5_000);
    if (open) {
      await reconcilePayment(open.id).catch((e) => console.error("[status]", e));
      order = (await find()) ?? order;
    }
  }
  return NextResponse.json({ status: order.status }, { headers: { "Cache-Control": "no-store" } });
}
