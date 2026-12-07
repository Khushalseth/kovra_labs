# Introduction

Kovra is a layer 1 blockchain built for payments. It runs the Solana Virtual Machine, so programs and tools written for Solana work on Kovra without changes, and it adds what payments need at the protocol level: fixed low fees, sub-second finality, and native programs for escrow, refunds, subscriptions and spending limits.

On top of the network sits **Kovra Pay**, a payment gateway with hosted checkout, payment links, subscriptions, webhooks and bank payouts. You can use the chain directly, the gateway, or both.

## Who Kovra is for

- **Merchants and platforms** who want to accept stablecoins with card-like tooling, at a fraction of card pricing.
- **Developers** who already build on Solana and want cheaper, more predictable fees for payment flows.
- **Teams building AI agents** that need to pay for APIs, data or compute within limits a human sets.
- **Validators** who want to secure a network whose fee revenue comes from real commerce.

## What makes it different

| | Kovra | Typical general-purpose L1 |
|---|---|---|
| Fee for a token transfer | Fixed, about $0.0001 | Varies with congestion |
| Time to finality | About 0.8 s | Seconds to minutes |
| Pay fees in stablecoins | Yes, natively | Usually needs a relayer |
| Refunds, escrow, subscriptions | Native programs | Each app writes its own |
| Solana programs | Deploy unchanged | Rewrite required |

Two design choices drive most of this.

**Payment lanes.** A fixed share of every block is reserved for transfers and payment-program instructions. A popular NFT mint or a liquidation cascade can raise fees in the general lane, but it can't push a checkout payment out of the block or make it more expensive. See [Fees and payment lanes](../architecture/fees.md).

**Deterministic finality.** Kiln consensus finalizes a block after two voting rounds, about 0.8 seconds. After that, a payment can't be reorganised away. Merchants can ship goods on `finalized` without waiting for extra confirmations. See [Kiln consensus](../architecture/consensus.md).

## How the pieces fit

```text
 Your app ──► Kovra Pay API ──► Payment programs ──► SVM runtime ──► Kiln consensus
     │                                   ▲
     └──────── @kovra/sdk / web3.js ─────┘   (direct chain access)
```

- If you want card-style payments with a dashboard, start with [Kovra Pay](../payments/overview.md).
- If you want to build programs or move tokens directly, start with the [Quickstart](quickstart.md).
- If you're coming from Solana, read [Compatibility](../solana/compatibility.md) first. It's short.

## Status

Kovra mainnet has been live since January 14, 2026. The current network release is **v1.4.2**. Testnet runs the next release about two weeks ahead of mainnet. Release notes are in the [Changelog](../resources/changelog.md).

> [!NOTE]
> Kovra is a fictional network created for product demonstrations. The names, figures and endpoints in these docs are illustrative.
