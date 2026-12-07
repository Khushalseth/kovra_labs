# Payouts and settlement

When a payment settles, the money is already in your settlement wallet. Payouts move it somewhere else: another wallet, or a bank account in local currency.

## Your balance

```ts
const balance = await pay.balance.retrieve();
// { available: [{ currency: "USDC", amount: "18240.55" }], pending: [{ currency: "USDC", amount: "640.00" }] }
```

`pending` covers funds held in escrow. Everything else is `available` the moment it's final.

## Payouts to a wallet

Free and instant, at any time.

```ts
await pay.payouts.create({
  amount: "5000.00",
  currency: "USDC",
  destination: { type: "wallet", address: "Hb7Q…tR2m" },
});
```

## Payouts to a bank account

Kovra Pay converts stablecoins to local currency through licensed partners and sends a domestic transfer.

1. Add a bank account in **Settings → Payouts**. You'll be asked to verify your business (KYB) the first time.
2. Create a payout, or set an automatic schedule.

```ts
await pay.payouts.create({
  amount: "5000.00",
  currency: "USDC",
  destination: { type: "bank_account", id: "ba_9Lk…" },
});
```

| Region | Currency | Rail | Typical arrival |
|---|---|---|---|
| United States | USD | ACH, Fedwire | Same day (Fedwire), next day (ACH) |
| Eurozone | EUR | SEPA Instant | Minutes |
| United Kingdom | GBP | Faster Payments | Minutes |
| India | INR | IMPS | Minutes |
| Brazil | BRL | Pix | Seconds |
| Singapore | SGD | FAST | Minutes |
| United Arab Emirates | AED | IPP | Minutes |

The full list of 38 countries, with cut-off times, is in the dashboard under **Settings → Payouts → Coverage**.

**Fees:** $0.25 per bank payout, plus currency conversion at the mid-market rate + 0.3%.

## Automatic payouts

```ts
await pay.settings.update({
  payoutSchedule: { interval: "daily", time: "17:00", timezone: "Asia/Kolkata", keep: "500.00" },
});
```

`keep` leaves a float in your wallet for refunds.

## Payout statuses

| Status | Meaning |
|---|---|
| `pending` | Created; waiting for approval or the next schedule run |
| `in_transit` | Sent on chain or to the banking partner |
| `paid` | Arrived at the destination |
| `failed` | Rejected by the bank; funds returned to your balance |

## Reconciliation

Every payout object lists the payments it includes, and every payment includes the on-chain signature. Export a CSV from **Reports → Payout reconciliation**, or use `GET /v1/payouts/{id}/items`.
