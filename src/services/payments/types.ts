/**
 * The only contract the rest of the shop knows about payments.
 * To add a provider: implement PaymentGateway and register it in ./index.ts.
 */
export type GatewayState = "pending" | "successful" | "failed" | "unknown";

export type GatewayResult = {
  state: GatewayState;
  /** Exactly what the provider said, for the log. */
  rawStatus?: string;
  gatewayReference?: string;
  /** In ngwee. Undefined when the provider did not report it. */
  amount?: number;
  currency?: string;
  message?: string;
  httpStatus?: number;
  payload?: unknown;
};

export type InitiateInput = {
  reference: string;
  amount: number; // ngwee
  phone: string; // 260XXXXXXXXX
  narration: string;
  callbackUrl?: string;
};

export type WebhookResult =
  | { ok: true; eventId: string; references: string[] }
  | { ok: false; status: number; reason: string };

export interface PaymentGateway {
  readonly name: string;
  readonly environment: "sandbox" | "production";
  /** Must be called at most once per reference. Never throws: an ambiguous outcome is state "unknown". */
  initiate(input: InitiateInput): Promise<GatewayResult>;
  /** Trusted server-to-server read. The only thing allowed to mark an order as paid. */
  checkStatus(reference: string): Promise<GatewayResult>;
  verifyWebhook(rawBody: string, headers: Headers): WebhookResult;
}
