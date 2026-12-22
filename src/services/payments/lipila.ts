import { createHmac } from "node:crypto";
import { safeEqual } from "@/lib/crypto";
import type { GatewayResult, GatewayState, InitiateInput, PaymentGateway, WebhookResult } from "./types";

/**
 * Lipila adapter. Everything specific to Lipila's wire format is in this file.
 * What was used as evidence for it, and what still has to be confirmed, is in docs/PAYMENTS.md.
 */
const BASE_URL = { sandbox: "https://api.lipila.dev", production: "https://blz.lipila.io" } as const;
const TIMEOUT_MS = 20_000;
const WEBHOOK_TOLERANCE_S = 300;

type Config = { apiKey: string; environment: "sandbox" | "production"; webhookSecret?: string; baseUrl?: string };
type Json = Record<string, unknown>;

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v : undefined);
const isRecord = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);

function stateOf(status: string | undefined): GatewayState {
  switch (status?.toLowerCase()) {
    case "successful": return "successful";
    case "failed": return "failed";
    case "pending": return "pending";
    default: return "unknown"; // a status we do not recognise is never treated as money received
  }
}

function toResult(body: Json, httpStatus: number): GatewayResult {
  const rawStatus = str(body.status);
  const amount = typeof body.amount === "number" ? body.amount : Number(str(body.amount));
  return {
    state: stateOf(rawStatus),
    rawStatus,
    gatewayReference: str(body.externalId) ?? str(body.identifier),
    amount: Number.isFinite(amount) ? Math.round(amount * 100) : undefined,
    currency: str(body.currency),
    message: str(body.message),
    httpStatus,
    payload: body,
  };
}

export class LipilaGateway implements PaymentGateway {
  readonly name = "lipila";
  readonly environment;
  private readonly baseUrl: string;

  constructor(private readonly config: Config) {
    this.environment = config.environment;
    this.baseUrl = (config.baseUrl || BASE_URL[config.environment]).replace(/\/+$/, "");
  }

  private async request(path: string, init: RequestInit): Promise<{ status: number; body: Json | null } | { error: string }> {
    try {
      const res = await fetch(`${this.baseUrl}/api/v1${path}`, {
        ...init,
        headers: { accept: "application/json", "x-api-key": this.config.apiKey, ...init.headers },
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      const text = await res.text();
      let body: Json | null = null;
      try { const parsed: unknown = JSON.parse(text); if (isRecord(parsed)) body = parsed; } catch { /* handled by callers */ }
      return { status: res.status, body };
    } catch (e) {
      return { error: e instanceof Error ? e.name : "network error" };
    }
  }

  async initiate(input: InitiateInput): Promise<GatewayResult> {
    const res = await this.request("/collections/mobile-money", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(input.callbackUrl ? { callbackUrl: input.callbackUrl } : {}),
      },
      body: JSON.stringify({
        referenceId: input.reference,
        amount: input.amount / 100,
        narration: input.narration,
        accountNumber: input.phone,
        currency: "ZMW",
      }),
    });
    if ("error" in res) return { state: "unknown", message: `No answer from gateway (${res.error})` };
    if (res.status >= 200 && res.status < 300) {
      if (!res.body) return { state: "unknown", httpStatus: res.status, message: "Unreadable gateway response" };
      const result = toResult(res.body, res.status);
      // "Successful" here is only a hint; the caller confirms it with checkStatus.
      return result.state === "successful" ? { ...result, state: "pending" } : result;
    }
    // The gateway may have started the charge: reconcile instead of retrying.
    if (res.status >= 500 || res.status === 408 || res.status === 409) {
      return { state: "unknown", httpStatus: res.status, message: `Gateway answered ${res.status}`, payload: res.body };
    }
    return {
      state: "failed", httpStatus: res.status, payload: res.body,
      message: str(res.body?.message) ?? `Gateway rejected the request (${res.status})`,
    };
  }

  async checkStatus(reference: string): Promise<GatewayResult> {
    const res = await this.request(`/collections/check-status?referenceId=${encodeURIComponent(reference)}`, { method: "GET" });
    if ("error" in res) return { state: "unknown", message: `No answer from gateway (${res.error})` };
    // Any error here says nothing about the payment itself, so it must not fail the order.
    if (res.status < 200 || res.status >= 300 || !res.body) {
      return { state: "unknown", httpStatus: res.status, message: `Status check answered ${res.status}`, payload: res.body };
    }
    return toResult(res.body, res.status);
  }

  /** HMAC-SHA256 over `${id}.${timestamp}.${raw body}`, base64, sent as "v1,<signature>". */
  verifyWebhook(rawBody: string, headers: Headers): WebhookResult {
    if (!this.config.webhookSecret) return { ok: false, status: 503, reason: "LIPILA_WEBHOOK_SECRET is not configured" };
    const key = Buffer.from(this.config.webhookSecret.trim().replace(/^whsec_/, ""), "base64");
    if (key.length < 16) return { ok: false, status: 503, reason: "LIPILA_WEBHOOK_SECRET is not a valid base64 key" };

    const id = headers.get("webhook-id"), ts = headers.get("webhook-timestamp"), sig = headers.get("webhook-signature");
    if (!id || !ts || !sig || id.length > 255 || sig.length > 4096) return { ok: false, status: 400, reason: "Missing signature headers" };
    if (!/^\d+$/.test(ts) || Math.abs(Date.now() / 1000 - Number(ts)) > WEBHOOK_TOLERANCE_S) {
      return { ok: false, status: 400, reason: "Timestamp outside tolerance" };
    }
    const expected = createHmac("sha256", key).update(`${id}.${ts}.${rawBody}`).digest();
    const valid = sig.split(/\s+/).some((s) => s.startsWith("v1,") && safeEqual(Buffer.from(s.slice(3), "base64"), expected));
    if (!valid) return { ok: false, status: 401, reason: "Invalid signature" };

    let body: unknown;
    try { body = JSON.parse(rawBody); } catch { return { ok: false, status: 400, reason: "Body is not JSON" }; }
    const tx = isRecord(body) && isRecord(body.data) ? body.data : isRecord(body) ? body : {};
    // Lipila's documents disagree on which field carries the merchant reference, so offer them all.
    const references = [tx.referenceId, tx.identifier, tx.externalId].flatMap((v) => str(v) ?? []);
    return { ok: true, eventId: id, references };
  }
}
