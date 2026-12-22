# Payments (Lipila)

## Flow

1. Checkout validates the form on the server, checks stock and price again, and creates the order. Stock is held for `ORDER_HOLD_MINUTES`.
2. A payment row with a unique reference is saved **before** Lipila is contacted. The database allows one open payment per order, so a double tap cannot charge twice.
3. `POST /collections/mobile-money` is sent once. It is never repeated automatically.
4. The customer approves on their phone. The order page polls our server.
5. A webhook, the order page, the scheduled job or an administrator triggers `GET /collections/check-status`.
6. The order becomes **Paid** only if that status check says `Successful` with the exact amount and ZMW.

| Situation | Result |
| --- | --- |
| Lipila says Failed, or rejects the request | Customer sees why and can retry with a new reference |
| Timeout or 5xx when starting | "Being checked"; never re-sent, resolved by status checks |
| Nobody approves in time | Payment "Timed out", order cancelled, stock returned |
| Money arrives after that | Order becomes Paid and is flagged; stock is taken back if still available |
| Amount or currency differs | Not paid; flagged for a person |
| Two payments both succeed | Order flagged with the amount to refund |

Every exchange is stored in `payment_transactions` and shown under "Gateway log" on the order.

## What the adapter assumes

<!-- VERIFY -->
**Status: not yet confirmed against Lipila's official documentation or a real sandbox account.** The official documentation could not be opened from the build environment. The details below come from the published source of the community SDK [`@cozycodr/lipila`](https://www.npmjs.com/package/@cozycodr/lipila), which is not affiliated with Lipila.

| Item | Assumed value |
| --- | --- |
| Base URL | sandbox `https://api.lipila.dev`, production `https://blz.lipila.io` |
| Authentication | `x-api-key` header |
| Start a collection | `POST /api/v1/collections/mobile-money` with `referenceId`, `amount`, `narration`, `accountNumber` (260…), `currency` |
| Callback address | `callbackUrl` request header |
| Status | `GET /api/v1/collections/check-status?referenceId=…` |
| Statuses | `Pending`, `Successful`, `Failed` |
| Webhook signature | headers `webhook-id`, `webhook-timestamp`, `webhook-signature: v1,<base64>`; HMAC-SHA256 of `id.timestamp.body` with the base64 secret |

If one of these is wrong, only `src/services/payments/lipila.ts` changes. A wrong assumption fails safely: an unknown status or missing amount is never treated as paid.

## What is needed from Lipila

1. A sandbox account and API key, then an approved production account and key. They are separate.
2. The webhook secret for each environment.
3. Confirmation that both **Airtel Money** and **MTN MoMo** collections are enabled on the account.
4. Transaction fees and **limits per payment and per day**. This matters: many iPhones may cost more than one wallet payment allows. Enter the limit in Admin, Settings, Payments and larger orders are sent to WhatsApp.
5. How refunds are made. The dashboard records a refund; it does not send money.

## Sandbox checklist

Do all of this with real sandbox keys before setting `LIPILA_ENV=production`:

- [ ] Airtel payment approved: order becomes Paid, gateway reference is filled in
- [ ] MTN payment approved
- [ ] Payment declined: customer sees the reason and can retry
- [ ] Request ignored: order is cancelled after the hold time and stock returns
- [ ] Webhook arrives and is accepted (no "[webhook] refused" in the server log)
- [ ] Webhook secret removed: payment still becomes Paid through status checks

Then make one small real payment in production and refund it.

## Adding another provider

Implement `PaymentGateway` (`src/services/payments/types.ts`), return it from `getGateway()`, and add a webhook route like `src/app/api/webhooks/lipila/route.ts`.
