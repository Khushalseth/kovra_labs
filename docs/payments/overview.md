# Payments overview

Kovra Pay is a payment gateway on top of the Kovra network. It handles the parts of accepting payments that aren't about the blockchain: checkout pages, customer emails, retries, refunds, reconciliation, webhooks and bank payouts. Settlement itself happens on chain, through the native [Kovra Pay program](../architecture/runtime.md#kovra-pay-program).

## What you can build

| Product | Use it when |
|---|---|
| [Hosted checkout](checkout.md) | You sell online and want a ready-made payment page |
| [Payment links and invoices](payment-links.md) | You want to get paid without writing code |
| [Subscriptions](subscriptions.md) | You charge on a schedule |
| [Refunds and disputes](refunds-and-disputes.md) | You need to return money or hold it in escrow |
| [Payouts](payouts.md) | You need to send money to wallets or bank accounts |

## How money moves

1. A customer pays into a **payment intent** created for your account.
2. The Kovra Pay program transfers the funds to your **settlement wallet** and writes a receipt, in the same transaction.
3. Kovra Pay deducts its 0.4% fee by a separate on-chain transfer at the end of each day, itemised in your dashboard. You can also choose per-payment fee deduction.
4. Funds in your settlement wallet are yours. Spend them, hold them, or set up automatic [payouts](payouts.md) to a bank.

By default the settlement wallet is **non-custodial**: you hold its keys, or they're held in a multisig you control. Kovra Labs can't move your funds.

## Supported currencies

| Accept | Notes |
|---|---|
| USDC | Most common; recommended default |
| USDT | |
| EURC | Euro-denominated stablecoin |
| KOV | Converted to USDC at payment time if you turn on auto-convert |
| Card | Through on-ramp partners embedded in checkout; you receive USDC |

## Test mode and live mode

Every account has two sets of API keys:

| Key | Prefix | Cluster |
|---|---|---|
| Test secret key | `sk_test_` | Devnet |
| Test publishable key | `pk_test_` | Devnet |
| Live secret key | `sk_live_` | Mainnet |
| Live publishable key | `pk_live_` | Mainnet |

Test mode uses devnet USDC from the faucet. Objects created in test mode never appear in live mode. Switching to live is a matter of changing the key.

> [!WARNING]
> Secret keys can create refunds and payouts. Keep them on your server, never in a browser or mobile app. Use publishable keys on the client.

## Getting your keys

1. Sign in to the dashboard at `https://dashboard.pay.kovra.network`.
2. Open **Developers → API keys**.
3. Copy the test secret key into your server's environment as `KOVRA_SECRET_KEY`.

## Next

Take your first test payment with [Accept a payment](checkout.md).
