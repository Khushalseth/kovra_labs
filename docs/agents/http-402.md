# Pay per request (HTTP 402)

This page describes how a server can charge per request, and how a client (usually an agent) pays, using HTTP's `402 Payment Required` status and Kovra for settlement. No accounts, API keys or monthly invoices are involved.

## The flow

```text
Client                                   Server
  │  GET /v1/forecast?city=Lisbon          │
  │ ─────────────────────────────────────► │
  │  402 Payment Required                  │
  │  Kovra-Price: amount=0.002; currency=USDC; recipient=KvWthr…; nonce=8fK2…; expires=1765095224
  │ ◄───────────────────────────────────── │
  │  (pays 0.002 USDC on Kovra with memo = nonce, ~0.8 s)
  │  GET /v1/forecast?city=Lisbon          │
  │  Kovra-Payment: signature=5Xq9…; nonce=8fK2…
  │ ─────────────────────────────────────► │
  │  (verifies the payment)                │
  │  200 OK  + data                        │
  │  Kovra-Receipt: 5Xq9…                  │
  │ ◄───────────────────────────────────── │
```

## Headers

### Kovra-Price (server → client)

| Field | Required | Description |
|---|---|---|
| `amount` | Yes | Decimal string |
| `currency` | Yes | `USDC`, `USDT`, `EURC` or `KOV` |
| `recipient` | Yes | Address to pay |
| `nonce` | Yes | Random, single-use, at least 16 bytes base58 |
| `expires` | Yes | Unix seconds; the price is valid until then |
| `description` | No | Human-readable, shown in logs and wallets |

The response body should also contain the same fields as JSON, for clients that don't parse headers:

```json
{ "error": "payment_required", "price": { "amount": "0.002", "currency": "USDC", "recipient": "KvWthr…", "nonce": "8fK2…", "expires": 1765095224 } }
```

### Kovra-Payment (client → server)

`signature=<tx signature>; nonce=<nonce>`

The payment transaction must transfer at least `amount` of `currency` to `recipient` and include a Memo instruction containing exactly the nonce.

## Client side

With `@kovra/agent`, it's one call:

```ts
import { payFetch } from "@kovra/agent";

const res = await payFetch("https://api.weatherline.dev/v1/forecast?city=Lisbon", {
  wallet: agentKeypair,
  maxPrice: "0.05 USDC",       // refuse anything pricier
  cluster: "mainnet",
});
```

`payFetch` makes the request, and if it gets a 402, checks the price against `maxPrice` and the wallet's [policy](agent-wallets.md), pays, and retries. It caches nothing between calls, so each paid request needs a new nonce.

## Server side

### With Express middleware

```ts
import express from "express";
import { requirePayment } from "@kovra/agent/server";

const app = express();

app.get(
  "/v1/forecast",
  requirePayment({ amount: "0.002", currency: "USDC", recipient: process.env.KOVRA_RECEIVE_ADDRESS! }),
  (req, res) => res.json(getForecast(req.query.city as string)),
);
```

The middleware issues nonces, stores them in memory (or Redis, with `store: redisStore(client)`), verifies payments over RPC at `finalized` commitment, and rejects reused nonces.

### Verifying by hand

If you're not using Node, verification is four checks:

1. Fetch the transaction with `getTransaction(signature, { commitment: "finalized" })`.
2. Confirm it contains a token transfer of at least `amount` to your `recipient` token account, in the right mint.
3. Confirm a Memo instruction equals the nonce you issued, and that the nonce hasn't been used before.
4. Confirm the nonce hasn't expired.

Mark the nonce used, then serve the response.

## Pricing tips

- Prices from $0.0005 upwards make economic sense. Below that, the network fee becomes a noticeable share.
- For chatty clients, sell **prepaid credit**: one 402 payment of $1.00 returns a short-lived token good for 500 calls.
- Return `Kovra-Receipt` on success so clients can log what they paid for.

## Security notes

- Nonces must be single-use and short-lived (we suggest 60 seconds).
- Always verify at `finalized`. It's only 0.8 seconds, and it rules out any rollback.
- Bind the nonce to the request (method, path and a hash of the body) if responses are expensive, so a payment for one request can't be replayed against another.
