import { sql } from "drizzle-orm";
import { db } from "@/db";
import { rateLimits } from "@/db/schema";
import { sha256 } from "@/lib/crypto";

/** Fixed-window limiter kept in PostgreSQL so it works across serverless instances without Redis. */
export async function rateLimit(name: string, subject: string, limit: number, windowSeconds: number): Promise<boolean> {
  const key = `${name}:${sha256(subject).slice(0, 32)}`;
  const resetAt = sql`now() + make_interval(secs => ${windowSeconds})`;
  const [row] = await db.insert(rateLimits).values({ key, count: 1, resetAt })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${rateLimits.resetAt} < now() then 1 else ${rateLimits.count} + 1 end`,
        resetAt: sql`case when ${rateLimits.resetAt} < now() then ${resetAt} else ${rateLimits.resetAt} end`,
      },
    })
    .returning({ count: rateLimits.count });
  return row.count <= limit;
}
