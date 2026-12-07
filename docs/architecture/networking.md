# Spark networking

Spark is the networking layer that carries transactions to leaders and blocks to every validator. It's an evolution of Solana's Turbine and QUIC transaction ingestion, tuned for one priority: payments must never be dropped because the network is busy with something else.

## Transaction ingestion

Clients and RPC nodes send transactions to the current leader and the next two leaders over **QUIC**. Each leader reserves inbound capacity by stake:

- 80% of connection slots are allocated to staked peers in proportion to stake.
- 20% are open to unstaked peers.

RPC nodes run by staked validators therefore get guaranteed throughput. Public RPC endpoints operated by Kovra Labs and major providers are all staked.

### Payment lane priority in the queue

On top of stake weighting, Spark tags transactions as they arrive. A transaction that qualifies for the [payment lane](fees.md#two-lanes) goes into a separate, smaller queue that the leader drains first. A flood of general-lane traffic can fill its own queue, but it can't delay payments waiting in theirs.

## Block propagation

A leader splits each block into **shreds**, small packets of up to 1,228 bytes, and adds Reed-Solomon erasure coding (32 data shreds plus 32 coding shreds per batch). Any 32 of the 64 shreds in a batch are enough to rebuild it, so a validator can lose up to half its packets and still reconstruct the block.

Shreds travel through a **stake-weighted tree**. The leader sends each shred to a root node, which forwards to about 200 validators, each of which forwards to about 200 more. With 1,148 validators, two hops reach everyone.

| Metric (mainnet, Nov 2026) | Median | 99th percentile |
|---|---|---|
| Leader to 67% of stake | 92 ms | 170 ms |
| Leader to 95% of stake | 131 ms | 240 ms |

## Votes

Kiln votes travel on a separate channel that doesn't compete with block data. They're tiny (around 180 bytes before aggregation) and sent directly to the next few leaders, who aggregate them into certificates.

## Ports

| Port | Protocol | Purpose |
|---|---|---|
| 8000 to 8020 | UDP and TCP | Gossip, repair, shreds, QUIC transaction ingress |
| 8899 | TCP | JSON-RPC (if you run RPC) |
| 8900 | TCP | WebSocket (if you run RPC) |

Validators must allow inbound traffic on 8000 to 8020. See [Run a validator](../validators/run-a-validator.md).
