# Accept a payment

This guide adds hosted checkout to a web app. Your server creates a payment, the customer pays on the Kovra Pay checkout page, and your server fulfils the order when the `payment.settled` webhook arrives.

```text
Browser ──(1) Buy──► Your server ──(2) POST /payments──► Kovra Pay
   ▲                                                        │
   └──────(3) redirect to checkout_url ◄────────────────────┘
Customer pays ──► Kovra network finalizes (~0.8 s)
Kovra Pay ──(4) payment.settled webhook──► Your server ──► fulfil order
```

## 1. Install the SDK

```bash
npm install @kovra/pay
```

## 2. Create a payment on your server

```ts title="server.ts"
import express from "express";
import { KovraPay } from "@kovra/pay";

const pay = new KovraPay(process.env.KOVRA_SECRET_KEY!);
const app = express();

app.post("/checkout", express.json(), async (req, res) => {
  const order = await db.orders.create(req.body); // your own logic

  const payment = await pay.payments.create(
    {
      amount: order.total,             // "4.20" — always a string
      currency: "USDC",
      description: `Order ${order.id}`,
      successUrl: `https://shop.example/orders/${order.id}`,
      cancelUrl: "https://shop.example/cart",
      customerEmail: order.email,
      metadata: { orderId: order.id },
    },
    { idempotencyKey: `order-${order.id}` },
  );

  res.json({ url: payment.checkoutUrl });
});
```

Amounts are decimal strings to avoid floating-point errors. The idempotency key means a retried request can't create a second payment for the same order.

## 3. Redirect the customer

```ts title="client.ts"
const { url } = await fetch("/checkout", { method: "POST", body: JSON.stringify(cart) }).then((r) => r.json());
window.location.href = url;
```

The checkout page shows the amount, your business name and logo, and lets the customer pay with a connected wallet, by scanning a QR code with a mobile wallet, or by card through an on-ramp.

## 4. Fulfil on the webhook

Don't fulfil when the customer lands on `successUrl`. They can close the tab before that, or open it without paying. The webhook is the source of truth.

```ts title="webhooks.ts"
app.post("/webhooks/kovra", express.raw({ type: "application/json" }), async (req, res) => {
  let event;
  try {
    event = pay.webhooks.verify(req.body, req.header("Kovra-Signature")!, process.env.KOVRA_WEBHOOK_SECRET!);
  } catch {
    return res.status(400).send("Invalid signature");
  }

  if (event.type === "payment.settled") {
    const { orderId } = event.data.metadata;
    await db.orders.markPaid(orderId, event.data.signature);
  }

  res.sendStatus(200);
});
```

Register the endpoint in **Developers → Webhooks** in the dashboard, or with the API. Details in [Webhooks](webhooks.md).

## 5. Test it

1. Run your server with a `sk_test_` key.
2. Forward webhooks to your machine with the CLI:

```bash
kovra pay listen --forward-to http://localhost:3000/webhooks/kovra
```

3. Start a checkout and pay with a devnet wallet funded from the faucet, or use the **Pay with test wallet** button that appears on checkout in test mode.

You should see `payment.settled` arrive within a second of paying.

## Payment states

| Status | Meaning |
|---|---|
| `requires_payment` | Created, waiting for the customer |
| `processing` | Transaction submitted, not yet final |
| `settled` | Final on chain; funds are in your settlement wallet |
| `expired` | Not paid before `expiresAt` (default 30 minutes) |
| `canceled` | You canceled it before it was paid |
| `refunded`, `partially_refunded` | Some or all of the amount has been returned |

## Customising checkout

- **Branding:** set your logo, colour and business name under **Settings → Branding**.
- **Custom domain:** serve checkout from `pay.yourdomain.com` with a CNAME to `checkout.pay.kovra.network`.
- **Embedded checkout:** load `https://js.pay.kovra.network/v1` and mount checkout in an iframe on your own page, using your publishable key.

```html
<div id="kovra-checkout"></div>
<script src="https://js.pay.kovra.network/v1"></script>
<script>
  KovraCheckout.mount("#kovra-checkout", { clientSecret: "pay_8sK2pQ_secret_x7Yq…" });
</script>
```
