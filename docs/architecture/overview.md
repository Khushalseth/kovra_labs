# Architecture overview

Kovra is built as five layers. Each one is open source and can be run, read and audited on its own. This page follows a single payment through all five, then links to the detailed page for each.

```text
┌─────────────────────────────────────────────────────────────┐
│  Kovra Pay          checkout · links · subscriptions · payouts │  off-chain service + API
├─────────────────────────────────────────────────────────────┤
│  Payment programs   escrow · streams · agent policies · fees  │  native on-chain programs
├─────────────────────────────────────────────────────────────┤
│  SVM runtime        parallel execution, Solana-compatible     │  executes transactions
├─────────────────────────────────────────────────────────────┤
│  Kiln consensus     400 ms slots, finality in ~0.8 s          │  orders and finalizes blocks
├─────────────────────────────────────────────────────────────┤
│  Spark networking   QUIC ingress, erasure-coded propagation   │  moves data between nodes
└─────────────────────────────────────────────────────────────┘
```

## The life of a payment

Say a customer pays 4.20 USDC at a coffee shop that uses Kovra Pay.

**1. Checkout builds the transaction (t = 0).** The customer's wallet receives a transaction from Kovra Pay containing one instruction to the Kovra Pay program: pay intent `pay_8sK2…` 4.20 USDC to the merchant's settlement account. The wallet shows the amount and the merchant name, and the customer signs.

**2. Spark delivers it to the leader (~40 ms).** The wallet sends the signed transaction over QUIC to the RPC node, which forwards it to the current leader and the next two. Because it only touches token accounts and a payment program, it's tagged for the **payment lane**. Stake-weighted QoS means RPC nodes run by staked validators get reserved bandwidth, so the transaction isn't dropped during a traffic spike.

**3. The leader includes it in a block (~150 ms).** The leader's scheduler fills 30% of each block's compute budget from the payment lane first. The SVM runtime executes the transaction in parallel with others that touch different accounts. The fee, $0.0001 in KOV, is deducted.

**4. Kiln votes on it (~400 ms).** Validators replay the block and send their first-round votes. Once two-thirds of stake has voted, the block is `confirmed`.

**5. Kiln finalizes it (~800 ms).** In the second round, validators commit to the block. With two-thirds of stake committed, the block is `finalized`. Nobody can now revert the payment without a third of all stake being slashed.

**6. Kovra Pay sends the webhook (~900 ms).** Kovra Pay watches the program's events. It sees the finalized receipt, updates the payment to `settled`, and sends `payment.settled` to the merchant's server.

## Why five layers

Keeping the payment logic in native programs, rather than in the gateway, means it doesn't depend on Kovra Pay at all. Any wallet, any app, and any competing gateway can create an escrow, start a subscription stream or enforce an agent policy, with the same guarantees. Kovra Pay is simply the most convenient client.

Keeping the runtime compatible with Solana means the large body of existing programs, audits, tools and developer knowledge carries over.

## Read more

- [Kiln consensus](consensus.md): voting rounds, leader schedule, finality proof
- [SVM runtime](runtime.md): parallel execution and the native programs
- [Fees and payment lanes](fees.md): why the payment fee never rises
- [Spark networking](networking.md): how blocks reach 1,100+ validators in under 200 ms
- [KOV token](tokenomics.md): supply, staking and fee burn
