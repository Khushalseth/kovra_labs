# Refunds and disputes

Payments on Kovra are final. Once a block is finalized, nobody can pull money back out of your wallet without your signature. This protects merchants from fraudulent chargebacks. It also means customers need another way to get money back when something goes wrong, so Kovra Pay offers refunds and, for marketplaces, escrow with disputes.

## Refunds

A refund is a new payment from you to the customer, linked to the original.

```ts
// Full refund
await pay.refunds.create({ payment: "pay_8sK2pQ" });

// Partial refund
await pay.refunds.create({ payment: "pay_8sK2pQ", amount: "1.20", reason: "missing_item" });
```

The refund is sent to the wallet that paid. If the customer paid by card through an on-ramp, the refund goes back to their card through the on-ramp partner, which usually takes 5 to 10 business days.

Kovra Pay returns its 0.4% fee on refunded amounts. Network fees for the refund transaction are covered by Kovra Pay.

| Refund status | Meaning |
|---|---|
| `pending` | Created; waiting for your settlement wallet to sign (multisig accounts) |
| `settled` | Final on chain |
| `failed` | Couldn't be sent, for example because of insufficient balance |

> [!TIP]
> If your settlement wallet is a multisig, refunds need approval like any other outgoing payment. You can set an auto-approve rule for refunds under a threshold in **Settings → Refunds**.

## Escrow

Escrow holds funds in an on-chain account owned by the [Escrow program](../architecture/runtime.md#escrow-program) until delivery is confirmed. It's designed for marketplaces, freelance platforms and high-value orders.

```ts
const payment = await pay.payments.create({
  amount: "640.00",
  currency: "USDC",
  escrow: {
    releaseAfterDays: 14,     // auto-release to the seller if nobody disputes
    arbiter: "kovra_pay",     // or the address of your own arbiter
  },
  transferTo: "acct_seller_4Fq…", // connected seller account
});
```

The money moves when one of these happens:

| Action | Who | Result |
|---|---|---|
| `release` | Buyer, or automatically after the timeout | Funds go to the seller |
| `refund` | Seller | Funds go back to the buyer |
| `dispute` | Buyer, before the timeout | Funds stay locked until the arbiter rules |

## Disputes

When a buyer opens a dispute on an escrowed payment:

1. Both parties have 5 days to submit evidence (messages, tracking numbers, photos) through the dashboard or the API.
2. The arbiter reviews and rules: release to the seller, refund to the buyer, or split.
3. The ruling is executed on chain by the Escrow program. Neither party can override it.

If you set `arbiter: "kovra_pay"`, Kovra Labs' disputes team acts as arbiter, free for escrow-backed payments. Platforms can name their own arbiter address instead and run disputes themselves.

Disputes aren't available on non-escrow payments, because there's nothing to hold. For those, refunds are the customer remedy.
