import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { payments, webhookEvents } from "@/db/schema";
import { reconcilePayment } from "@/services/orders";
import { getGateway } from "@/services/payments";

/**
 * A webhook is only a prompt to look. Even a correctly signed one never marks an order as paid
 * by itself: the payment is confirmed with a status request to Lipila first.
 */
export async function POST(req: Request) {
  const gateway = getGateway();
  if (!gateway) return new Response("Payments are not configured", { status: 503 });
  const raw = await req.text();
  if (raw.length > 64_000) return new Response("Too large", { status: 413 });
  const v = gateway.verifyWebhook(raw, req.headers);
  if (!v.ok) {
    console.warn("[webhook] refused:", v.reason);
    return new Response("Refused", { status: v.status });
  }
  const id = `${gateway.name}:${v.eventId}`;
  const seen = await db.query.webhookEvents.findFirst({ where: eq(webhookEvents.id, id) });
  if (seen) return new Response(null, { status: 204 });

  const [payment] = v.references.length ? await db.select().from(payments).where(inArray(payments.reference, v.references)) : [];
  if (!payment) {
    console.warn("[webhook] no matching payment for event", v.eventId);
    return new Response(null, { status: 204 }); // retrying would not help
  }
  const state = await reconcilePayment(payment.id, "webhook");
  // Not confirmed yet: ask for redelivery. The scheduled check also covers this.
  if (state === "unknown") return new Response("Try again", { status: 503 });
  await db.insert(webhookEvents).values({ id, reference: payment.reference }).onConflictDoNothing();
  return new Response(null, { status: 204 });
}
