# Checkout with Express

A one-product shop that takes a 4.20 USDC payment through Kovra Pay hosted checkout and marks the order paid when the `payment.settled` webhook arrives.

## Run it

```bash
cp .env.example .env          # then paste your test keys
npm install
npm start                     # http://localhost:3000
```

In a second terminal, forward webhooks to your machine:

```bash
npm run webhooks
```

Copy the `whsec_…` secret it prints into `.env`, restart `npm start`, and click **Pay with Kovra**. In test mode, checkout shows a **Pay with test wallet** button.

## What to look at

- `POST /checkout` creates the payment with an idempotency key.
- `POST /webhooks/kovra` verifies the signature against the **raw** body before trusting the event.
- Orders are fulfilled on the webhook, never on the redirect.

Guide: [Accept a payment](../../docs/payments/checkout.md)
