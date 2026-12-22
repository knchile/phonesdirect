import "dotenv/config";
import { closeDb } from "../src/db";
import { runHousekeeping } from "../src/services/orders";

/** For servers with their own cron. On Vercel use /api/cron/reconcile instead. */
runHousekeeping(100).then((r) => { console.log(r); return closeDb(); }).catch((e) => { console.error(e); process.exit(1); });
