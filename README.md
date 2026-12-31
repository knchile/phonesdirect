# Phones Direct

Online shop for Phones Direct (Zambia): iPhones and accessories, prices in Kwacha, mobile money checkout through **Lipila**, and an admin dashboard for staff.

- Set up and go live: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
- How payments work, and what must be checked before going live: [docs/PAYMENTS.md](docs/PAYMENTS.md)
- Day-to-day guide for staff: [docs/ADMIN-GUIDE.md](docs/ADMIN-GUIDE.md)

## Run it locally

Needs Node.js 22+ and PostgreSQL 15+.

```bash
npm install
cp .env.example .env        # set DATABASE_URL
npm run db:migrate
npm run db:seed:demo        # sample products, clearly labelled
npm run admin:create
npm run dev
```

The shop is at http://localhost:3000 and the dashboard at http://localhost:3000/admin.

## Commands

| Command | What it does |
| --- | --- |
| `npm run db:seed` | Categories, provinces, settings, banners. Safe on production; adds no products. |
| `npm run db:seed:demo` / `db:clear-demo` | Add or remove sample products. Refuses to run with `LIPILA_ENV=production`. |
| `npm run admin:create` | Create an administrator, or reset their password. |
| `npm run reconcile` | Check open payments and expire unpaid orders (for servers with cron). |
| `npm run typecheck`, `lint`, `test` | `test` wipes `TEST_DATABASE_URL` (default database `pd_test`). |
| `npm run build && npm run e2e` | Full customer and admin journey in Chromium. Also wipes `TEST_DATABASE_URL`. |

## Structure

```
src/db/                 schema (Drizzle) and connection
src/services/           business rules: orders, catalogue, cart, settings
src/services/payments/  PaymentGateway interface and the Lipila adapter
src/services/storage/   photo uploads (Cloudinary or local disk)
src/app/(shop)/         public pages
src/app/admin/          dashboard
src/app/actions/        server actions (validated and authorised)
src/app/api/            webhook, payment status, cron, upload
src/components/         UI
tests/                  unit, database and browser tests; fake-lipila.ts is test-only
```

Things worth knowing before changing code:

- Money is an integer number of ngwee. Use `formatK` and `parseKwacha`.
- Only `applyResult` in `src/services/orders.ts` can mark an order as paid, and only from a server-to-server status check.
- Stock is taken when an order is placed and returned when it expires, is cancelled, or is refunded with restocking. Every change is in `inventory_movements`.
- `order_items` is a copy. Editing or deleting a product never changes a past order.
- Every admin page, action and route calls `requireAdmin()` or `getAdmin()` itself. `proxy.ts` is only a convenience redirect.
