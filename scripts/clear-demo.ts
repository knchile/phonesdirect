import "dotenv/config";
import { eq } from "drizzle-orm";
import { closeDb, db } from "../src/db";
import { deliveryZones, products } from "../src/db/schema";

async function main() {
  const gone = await db.delete(products).where(eq(products.isSample, true)).returning({ id: products.id });
  await db.update(deliveryZones).set({ fee: null, estimate: "" }).where(eq(deliveryZones.estimate, "Sample fee"));
  console.log(`Removed ${gone.length} sample products.`);
  await closeDb();
}
main().catch((e) => { console.error(e); process.exit(1); });
