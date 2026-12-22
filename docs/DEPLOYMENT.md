# Deployment

## Environment variables

| Variable | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL. On Neon use the pooled connection string. |
| `SITE_URL` | yes | `https://your-domain`, no trailing slash. Secure cookies, callbacks and search engine indexing depend on `https`. |
| `LIPILA_ENV` | for payments | `sandbox` or `production` |
| `LIPILA_API_KEY` | for payments | Empty = checkout sends customers to WhatsApp |
| `LIPILA_WEBHOOK_SECRET` | recommended | Without it webhooks are refused and only status checks confirm payments |
| `LIPILA_BASE_URL` | no | Only if Lipila gives you a different address |
| `CRON_SECRET` | yes | `openssl rand -hex 32` |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | on Vercel | Product photos |
| `UPLOAD_DIR` | without Cloudinary | Folder on a persistent disk, included in backups |
| `ORDER_HOLD_MINUTES`, `DATABASE_POOL_MAX` | no | Defaults 30 and 5 |

Never commit real values.

## Which hosting?

| | Vercel + Neon + Cloudinary | Hostinger VPS or Node.js hosting |
| --- | --- | --- |
| For | No server to look after, quick to start | One bill, photos on your own disk, you may already have it |
| Against | Vercel's free plan is for non-commercial use, so budget for a paid plan | You look after updates and backups; PostgreSQL needs a VPS or an external database such as Neon |

Vercel is the simplest start. The code runs unchanged on both.

## Option A: Vercel

1. Create a Neon project in the region closest to your Vercel region. Copy the pooled connection string.
2. Create a Cloudinary account and copy the three keys.
3. Import this repository in Vercel and add the variables above.
4. From your computer, with `.env` pointing at the production database:

```bash
npm install
npm run db:migrate
npm run db:seed
npm run admin:create
```

5. Deploy and connect your domain.
6. **Scheduled checks.** `vercel.json` runs the job once a day, which every plan allows. Unpaid orders should be released sooner, so either change the schedule to `*/10 * * * *` on a paid plan, or have a free scheduler such as cron-job.org request `https://your-domain/api/cron/reconcile` every 10 minutes with the header `Authorization: Bearer <CRON_SECRET>`. A few are also checked each time someone orders.

## Option B: your own server

```bash
npm ci
npm run build
npm run db:migrate && npm run db:seed && npm run admin:create
npm start
```

Keep it running with systemd or PM2. In Nginx, pass the visitor's address or rate limits will treat everyone as one person:

```nginx
location / {
  proxy_pass http://127.0.0.1:3000;
  proxy_set_header Host $host;
  proxy_set_header X-Real-IP $remote_addr;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  proxy_set_header X-Forwarded-Proto $scheme;
  client_max_body_size 5m;
}
```

Add to cron: `*/10 * * * * cd /path/to/phonesdirect && npm run -s reconcile`

## Before you open

- [ ] Sample products removed (Admin, Products)
- [ ] Real products, prices, stock and photographs added
- [ ] Delivery fees, address, opening hours and collection details filled in
- [ ] Privacy policy, terms, returns and warranty text checked by a lawyer
- [ ] Sandbox checklist in [PAYMENTS.md](PAYMENTS.md) done, then live keys added
- [ ] "Ready to open?" in Admin, Settings is all green
- [ ] Database backups switched on
- [ ] Site added to Google Search Console and `/sitemap.xml` submitted

## Updating

`npm run db:migrate` before each deploy that changes `drizzle/`. After editing `src/db/schema.ts`, run `npm run db:generate` and commit the new file.
