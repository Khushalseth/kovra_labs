# SVM runtime

Kovra executes transactions with the Solana Virtual Machine (SVM). The runtime is a fork of the Agave validator's execution layer, kept in sync with upstream releases, plus a small set of native payment programs.

## Parallel execution

Every transaction lists the accounts it will read and write. The scheduler uses those lists to find transactions that don't conflict and runs them on separate threads. Two customers paying two different merchants run in parallel; two customers paying the same merchant are serialized only for the moment their writes overlap.

Kovra's scheduler adds one rule: **payment-lane transactions are scheduled first** within their reserved share of block compute. See [Fees and payment lanes](fees.md).

## Compatibility

| Feature | Status |
|---|---|
| SBF bytecode, BPF loader v3 and v4 | Supported |
| Anchor 0.29 to 0.31 | Supported |
| SPL Token, Token-2022 and extensions | Supported |
| Associated Token Account program | Supported |
| Address lookup tables | Supported |
| Compute budget instructions | Supported |
| Syscalls (secp256k1, ed25519, poseidon, alt_bn128) | Supported |
| Durable nonces | Supported |

The full matrix, and the short list of differences, is in [Compatibility](../solana/compatibility.md).

## Compute limits

| Limit | Value |
|---|---|
| Per transaction | 1,400,000 CU |
| Per block | 96,000,000 CU |
| Per writable account per block | 24,000,000 CU |
| Payment lane share | 28,800,000 CU (30%) |

## Native payment programs

These programs are part of the runtime, upgraded only through validator software releases, and audited with consensus.

### Kovra Pay program

Records **payment intents** and **receipts**. A payment intent fixes the amount, currency, recipient and expiry. Paying it transfers tokens and writes a receipt account in the same instruction, so a merchant can prove on chain exactly which order was paid. Kovra Pay (the gateway) uses this program, but any app can.

### Escrow program

Holds tokens in a program-owned account until one of three things happens: the payer **releases** them, the payee **refunds** them, or a named **arbiter** rules. Timeouts can auto-release or auto-refund. Used by marketplaces and by [Kovra Pay disputes](../payments/refunds-and-disputes.md).

### Stream program

Two modes:

- **Allowance.** A customer approves a capped amount per period (for example, at most 24 USDC every 30 days). The merchant can pull up to that cap once per period. Used for [subscriptions](../payments/subscriptions.md).
- **Stream.** Tokens flow per second from payer to payee and can be withdrawn at any time. Used for payroll and metered usage.

### Agent program

Lets an owner delegate spending to another key under a **policy**: per-transaction caps, daily caps, allowed recipients, allowed programs and an expiry. The runtime checks the policy before any transfer signed by the delegate. See [Agent wallets and policies](../agents/agent-wallets.md).

### Fee Sponsor program

Lets one account pay transaction fees for another. A merchant can sponsor fees for its customers, or a wallet can sponsor fees for its users, up to a budget. See [fee sponsorship](fees.md#fee-sponsorship).

## Upgrades

Runtime changes ship as **feature gates**, exactly as on Solana. A feature is activated at an epoch boundary once 95% of stake runs software that supports it. The list of active and pending features is available from `kovra feature status`.
