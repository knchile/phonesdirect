import "dotenv/config";
import { createInterface } from "node:readline/promises";
import { eq } from "drizzle-orm";
import { closeDb, db } from "../src/db";
import { adminSessions, adminUsers } from "../src/db/schema";
import { hashPassword } from "../src/lib/crypto";

/** Creates an administrator, or resets the password of an existing one. Reads ADMIN_* variables or asks. */
async function main() {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const ask = async (env: string, q: string) => process.env[env]?.trim() || (await rl.question(q)).trim();
  const email = (await ask("ADMIN_EMAIL", "Email: ")).toLowerCase();
  const name = await ask("ADMIN_NAME", "Name: ");
  const password = await ask("ADMIN_PASSWORD", "Password (12+ characters): ");
  rl.close();
  if (!/^\S+@\S+\.\S+$/.test(email) || !name) throw new Error("A valid email and a name are required.");
  if (password.length < 12) throw new Error("Use a password of at least 12 characters.");
  const passwordHash = await hashPassword(password);
  const [a] = await db.insert(adminUsers).values({ email, name, passwordHash })
    .onConflictDoUpdate({ target: adminUsers.email, set: { name, passwordHash, isActive: true } }).returning();
  await db.delete(adminSessions).where(eq(adminSessions.adminId, a.id));
  console.log(`${email} can now sign in at /admin.`);
  await closeDb();
}
main().catch((e) => { console.error(e.message ?? e); process.exit(1); });
