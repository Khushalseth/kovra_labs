# Core concepts

If you've used Solana, most of this page will be familiar. It's worth a skim anyway for the parts Kovra adds: payment lanes, fee currencies and native payment programs.

## Accounts

Everything on Kovra is stored in **accounts**. An account has an address (a 32-byte public key, written in base58), a balance in grains, an owner program, and some data.

- **Wallet accounts** hold KOV and are owned by the System Program.
- **Token accounts** hold a balance of a specific token such as USDC, and are owned by the Token Program.
- **Program accounts** hold executable code.
- **Data accounts** hold state for a program, like a subscription or an escrow.

Accounts must keep a minimum balance, called rent exemption, proportional to their size. A standard token account needs about 0.002 KOV.

## Programs

Programs are Kovra's smart contracts. They're stateless: all state lives in accounts that the program owns. Programs are written in Rust (often with the Anchor framework), compiled to SBF bytecode and run by the SVM.

Kovra ships several **native programs** that every app can use:

| Program | Address | What it does |
|---|---|---|
| Kovra Pay | `KvPay1111111111111111111111111111111111111` | Payment intents, receipts, merchant settlement |
| Escrow | `KvEscrow11111111111111111111111111111111111` | Hold funds until release, refund or dispute ruling |
| Stream | `KvStream1111111111111111111111111111111111` | Subscriptions and per-second payment streams |
| Agent | `KvAgent111111111111111111111111111111111111` | Spending policies for delegated wallets |
| Fee Sponsor | `KvSponsor11111111111111111111111111111111` | Lets one account pay fees for another |

## Transactions and instructions

A **transaction** contains one or more **instructions**, each calling a program. Transactions are atomic: all instructions succeed or the whole thing fails. A transaction declares up front every account it reads or writes, which is what lets the runtime execute non-overlapping transactions in parallel.

The size limit is 1,232 bytes, the same as Solana. Use address lookup tables for transactions that touch many accounts.

## Slots, blocks and epochs

- A **slot** is a 400 ms window in which one leader may produce a block.
- Each leader gets **4 consecutive slots**, then leadership rotates according to a stake-weighted schedule.
- An **epoch** is 432,000 slots, about 48 hours. Stake changes and rewards take effect at epoch boundaries.

## Commitment

When you query state or wait for a transaction, you choose a commitment level: `processed`, `confirmed` or `finalized`. On Kovra, `finalized` arrives about 0.8 seconds after submission. Use it for anything involving money. Details are in [Networks and endpoints](networks.md#commitment-levels).

## Fees

Every transaction pays a **base fee** of 0.0001 USD, converted to KOV at a 10-minute oracle price, or paid directly in an accepted stablecoin.

Transactions land in one of two lanes:

- The **payment lane** holds token transfers and native payment-program instructions. Its fee is fixed and never rises.
- The **general lane** holds everything else. It has local fee markets: if one account is congested, only transactions touching that account pay more.

See [Fees and payment lanes](../architecture/fees.md) for the full model.

## Keys and signatures

Kovra uses Ed25519 keys, exactly like Solana. A Solana keypair file works as a Kovra keypair and controls the same address. Be careful: **the same key on two chains means anyone who has it can spend on both.** Use separate keys for production on each network.
