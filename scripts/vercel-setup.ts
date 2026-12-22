import "dotenv/config";
import { count } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";

/**
 * Runs before `next build` on Vercel (see vercel.json). Prepares the production database so that
 * nobody needs a terminal: tables, base content, and the first administrator. Safe on every deploy.
 */
async function main() {
  if (process.env.VERCEL_ENV !== "production") return console.log("[setup] Not a production deployment: database left alone.");
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is missing. In Vercel open Storage, connect a Neon database to this project, then redeploy.");
  // Schema changes should not go through a connection pooler. Neon's integration provides this variable.
  if (process.env.DATABASE_URL_UNPOOLED) process.env.DATABASE_URL = process.env.DATABASE_URL_UNPOOLED;
  const { closeDb, db } = await import("../src/db");
  const { adminUsers } = await import("../src/db/schema");
  const { hashPassword } = await import("../src/lib/crypto");
  const { seedBase } = await import("./seed");
  try {
    await migrate(db, { migrationsFolder: "./drizzle" });
    await seedBase();
    const [{ n }] = await db.select({ n: count() }).from(adminUsers);
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase(), password = process.env.ADMIN_PASSWORD?.trim() ?? "";
    if (n > 0) console.log("[setup] Database ready. An administrator already exists, so ADMIN_* is ignored.");
    else if (!email && !password) console.warn("[setup] Database ready, but nobody can sign in yet: add ADMIN_EMAIL and ADMIN_PASSWORD, then redeploy.");
    else if (!email || !/^\S+@\S+\.\S+$/.test(email) || password.length < 12) throw new Error("ADMIN_EMAIL must be an email address and ADMIN_PASSWORD at least 12 characters.");
    else {
      await db.insert(adminUsers).values({ email, name: process.env.ADMIN_NAME?.trim() || "Administrator", passwordHash: await hashPassword(password) });
      console.log("[setup] Database ready and first administrator created. Delete ADMIN_PASSWORD from Vercel now.");
    }
  } finally { await closeDb(); }
}
main().catch((e) => { console.error("[setup]", e.message ?? e); process.exit(1); });
