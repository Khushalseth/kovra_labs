# Webhooks

Kovra Pay sends an HTTP `POST` to your server whenever something happens to an object in your account. Webhooks are how you find out that a payment settled, a subscription renewed or a payout arrived.

## Register an endpoint

In the dashboard under **Developers → Webhooks**, or with the API:

```ts
const endpoint = await pay.webhookEndpoints.create({
  url: "https://shop.example/webhooks/kovra",
  events: ["payment.settled", "refund.settled", "subscription.*"],
});

console.log(endpoint.secret); // whsec_… — store this; it's shown once
```

## Event format

```json
{
  "id": "evt_3Lq8yXr2",
  "type": "payment.settled",
  "created": 1765095164,
  "livemode": false,
  "data": {
    "id": "pay_8sK2pQ",
    "object": "payment",
    "status": "settled",
    "amount": "4.20",
    "currency": "USDC",
    "signature": "5Xq9tRb2nW4kH7cJ1mQ8vZ3yP6sD2fG9aL5tE8uR1xB4mP2vLk",
    "slot": 61204918,
    "metadata": { "orderId": "4821" }
  }
}
```

## Verify the signature

Every request has a `Kovra-Signature` header:

```text
Kovra-Signature: t=1765095164,v1=4f1c2e…a9b3
```

`v1` is an HMAC-SHA256 of `t + "." + raw_body`, keyed with your endpoint secret. Reject requests where the signature doesn't match or `t` is more than 5 minutes old.

The SDKs do this for you:

```ts
const event = pay.webhooks.verify(rawBody, signatureHeader, process.env.KOVRA_WEBHOOK_SECRET!);
```

If you verify manually, compare with a constant-time function:

```ts
import { createHmac, timingSafeEqual } from "node:crypto";

function verify(raw: Buffer, header: string, secret: string) {
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=")));
  const expected = createHmac("sha256", secret).update(`${parts.t}.${raw}`).digest("hex");
  const ok = timingSafeEqual(Buffer.from(expected), Buffer.from(parts.v1));
  const fresh = Math.abs(Date.now() / 1000 - Number(parts.t)) < 300;
  if (!ok || !fresh) throw new Error("invalid signature");
}
```

> [!IMPORTANT]
> Verify against the **raw** request body. If your framework parses JSON first, the bytes change and the signature won't match.

## Respond quickly

Return a `2xx` within 10 seconds. Do slow work (sending emails, generating PDFs) in a background job after responding.

## Retries

If your endpoint doesn't return `2xx`, Kovra Pay retries with exponential backoff for up to **72 hours**: after 1 minute, 5 minutes, 30 minutes, 2 hours, then every 6 hours. Events for the same object are delivered in order; a later event waits until the earlier one succeeds.

After 72 hours of failures, the endpoint is disabled and you get an email.

## Handle duplicates

Rarely, an event can be delivered more than once. Use `event.id` to make your handler idempotent:

```ts
if (await db.processedEvents.has(event.id)) return res.sendStatus(200);
```

## Event types

| Event | Description |
|---|---|
| `payment.created` | A payment was created |
| `payment.processing` | The customer submitted a transaction |
| `payment.settled` | The payment is final on chain |
| `payment.expired` | The payment wasn't completed in time |
| `payment.canceled` | You canceled the payment |
| `refund.created`, `refund.settled`, `refund.failed` | Refund lifecycle |
| `subscription.created`, `subscription.charged`, `subscription.charge_failed`, `subscription.canceled`, `subscription.revoked` | Subscription lifecycle |
| `invoice.sent`, `invoice.paid`, `invoice.overdue` | Invoice lifecycle |
| `escrow.released`, `escrow.disputed`, `escrow.ruled` | Escrow lifecycle |
| `payout.created`, `payout.paid`, `payout.failed` | Payout lifecycle |

## Test locally

```bash
kovra pay listen --forward-to http://localhost:3000/webhooks/kovra
kovra pay trigger payment.settled
```

`listen` prints a temporary webhook secret to use while testing.
