import { createHmac, randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/crypto";
import { allowedTransitions } from "@/lib/constants";
import { formatK, parseKwacha } from "@/lib/money";
import { displayPhone, networkOf, normalisePhone, whatsappUrl } from "@/lib/phone";
import { readSettings } from "@/lib/settings-schema";
import { explainFailure } from "@/lib/payment-messages";
import { LipilaGateway } from "@/services/payments/lipila";

describe("money", () => {
  it("formats and parses kwacha exactly", () => {
    expect(formatK(2450000)).toBe("K24,500");
    expect(formatK(2450050)).toBe("K24,500.50");
    expect(parseKwacha("K24,500.5")).toBe(2450050);
    expect(parseKwacha("19.99")).toBe(1999);
    for (const bad of ["", "-5", "1.234", "abc", "1e5"]) expect(parseKwacha(bad)).toBeNull();
  });
});

describe("Zambian phone numbers", () => {
  it("normalises every common way of writing one", () => {
    for (const s of ["0964790638", "+260 964 790 638", "260964790638", "00260964790638", "964790638"]) expect(normalisePhone(s)).toBe("260964790638");
    for (const s of ["", "0211234567", "09647906", "+27821234567", "abc"]) expect(normalisePhone(s)).toBeNull();
  });
  it("knows the networks and builds WhatsApp links", () => {
    expect(networkOf("260964790638")).toBe("mtn_momo");
    expect(networkOf("260977000000")).toBe("airtel_money");
    expect(networkOf("260955000000")).toBe("zamtel");
    expect(displayPhone("260964790638")).toBe("0964 790 638");
    expect(whatsappUrl("260964790638", "Hi & bye")).toBe("https://wa.me/260964790638?text=Hi%20%26%20bye");
  });
});

it("hashes and verifies passwords", async () => {
  const h = await hashPassword("correct horse");
  expect(await verifyPassword("correct horse", h)).toBe(true);
  expect(await verifyPassword("wrong", h)).toBe(false);
});

it("never lets an administrator set Paid by hand", () => {
  for (const s of ["pending_payment", "payment_processing", "cancelled", "refunded", "completed"] as const) {
    expect(allowedTransitions(s, "delivery")).not.toContain("paid");
  }
});

it("survives a broken stored setting", () => {
  const s = readSettings({ phone: "nonsense", storeName: "Kept" });
  expect(s.phone).toBe("260964790638");
  expect(s.storeName).toBe("Kept");
});

describe("payment failure messages", () => {
  it("never shows network codes to customers", () => {
    expect(explainFailure("LOW_BALANCE_OR_PAYEE_LIMIT_REACHED_OR_NOT_ALLOWED")).toMatch(/limit/);
    expect(explainFailure("User didn't enter the pin.")).toMatch(/PIN/);
    expect(explainFailure("SOME_NEW_CODE")).not.toMatch(/_/);
    expect(explainFailure(null)).toBe("");
  });
});

describe("Lipila webhook signatures", () => {
  const key = randomBytes(32);
  const gw = new LipilaGateway({ apiKey: "k", environment: "sandbox", webhookSecret: `whsec_${key.toString("base64")}` });
  const body = JSON.stringify({ referenceId: "PD-1", status: "Successful" });
  const sign = (b: string, ts = Math.floor(Date.now() / 1000), k = key) => new Headers({
    "webhook-id": "evt_1", "webhook-timestamp": String(ts),
    "webhook-signature": `v1,${createHmac("sha256", k).update(`evt_1.${ts}.${b}`).digest("base64")}`,
  });
  it("accepts a genuine delivery", () => expect(gw.verifyWebhook(body, sign(body))).toMatchObject({ ok: true, eventId: "evt_1", references: ["PD-1"] }));
  it("rejects tampering, wrong keys, old timestamps and missing headers", () => {
    expect(gw.verifyWebhook(body.replace("PD-1", "PD-2"), sign(body))).toMatchObject({ ok: false, status: 401 });
    expect(gw.verifyWebhook(body, sign(body, undefined, randomBytes(32)))).toMatchObject({ ok: false, status: 401 });
    expect(gw.verifyWebhook(body, sign(body, 1_600_000_000))).toMatchObject({ ok: false, status: 400 });
    expect(gw.verifyWebhook(body, new Headers())).toMatchObject({ ok: false, status: 400 });
  });
  it("refuses everything when no secret is configured", () => {
    expect(new LipilaGateway({ apiKey: "k", environment: "sandbox" }).verifyWebhook(body, sign(body))).toMatchObject({ ok: false, status: 503 });
  });
});
