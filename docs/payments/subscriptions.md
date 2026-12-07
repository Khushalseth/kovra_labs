# Subscriptions

Subscriptions charge a customer on a schedule without asking them to approve every payment. On Kovra they're built on the [Stream program's](../architecture/runtime.md#stream-program) **allowance** mode: the customer approves a capped amount per period once, and Kovra Pay pulls each charge within that cap.

The cap is enforced on chain. A merchant, or Kovra Pay, can never take more than the customer approved, and the customer can revoke the allowance from their wallet at any time.

## Create a plan

```ts
const plan = await pay.plans.create({
  name: "Pro",
  amount: "24.00",
  currency: "USDC",
  interval: "month",        // "day" | "week" | "month" | "year"
  trialDays: 14,
});
```

## Subscribe a customer

Create a checkout session in subscription mode:

```ts
const session = await pay.checkout.create({
  mode: "subscription",
  plan: plan.id,
  customerEmail: "sam@fieldnote.example",
  successUrl: "https://fieldnote.example/welcome",
});
// redirect to session.url
```

On checkout, the customer's wallet shows exactly what they're approving:

```text
Allow Fieldnote Studio to charge up to 24.00 USDC every month.
First charge: December 21, 2026 (after a 14-day trial).
You can cancel at any time from your wallet.
```

## What happens each period

1. On the renewal date, Kovra Pay submits a pull from the allowance.
2. If the customer has enough balance, the charge settles and you receive `subscription.charged` plus a normal `payment.settled`.
3. If not, you receive `subscription.charge_failed`. Kovra Pay retries after 1, 3 and 5 days and emails the customer before each retry.
4. After the final failed retry, the subscription becomes `past_due` or `canceled`, depending on your settings.

## Changing plans

```ts
await pay.subscriptions.update(sub.id, { plan: "plan_team", proration: "now" });
```

If the new plan costs more than the approved cap, the customer has to approve a new allowance. Kovra Pay emails them a link automatically.

## Usage-based billing

For metered pricing, approve a cap that covers the maximum expected bill, then report usage:

```ts
await pay.subscriptions.reportUsage(sub.id, { quantity: 1_820, timestamp: Date.now() });
```

At the end of the period Kovra Pay charges `quantity × unit price`, up to the cap.

## Statuses

| Status | Meaning |
|---|---|
| `trialing` | In the free trial; allowance approved |
| `active` | Charging normally |
| `past_due` | Latest charge failed; retries in progress |
| `canceled` | Ended by you, the customer, or failed retries |
| `revoked` | Customer revoked the on-chain allowance |
