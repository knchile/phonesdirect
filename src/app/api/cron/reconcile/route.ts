import { NextResponse } from "next/server";
import { safeEqualText } from "@/lib/crypto";
import { runHousekeeping } from "@/services/orders";

export const maxDuration = 60;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 16) return NextResponse.json({ error: "CRON_SECRET is not set" }, { status: 503 });
  if (!safeEqualText(req.headers.get("authorization") ?? "", `Bearer ${secret}`)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await runHousekeeping(40));
}
