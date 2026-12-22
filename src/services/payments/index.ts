import { LipilaGateway } from "./lipila";
import type { PaymentGateway } from "./types";

export * from "./types";

/** null = not configured. The shop then refuses to start a payment instead of pretending. */
export function getGateway(): PaymentGateway | null {
  const apiKey = process.env.LIPILA_API_KEY?.trim();
  if (!apiKey) return null;
  const env = process.env.LIPILA_ENV?.trim() || "sandbox";
  if (env !== "sandbox" && env !== "production") throw new Error(`LIPILA_ENV must be "sandbox" or "production", got "${env}"`);
  return new LipilaGateway({
    apiKey,
    environment: env,
    webhookSecret: process.env.LIPILA_WEBHOOK_SECRET?.trim() || undefined,
    baseUrl: process.env.LIPILA_BASE_URL?.trim() || undefined,
  });
}
