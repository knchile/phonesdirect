import "dotenv/config";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { closeDb, db } from "../src/db";

async function main() {
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("Database is up to date.");
  await closeDb();
}
main().catch((e) => { console.error(e); process.exit(1); });
