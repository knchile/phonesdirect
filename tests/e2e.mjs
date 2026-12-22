/**
 * Full purchase and admin journey in a real browser against a production build.
 * Uses the TEST-ONLY gateway in fake-lipila.ts. Run: npm run build && npm run e2e
 * Needs Playwright (npm i -g playwright) and TEST_DATABASE_URL (this database is wiped).
 */
import { execFileSync, spawn } from "node:child_process";
import { createHmac, randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import pg from "pg";
import sharp from "sharp";
import { FakeLipila } from "./fake-lipila.ts";

const { chromium } = createRequire(import.meta.url)("playwright");
const DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgresql://pd:pd@localhost:5432/pd_test";
assert.match(new URL(DATABASE_URL).pathname, /test/, "TEST_DATABASE_URL must be a test database");
const PORT = 3100, BASE = `http://localhost:${PORT}`, shots = process.env.E2E_SHOTS ?? "test-results";
mkdirSync(shots, { recursive: true });

const gw = await new FakeLipila().start();
const secret = randomBytes(32).toString("base64");
const env = { ...process.env, DATABASE_URL, SITE_URL: BASE, LIPILA_API_KEY: "test-key", LIPILA_ENV: "sandbox", LIPILA_BASE_URL: gw.url, LIPILA_WEBHOOK_SECRET: secret, CRON_SECRET: "e2e-cron-secret-0123456789", UPLOAD_DIR: `${shots}/uploads`, ADMIN_EMAIL: "e2e@example.com", ADMIN_NAME: "E2E", ADMIN_PASSWORD: "e2e-password-123" };
const db = new pg.Client(DATABASE_URL);
await db.connect();
await db.query("drop schema public cascade; create schema public; drop schema if exists drizzle cascade");
const run = (s) => execFileSync("npx", ["tsx", s], { env, stdio: "pipe" });
run("scripts/migrate.ts"); run("scripts/seed-demo.ts"); run("scripts/create-admin.ts");
const server = spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], { env, stdio: ["ignore", "pipe", "pipe"] });
let log = ""; server.stdout.on("data", (d) => (log += d)); server.stderr.on("data", (d) => (log += d));
for (let i = 0; ; i++) { try { if ((await fetch(BASE)).ok) break; } catch {} if (i > 100) throw new Error(log); await new Promise((r) => setTimeout(r, 200)); }

const browser = await chromium.launch();
const problems = [];
const watch = (page, who) => { page.on("pageerror", (e) => problems.push(`${who} ${page.url()}: ${e.message}`)); page.on("console", (m) => m.type() === "error" && !/status of (404|401|403)/.test(m.text()) && problems.push(`${who} ${page.url()}: ${m.text()}`)); };
const step = (t) => console.log("✓", t);
const shot = (page, n) => page.screenshot({ path: `${shots}/${n}.png`, fullPage: true });
const one = async (q, a) => (await db.query(q, a)).rows[0];
let page;
try {
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  page = await phone.newPage(); page.setDefaultTimeout(12_000); watch(page, "shop");
  await page.goto(BASE);
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: "Shop iPhones" }).click();
  await page.waitForURL("**/iphones");
  await page.getByRole("button", { name: /Filters/ }).click();
  const sheet = page.getByRole("dialog", { name: "Filters" });
  await sheet.getByRole("button", { name: "Used" }).click();
  await sheet.getByText("On offer").click();
  await page.waitForURL(/offers=1/);
  await sheet.getByRole("button", { name: "Show 2" }).click();
  assert.equal(await page.locator("article").count(), 2);
  step("mobile menu and combined filters");

  await page.goto(`${BASE}/products/iphone-15-pro-max`);
  await page.getByRole("button", { name: /^512GB/ }).click();
  await page.getByRole("button", { name: /^White Titanium/ }).click();
  assert.match(await page.locator("h1 ~ div").first().innerText(), /K25,500/);
  assert.match(decodeURIComponent(await page.getByRole("link", { name: /Ask About This iPhone/ }).getAttribute("href")), /260964790638.*iPhone 15 Pro Max, 512GB, White Titanium.*\/products\/iphone-15-pro-max/s);
  await page.getByRole("button", { name: "Add to Bag" }).first().click();
  await page.getByRole("link", { name: "View bag" }).click();
  await page.waitForURL("**/cart");
  await page.getByRole("button", { name: "One more" }).click();
  await page.getByText("K51,000").first().waitFor();
  await page.getByLabel("Options for iPhone 15 Pro Max").selectOption({ index: 0 });
  await page.getByText("K44,000").first().waitFor();
  await page.getByRole("button", { name: "One fewer" }).click();
  await page.getByText("K22,000").first().waitFor();
  await page.getByLabel("Collection or delivery to").selectOption("Lusaka");
  await page.getByText("K22,100").waitFor();
  await shot(page, "cart");
  step("variant price, quantity, variant change and delivery fee");

  await page.getByRole("link", { name: "Check Out" }).click();
  await page.waitForURL(/checkout\?province=Lusaka/);
  await page.getByRole("button", { name: /^Pay K22,100/ }).click();
  await page.getByText("Enter your full name").waitFor();
  await page.getByLabel("Full name").fill("Mutale Banda");
  await page.getByLabel("Phone number").fill("0977 123 456");
  await page.getByLabel("Delivery address").fill("Plot 12, Great East Road");
  await page.getByLabel("Town or city").fill("Lusaka");
  await page.getByLabel("Mobile money number").fill("0977123456");
  await page.getByText("MTN MoMo", { exact: true }).click();
  await page.getByRole("button", { name: /^Pay/ }).click();
  await page.getByText("That is not an MTN number").waitFor();
  assert.equal(await page.getByLabel("Full name").inputValue(), "Mutale Banda");
  assert.equal(gw.initiations.length, 0);
  await shot(page, "checkout");
  await page.getByText("Airtel Money", { exact: true }).click();
  await page.getByRole("button", { name: /^Pay/ }).click();
  await page.getByRole("heading", { name: "Approve the payment on your phone." }).waitFor();
  assert.deepEqual({ ...gw.initiations[0], referenceId: 0, narration: 0 }, { referenceId: 0, amount: 22100, narration: 0, accountNumber: "260977123456", currency: "ZMW" });
  await page.getByRole("link", { name: "Shopping bag, 0 items" }).waitFor();
  await shot(page, "order-waiting");
  step("checkout validation, then one payment request");

  gw.mode = "failed";
  await page.getByRole("heading", { name: "The payment did not go through." }).waitFor({ timeout: 20_000 });
  assert.match(await page.innerText("main"), /above the wallet.s limit/);
  await shot(page, "order-failed");
  gw.mode = "pending";
  await page.getByRole("button", { name: /^Pay K22,100/ }).click();
  await page.getByRole("heading", { name: "Approve the payment on your phone." }).waitFor();
  step("failed payment, then retry");

  // A signed webhook that claims success must not be believed while the gateway still says Pending.
  const hook = (body, bad) => { const ts = Math.floor(Date.now() / 1000), raw = JSON.stringify(body), id = `evt_${randomBytes(4).toString("hex")}`; return fetch(`${BASE}/api/webhooks/lipila`, { method: "POST", body: raw, headers: { "webhook-id": id, "webhook-timestamp": String(ts), "webhook-signature": `v1,${createHmac("sha256", Buffer.from(bad ? "AAAAAAAAAAAAAAAAAAAAAAAA" : secret, "base64")).update(`${id}.${ts}.${raw}`).digest("base64")}` } }); };
  const ref = gw.initiations[1].referenceId, status = async () => (await one("select status from orders limit 1")).status;
  assert.equal((await hook({ referenceId: ref, status: "Successful" }, true)).status, 401);
  assert.equal((await fetch(`${BASE}/api/webhooks/lipila`, { method: "POST", body: "{}" })).status, 400);
  assert.equal((await hook({ referenceId: ref, status: "Successful" })).status, 204);
  assert.equal(await status(), "payment_processing");
  gw.mode = "successful";
  assert.equal((await hook({ referenceId: ref, status: "Successful" })).status, 204);
  assert.equal(await status(), "paid");
  await page.getByRole("heading", { name: "Payment confirmed. Thank you." }).waitFor({ timeout: 20_000 });
  await shot(page, "order-paid");
  const { number } = await one("select number from orders limit 1");
  assert.match(number, /^PD-\d{4}-00001$/);
  step("webhooks are verified and paid is set only after a status check");

  await page.goto(`${BASE}/track`);
  await page.getByLabel("Order number").fill(number); await page.getByLabel("Phone number").fill("0966000000");
  await page.getByRole("button", { name: "Track Order" }).click();
  await page.getByText("We could not find an order").waitFor();
  await page.getByLabel("Order number").fill(number); await page.getByLabel("Phone number").fill("0977123456");
  await page.getByRole("button", { name: "Track Order" }).click();
  await page.getByRole("heading", { name: number }).waitFor();
  assert.doesNotMatch(await page.innerText("main"), /Great East Road/);
  await shot(page, "track");
  await page.goto(`${BASE}/account`);
  await page.getByRole("button", { name: "Create account" }).click();
  await page.getByLabel("Full name").fill("Mutale Banda"); await page.getByLabel("Phone number").fill("0977123456"); await page.getByLabel("Password").fill("a-good-password");
  await page.locator("form").getByRole("button", { name: "Create Account" }).click();
  await page.getByRole("heading", { name: "Hello, Mutale." }).waitFor();
  assert.doesNotMatch(await page.innerText("main"), new RegExp(number), "an unverified phone number must not reveal earlier orders");
  step("tracking and customer account");

  const desk = await browser.newContext({ viewport: { width: 1360, height: 900 } });
  page = await desk.newPage(); page.setDefaultTimeout(12_000); watch(page, "admin"); page.on("dialog", (d) => d.accept());
  await page.goto(`${BASE}/admin/orders`);
  assert.match(page.url(), /admin\/login/);
  await page.getByLabel("Email").fill("e2e@example.com"); await page.getByLabel("Password").fill("wrong-password-1");
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.getByText("do not match").waitFor();
  await page.getByLabel("Password").fill("e2e-password-123");
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.getByRole("heading", { name: "Overview" }).waitFor();
  await shot(page, "admin-overview");
  await page.getByRole("link", { name: number }).first().click();
  await page.getByRole("heading", { name: number }).waitFor();
  await page.getByRole("button", { name: "Mark as Processing Order" }).click();
  await page.getByRole("button", { name: "Mark as Out for Delivery" }).waitFor();
  await page.getByLabel("Internal note").fill("Customer called"); await page.getByRole("button", { name: "Add note" }).click();
  await page.getByText("Customer called", { exact: true }).nth(0).waitFor();
  await shot(page, "admin-order");
  step("admin sign-in, order status and note");

  await page.goto(`${BASE}/admin/products/new`);
  await page.getByLabel("iPhone model").selectOption("iphone-11");
  await page.getByRole("button", { name: "128GB" }).click(); await page.getByRole("button", { name: "Purple" }).click();
  await page.getByLabel("128GB price").fill("6,500"); await page.getByLabel("Stock of each").fill("3");
  await page.getByRole("button", { name: "Add 1 options" }).click();
  await page.locator('input[type=file]').setInputFiles({ name: "p.png", mimeType: "image/png", buffer: await sharp({ create: { width: 900, height: 1100, channels: 3, background: "#d1cdda" } }).png().toBuffer() });
  await page.getByText("Main photo").waitFor();
  await shot(page, "admin-product");
  await page.getByRole("button", { name: "Save product" }).click();
  await page.getByText("Product added.").waitFor();
  await page.goto(`${BASE}/products/iphone-11`);
  await page.getByText("K6,500").first().waitFor();
  const img = page.getByRole("button", { name: "Enlarge image" }).locator("img");
  await img.evaluate((i) => i.decode()); assert.ok(await img.evaluate((i) => i.naturalWidth > 0));
  const { id: pid } = await one("select id from products where slug='iphone-11'");
  await page.goto(`${BASE}/admin/products/${pid}`);
  await db.query("update product_variants set stock = 2 where product_id=$1", [pid]); // a sale while the editor is open
  await page.getByLabel("Stock", { exact: true }).fill("5"); await page.getByLabel("Offer price (K)").fill("6000");
  await page.getByRole("button", { name: "Save product" }).click();
  await page.waitForFunction(() => document.querySelector('input[inputmode="numeric"]') && [...document.querySelectorAll("label")].find((l) => l.textContent === "Stock")?.querySelector("input")?.value === "4");
  assert.deepEqual(await one("select stock, promo_price from product_variants where product_id=$1", [pid]), { stock: 4, promo_price: 600000 });
  step("add a product with a photo; concurrent sale is not overwritten");

  await page.goto(`${BASE}/admin/settings`);
  await page.getByLabel("Fee for Copperbelt in Kwacha").fill("250"); await page.getByRole("button", { name: "Save fees" }).click();
  await page.getByText("Delivery fees saved.").waitFor();
  assert.equal((await one("select fee from delivery_zones where province='Copperbelt'")).fee, 25000);
  await page.goto(`${BASE}/admin/homepage`);
  await page.getByLabel("Headline").first().fill("Fresh iPhones, just landed."); await page.getByRole("button", { name: "Save" }).first().click();
  await page.getByText("Saved.").first().waitFor();
  for (const p of ["products", "payments", "customers", "settings", "homepage", "orders"]) { await page.goto(`${BASE}/admin/${p}`); await page.waitForLoadState("load"); await shot(page, `admin-${p}`); }
  await page.goto(BASE); await page.getByRole("heading", { name: "Fresh iPhones, just landed." }).waitFor();
  await page.goto(`${BASE}/admin/products`); await page.getByRole("button", { name: "Remove sample data" }).click();
  await page.getByText("Sample products are visible").waitFor({ state: "detached" });
  assert.equal((await one("select count(*)::int n from products")).n, 1);
  assert.equal((await one("select count(*)::int n from order_items")).n, 1);
  step("settings, homepage, sample removal keeps past orders");

  const code = async (p, o) => (await fetch(BASE + p, { redirect: "manual", ...o })).status;
  assert.equal(await code("/admin/products", { headers: { cookie: "pd_admin=forged" } }), 307);
  assert.equal(await code("/api/admin/upload", { method: "POST" }), 401);
  assert.equal(await code("/api/cron/reconcile"), 401);
  assert.equal(await code("/api/cron/reconcile", { headers: { authorization: `Bearer ${env.CRON_SECRET}` } }), 200);
  assert.equal(await code("/order/nope"), 404); assert.equal(await code("/api/orders/nope/status"), 404);
  assert.equal(await code("/products/nope"), 404); assert.equal(await code("/iphones/nope"), 404); assert.equal(await code("/nope"), 404);
  assert.equal(await code("/media/..%2F..%2Fpackage.json"), 404);
  const cookies = await desk.cookies(), session = cookies.find((c) => c.name === "pd_admin");
  assert.equal(await code("/api/admin/upload", { method: "POST", headers: { cookie: `pd_admin=${session.value}`, origin: "https://evil.example" } }), 403);
  assert.ok(session.httpOnly && session.sameSite === "Lax");
  assert.match(await (await fetch(`${BASE}/sitemap.xml`)).text(), /products\/iphone-11/);
  assert.equal(await code("/opengraph-image"), 200);
  const html = await (await fetch(`${BASE}/products/iphone-11`)).text();
  assert.match(html, /"@type":"Product".*"price":"6000.00"/); assert.doesNotMatch(html, /test-key/);
  step("access control, 404s, sitemap and structured data");
  assert.deepEqual(problems, []);
  console.log("\nAll journeys passed.");
} catch (e) {
  await page?.screenshot({ path: `${shots}/failure.png` }).catch(() => {});
  console.error("\nFAILED at", page?.url(), "\n", e, "\n", problems, "\n", log.slice(-2500));
  process.exitCode = 1;
} finally { await browser.close(); server.kill(); await db.end(); await gw.stop(); }
