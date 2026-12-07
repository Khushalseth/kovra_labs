# Kiln consensus

Kiln is Kovra's consensus protocol. It's a pipelined Byzantine fault tolerant (BFT) protocol that produces a block every 400 ms and finalizes it about 800 ms later, with no probabilistic waiting period.

## Goals

1. **Deterministic finality fast enough for a checkout.** A merchant should know a payment is irreversible before the customer has put their phone away.
2. **Safety under a third of stake being malicious.** The network must never finalize two conflicting blocks while honest validators hold more than two-thirds of stake.
3. **Keep the Solana execution model.** Leaders, slots and the replay pipeline work as Solana developers expect.

## How it works

### Leader schedule

At the start of each epoch, Kiln derives a leader schedule from the stake distribution and the previous epoch's final block hash. Each leader is assigned 4 consecutive slots (1.6 seconds). Validators with more stake lead more often.

### Two voting rounds

For every block, validators cast two kinds of vote:

1. **Notarize.** After replaying a block and finding it valid, a validator broadcasts a notarize vote. When notarize votes from more than two-thirds of stake are seen, the block is **notarized**, which the RPC reports as `confirmed`.
2. **Finalize.** When a validator has seen a notarization certificate for a block, and hasn't voted for any conflicting block in that slot, it broadcasts a finalize vote. More than two-thirds of stake in finalize votes produces a **finality certificate**. The block and all its ancestors are now `finalized`.

Votes are aggregated with BLS signatures, so a finality certificate for 1,148 validators is a single 96-byte signature plus a bitmap. Light clients and bridges can verify finality without replaying blocks.

### Pipelining

Rounds for consecutive slots overlap. While validators finalize slot *n*, they're notarizing slot *n+1* and the leader is already producing slot *n+2*. Throughput stays at one block per 400 ms even though each block needs two rounds.

### Skipped slots

If a leader is offline or slow, validators wait for a timeout (600 ms for the first slot in a leader window, 200 ms for later slots), then vote to **skip**. A skip certificate lets the next leader build on the last notarized block. Skips don't affect finality of earlier blocks.

## Safety and liveness

| Condition | Result |
|---|---|
| Honest stake > ⅔ | Safety and liveness hold |
| Honest stake between ⅓ and ⅔ | Safety holds; the chain may stall until stake recovers |
| Malicious stake > ⅓ | Conflicting finality is possible only if attackers double-vote, which is provably slashable |

A validator that signs two conflicting finalize votes for the same slot can be slashed by anyone who submits both signatures. The penalty is 100% of the validator's self-stake and 5% of delegated stake. See [Staking and rewards](../validators/staking.md#slashing).

## Timing in practice

Measured on mainnet over the 30 days to December 1, 2026:

| Metric | Median | 99th percentile |
|---|---|---|
| Time to `confirmed` | 410 ms | 690 ms |
| Time to `finalized` | 810 ms | 1.34 s |
| Skipped slot rate | 0.9% | |

## Compared with Solana's Tower BFT

Solana uses Tower BFT, where finality comes from vote lockouts that grow with depth, typically reaching `finalized` after 32 confirmed blocks (around 12 to 13 seconds). Kiln replaces lockout-based finality with explicit certificates. Leader schedules, slot timing and the replay pipeline are deliberately kept the same, so client software and RPC semantics are unchanged.
