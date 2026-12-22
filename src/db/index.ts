import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export type Db = NodePgDatabase<typeof schema>;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

const globalForDb = globalThis as unknown as { pdPool?: Pool };

function pool(): Pool {
  if (!globalForDb.pdPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is not set. See .env.example.");
    globalForDb.pdPool = new Pool({
      connectionString,
      max: Number(process.env.DATABASE_POOL_MAX ?? 5),
      idleTimeoutMillis: 10_000,
    });
    // An idle client losing its connection must not crash the process.
    globalForDb.pdPool.on("error", (e) => console.error("[db] idle client error", e.message));
  }
  return globalForDb.pdPool;
}

let instance: Db | undefined;

/** Connects on first use, so `next build` does not need a database. */
export const db: Db = new Proxy({} as Db, {
  get(_, prop) {
    instance ??= drizzle(pool(), { schema });
    const value = Reflect.get(instance, prop);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});

export const closeDb = () => globalForDb.pdPool?.end();
export { schema };
