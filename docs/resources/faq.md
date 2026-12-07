# FAQ

## General

### Is Kovra a Solana layer 2?

No. Kovra is its own layer 1 with its own validators and consensus. It runs the same virtual machine as Solana, so programs and tools are compatible, but it doesn't post data to Solana or depend on it.

### Why build a new layer 1 instead of using Solana?

Payments need two things that are hard to change on an existing general-purpose chain: fees that never spike, and finality in under a second. Kovra reserves block space for payments at a fixed price and uses a consensus protocol with explicit finality. Keeping SVM compatibility means developers don't have to start over.

### Is Kovra decentralised?

1,148 validators in 43 countries secure mainnet. The smallest group that could halt the network (the Nakamoto coefficient) is 27 operators. Live figures are on the explorer.

## Payments

### How much does it cost?

The network fee is $0.0001 per transaction. Kovra Pay charges 0.4% per successful payment with network fees included and no monthly fee. See [Payments overview](../payments/overview.md).

### How fast is settlement?

About 0.8 seconds to finality. With Kovra Pay, the funds are in your settlement wallet at that point.

### Can payments be reversed?

Not without your consent. That protects you from chargeback fraud. You can refund customers whenever you choose, and use escrow if you want buyer protection. See [Refunds and disputes](../payments/refunds-and-disputes.md).

### Do my customers need to own crypto?

No. They can pay by card through the on-ramp built into checkout, and you still receive stablecoins.

### Which countries can I receive bank payouts in?

38, including the US, UK, the eurozone, India, Brazil, Singapore and the UAE. See [Payouts](../payments/payouts.md).

## Developers

### Do I need to learn a new language?

No. Programs are written in Rust, usually with Anchor, exactly as on Solana. Clients use TypeScript, Rust or Python.

### Can I deploy my Solana program without changes?

Yes. See [Migrating programs](../solana/migrating-programs.md).

### Is there a testnet faucet?

Yes: `kovra airdrop` for KOV and `kovra faucet usdc` for test USDC, on devnet and testnet.

### Where's the source code?

In the [Khushalseth / kovra_labs](https://github.com/Khushalseth / kovra_labs) repository on GitHub, under MIT.

## Agents

### Can an AI agent drain my wallet?

Not if you use an agent wallet with a policy. The network enforces the limits, whatever the agent does. Keep the agent wallet's balance small as well. See [Agent wallets and policies](../agents/agent-wallets.md).

### Which AI frameworks work with Kovra?

Any framework that can make HTTP requests can pay over [HTTP 402](../agents/http-402.md). Any MCP-compatible client can use the [MCP server](../agents/mcp-server.md).
