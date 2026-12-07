# Kovra Pay API reference

The Kovra Pay API is a REST API with JSON request and response bodies. A machine-readable OpenAPI 3.1 spec is in the repository at [`api/openapi.yaml`](https://github.com/Khushalseth / kovra_labs/blob/main/api/openapi.yaml).

**Base URL:** `https://api.pay.kovra.network/v1`

## Authentication

Send your secret key as a bearer token:

```bash
curl https://api.pay.kovra.network/v1/balance \
  -H "Authorization: Bearer sk_test_51Nq…"
```

Test keys (`sk_test_`) operate on devnet; live keys (`sk_live_`) on mainnet.

## Conventions

- **Amounts** are decimal strings, such as `"4.20"`. Never floats.
- **Timestamps** are Unix seconds.
- **IDs** are prefixed by object type: `pay_`, `re_`, `plink_`, `inv_`, `sub_`, `po_`, `evt_`, `we_`.
- **Idempotency:** send `Idempotency-Key: <unique string>` on any `POST`. Repeating a request with the same key within 24 hours returns the original response.
- **Pagination:** list endpoints accept `limit` (1 to 100, default 20) and `starting_after` (an object ID). Responses include `has_more`.
- **Metadata:** most objects accept up to 20 `metadata` key-value pairs (keys up to 40 characters, values up to 500).

## Payments

### Create a payment

`POST /payments`

| Parameter | Type | Required | Description |
|---|---|---|---|
| `amount` | string | Yes | Amount in `currency` units, e.g. `"4.20"` |
| `currency` | string | Yes | `USDC`, `USDT`, `EURC` or `KOV` |
| `description` | string | | Shown on checkout and the receipt |
| `success_url` | string | | Where to send the customer after paying |
| `cancel_url` | string | | Where to send the customer if they cancel |
| `customer_email` | string | | Prefills checkout and receives the receipt |
| `expires_in` | integer | | Seconds until expiry. Default 1800, max 86400 |
| `escrow` | object | | `{ release_after_days, arbiter }`. See [escrow](refunds-and-disputes.md#escrow) |
| `sponsor_fees` | boolean | | Default `true`. Pay the network fee for the customer |
| `metadata` | object | | Your own key-value data |

**Response:** a [payment object](#the-payment-object).

```json
{
  "id": "pay_8sK2pQ",
  "object": "payment",
  "status": "requires_payment",
  "amount": "4.20",
  "currency": "USDC",
  "description": "Order 4821",
  "checkout_url": "https://pay.kovra.network/c/pay_8sK2pQ",
  "intent_address": "8sK2pQwz4vY1mR7tN3cX9bJ5hL2fD6aG8eU4kS1nP9q",
  "expires_at": 1765096964,
  "signature": null,
  "metadata": { "orderId": "4821" },
  "livemode": false,
  "created": 1765095164
}
```

### Retrieve a payment

`GET /payments/{id}`

### List payments

`GET /payments?status=settled&created[gte]=1764547200&limit=50`

### Cancel a payment

`POST /payments/{id}/cancel`. Only possible while `status` is `requires_payment`.

### The payment object

| Field | Type | Description |
|---|---|---|
| `id` | string | Unique ID |
| `status` | string | `requires_payment`, `processing`, `settled`, `expired`, `canceled`, `refunded`, `partially_refunded` |
| `amount`, `currency` | string | What the customer pays |
| `amount_refunded` | string | Total refunded so far |
| `checkout_url` | string | Hosted checkout page |
| `intent_address` | string | On-chain payment intent account |
| `payer` | string | Paying wallet, once known |
| `signature` | string | Settling transaction signature |
| `slot` | integer | Slot the payment was finalized in |
| `fee` | object | `{ amount, currency }` charged by Kovra Pay |

## Refunds

`POST /refunds`

| Parameter | Type | Required | Description |
|---|---|---|---|
| `payment` | string | Yes | Payment ID |
| `amount` | string | | Defaults to the full remaining amount |
| `reason` | string | | `requested_by_customer`, `duplicate`, `missing_item`, `other` |

`GET /refunds/{id}`, `GET /refunds?payment=pay_…`

## Payment links

`POST /payment_links`: `name`, `amount` (optional for customer-chosen amounts), `currency`, `max_payments`, `expires_at`, `collect`, `metadata`.

`GET /payment_links/{id}`, `POST /payment_links/{id}/deactivate`

## Invoices

`POST /invoices`: `customer`, `currency`, `due_date`, `line_items[]`, `memo`.

`POST /invoices/{id}/send`, `POST /invoices/{id}/void`, `GET /invoices/{id}`

## Subscriptions

`POST /plans`: `name`, `amount`, `currency`, `interval`, `interval_count`, `trial_days`.

`POST /checkout/sessions` with `mode: "subscription"` and `plan`.

`GET /subscriptions/{id}`, `POST /subscriptions/{id}` (update), `POST /subscriptions/{id}/cancel`, `POST /subscriptions/{id}/usage`

## Payouts

`POST /payouts`

| Parameter | Type | Required | Description |
|---|---|---|---|
| `amount` | string | Yes | |
| `currency` | string | Yes | Currency to debit from your balance |
| `destination` | object | Yes | `{ type: "wallet", address }` or `{ type: "bank_account", id }` |
| `description` | string | | Appears on bank statements where supported |

`GET /payouts/{id}`, `GET /payouts/{id}/items`

## Balance

`GET /balance` returns `available` and `pending` arrays of `{ currency, amount }`.

## Webhook endpoints

`POST /webhook_endpoints`: `url`, `events[]`. Returns `secret` once.

`GET /webhook_endpoints`, `DELETE /webhook_endpoints/{id}`

## Events

`GET /events?type=payment.settled` lists events from the last 30 days. Useful for backfilling if your endpoint was down.

## Errors

Errors return a non-2xx status and a JSON body:

```json
{
  "error": {
    "type": "invalid_request_error",
    "code": "amount_too_small",
    "message": "Amount must be at least 0.01 USDC.",
    "param": "amount"
  }
}
```

| HTTP | `type` | Meaning |
|---|---|---|
| 400 | `invalid_request_error` | A parameter is missing or invalid |
| 401 | `authentication_error` | Missing or wrong API key |
| 403 | `permission_error` | The key can't do this (e.g. restricted key) |
| 404 | `invalid_request_error` | Object not found |
| 409 | `idempotency_error` | Same idempotency key, different parameters |
| 429 | `rate_limit_error` | Too many requests |
| 5xx | `api_error` | Something went wrong on our side; safe to retry with the same idempotency key |

## Rate limits

| Mode | Limit |
|---|---|
| Live | 100 requests per second per account |
| Test | 25 requests per second per account |

Responses include `Kovra-RateLimit-Remaining` and `Kovra-RateLimit-Reset` headers.

## Versioning

The API version is fixed per account when you make your first request. Override it per request with `Kovra-Version: 2026-09-01`. Breaking changes only ship in new versions, listed in the [Changelog](../resources/changelog.md).
