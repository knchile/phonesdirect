import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";

/**
 * TEST ONLY. A stand-in HTTP server speaking the request format in src/services/payments/lipila.ts.
 * It is never imported by the application. It does not prove that Lipila behaves this way:
 * run docs/PAYMENTS.md "Sandbox checklist" with real sandbox keys for that.
 */
export type Mode = "pending" | "successful" | "failed" | "reject" | "error500";
export class FakeLipila {
  mode: Mode = "pending";
  amountOverride?: number;
  initiations: { referenceId: string; amount: number; accountNumber: string; currency: string }[] = [];
  private seen = new Map<string, number>();
  private server!: Server;
  url = "";

  async start(port = 0) {
    this.server = createServer(async (req, res) => {
      const chunks: Buffer[] = [];
      for await (const c of req) chunks.push(c as Buffer);
      const send = (status: number, body: unknown) => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify(body)); };
      const url = new URL(req.url!, "http://x");
      if (url.pathname === "/__mode") { this.mode = url.searchParams.get("m") as Mode; return send(200, {}); }
      if (req.headers["x-api-key"] !== "test-key") return send(401, { message: "Unauthorized" });
      if (req.method === "POST" && url.pathname === "/api/v1/collections/mobile-money") {
        const b = JSON.parse(Buffer.concat(chunks).toString());
        this.initiations.push(b);
        if (this.mode === "reject") return send(400, { message: "Invalid account number" });
        this.seen.set(b.referenceId, b.amount);
        if (this.mode === "error500") return send(500, { message: "oops" });
        return send(200, { referenceId: b.referenceId, status: "Pending", amount: b.amount, currency: "ZMW" });
      }
      if (url.pathname === "/api/v1/collections/check-status") {
        const ref = url.searchParams.get("referenceId")!;
        const amount = this.seen.get(ref);
        if (amount == null) return send(404, { message: "Not found" });
        if (this.mode === "error500") return send(500, {});
        const status = this.mode === "successful" ? "Successful" : this.mode === "failed" ? "Failed" : "Pending";
        return send(200, { referenceId: ref, externalId: "MNO-1", status, amount: this.amountOverride ?? amount, currency: "ZMW", ...(status === "Failed" ? { message: "LOW_BALANCE_OR_PAYEE_LIMIT_REACHED_OR_NOT_ALLOWED" } : {}) });
      }
      send(404, {});
    });
    await new Promise<void>((r) => this.server.listen(port, "127.0.0.1", r));
    this.url = `http://127.0.0.1:${(this.server.address() as AddressInfo).port}`;
    return this;
  }
  stop() { return new Promise((r) => this.server.close(r)); }
}
