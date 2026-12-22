import "server-only";
import { headers } from "next/headers";

/**
 * Client address for rate limiting. Uses x-real-ip (set by Vercel and by the Nginx config in
 * docs/DEPLOYMENT.md), then the LAST x-forwarded-for hop, which the nearest proxy wrote.
 */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "local";
}
