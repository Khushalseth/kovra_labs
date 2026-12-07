# Fees and payment lanes

Kovra is designed so that paying for a coffee costs the same on a quiet Sunday as during the busiest token launch of the year. This page explains how.

## Fee summary

| Fee | Amount | Paid in |
|---|---|---|
| Base fee, per signature | 0.0001 USD | KOV or an accepted stablecoin |
| Priority fee (general lane only) | Optional, per compute unit | KOV |
| Account rent deposit | ~0.002 KOV per token account | KOV, refundable when closed |

The base fee is set in US dollars and converted at a price averaged over the last 10 minutes from the Sextant oracle network. If KOV doubles in price, the fee in KOV halves. Merchants can quote prices without worrying about the gas token.

## Two lanes

Each block's compute budget is split:

- **Payment lane, 30% of compute.** Accepts transactions whose instructions are all on an allow-list: System and Token transfers, Associated Token Account creation, Memo, and the native Kovra Pay, Escrow, Stream, Agent and Fee Sponsor programs. These pay only the base fee. **Priority fees are ignored in this lane**; ordering is first come, first served.
- **General lane, 70% of compute.** Everything else, including DeFi, NFT mints and custom programs. It uses local fee markets like Solana: if many transactions want to write to the same account, only they pay more.

If the payment lane isn't full, the general lane can use the unused space in that block. The reverse doesn't apply: general-lane load never pushes payment-lane transactions out.

### Why not just one market?

In a single fee market, anyone can outbid a payment. During a hot mint on Solana, for example, a simple transfer sometimes needs a priority fee to land quickly. For payments that's unacceptable: a cashier can't tell a customer to try again in a minute. Reserving capacity at a fixed price is the same trade-off card networks make. Payments get predictable cost and latency; speculative traffic gets the rest.

### Lane capacity in numbers

A USDC transfer costs about 4,500 compute units with signature verification. The payment lane fits roughly 6,400 transfers per block, or **16,000 per second**. Mainnet's busiest hour in 2026 peaked at 5,900 payment-lane transactions per second.

## Paying fees in stablecoins

Any transaction can set a fee currency. Accepted today: **USDC, USDT, EURC**.

```ts
await kovra.pay({ from, to, amount: "10", currency: "USDC", feeCurrency: "USDC" });
```

Validators receive the fee in KOV. The runtime converts it at the oracle price through the Fee Sponsor program's pooled liquidity, so no external swap is involved.

## Fee sponsorship

A merchant, wallet or app can pay fees on behalf of users. Create a sponsor account with a budget and rules:

```ts
const sponsor = await kovra.sponsors.create({
  owner: merchant,
  budget: "50 USDC",
  perUserDailyLimit: 20,          // transactions
  allowPrograms: ["KvPay1111111111111111111111111111111111111"],
});
```

Then add the sponsor to transactions you build for customers. Kovra Pay sponsors checkout fees for every merchant by default and includes the cost in its 0.4%.

## Where fees go

| Share | Destination |
|---|---|
| 40% | Burned |
| 50% | Block leader |
| 10% | Kovra community treasury, governed on chain |

Priority fees in the general lane go 100% to the leader, matching Solana.

## Estimating fees

```ts
const est = await kovra.fees.estimate(transaction);
// { lane: "payment", baseFeeUsd: "0.0001", baseFeeKov: "0.000083", priorityFee: "0" }
```

Or over RPC with the `kovra_estimateFee` method. See the [RPC reference](../solana/rpc-reference.md#kovra_estimatefee).
