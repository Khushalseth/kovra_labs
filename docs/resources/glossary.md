# Glossary

**Account.** A unit of storage on Kovra, identified by an address. Holds a KOV balance, data and an owner program.

**Agent wallet.** An address whose spending is limited by a policy account owned by the Agent program. See [Agent wallets and policies](../agents/agent-wallets.md).

**Allowance.** A Stream program account that lets a merchant pull up to a fixed amount per period from a customer. The basis of subscriptions.

**Base fee.** The fixed fee per signature, set at 0.0001 USD.

**BLS signature.** A signature scheme that lets many signatures be combined into one. Kiln uses it for finality certificates.

**Commitment.** How settled a piece of state is: `processed`, `confirmed` or `finalized`.

**Compute unit (CU).** A measure of execution cost. Each transaction has a CU budget, and each block a CU limit.

**Epoch.** 432,000 slots, about 48 hours. Stake changes and rewards apply at epoch boundaries.

**Escrow.** Funds held by the Escrow program until released, refunded or ruled on by an arbiter.

**Fee sponsor.** An account that pays transaction fees on behalf of other accounts, within a budget.

**Finality certificate.** An aggregated signature from more than two-thirds of stake declaring a block final.

**General lane.** The 70% of block compute used by all transactions that aren't payment-lane eligible. Uses local fee markets.

**Grain.** The smallest unit of KOV. 1 KOV = 1,000,000,000 grains.

**HTTP 402.** The `Payment Required` status code. Kovra defines a way for servers to price requests and for clients to pay them. See [Pay per request](../agents/http-402.md).

**Kiln.** Kovra's consensus protocol. See [Kiln consensus](../architecture/consensus.md).

**KOV.** Kovra's native token, used for staking, fees and governance.

**Leader.** The validator allowed to produce blocks in a given slot. Each leader gets 4 consecutive slots.

**MCP.** Model Context Protocol, an open protocol that lets AI applications use external tools.

**Notarization.** The first Kiln voting round. A notarized block is `confirmed`.

**Payment intent.** An on-chain record of an amount, currency, recipient and expiry that a payment settles against. Created by the Kovra Pay program.

**Payment lane.** The 30% of block compute reserved for transfers and native payment programs, at a fixed fee.

**Program.** Executable code on Kovra; a smart contract.

**Settlement wallet.** The wallet where Kovra Pay deposits a merchant's funds.

**Shred.** A fragment of a block, used to propagate blocks across the network with erasure coding.

**Slot.** A 400 ms window in which one leader may produce a block.

**Spark.** Kovra's networking layer. See [Spark networking](../architecture/networking.md).

**SVM.** Solana Virtual Machine, the execution environment Kovra uses.

**Webhook.** An HTTP request Kovra Pay sends to your server when an event happens.
