# Anchor tip jar

An Anchor program that lets anyone tip a creator in USDC. Each tip:

1. Transfers USDC from the tipper to the creator (Token or Token-2022).
2. Updates the jar's running totals.
3. Writes a **Kovra Pay receipt** through the native Pay program, so wallets and explorers label it as a payment.
4. Emits a `Tipped` event with the tipper's message.

The program is ordinary Anchor code. Apart from the receipt call, it would run unchanged on Solana.

## Build and deploy to devnet

```bash
kovra config set --url devnet
kovra airdrop 5
anchor build
anchor deploy
```

## Try it from TypeScript

```ts
import * as anchor from "@coral-xyz/anchor";

const program = anchor.workspace.TipJar;
await program.methods.createJar("Coffee for the docs team").accounts({ mint: USDC_MINT }).rpc();
await program.methods
  .tip(new anchor.BN(2_500_000), "Thanks for the webhook guide") // 2.50 USDC
  .accounts({ jar, mint: USDC_MINT, tipperTokens, creatorTokens })
  .rpc({ commitment: "finalized" });
```

Guides: [Migrating programs](../../docs/solana/migrating-programs.md) · [Rust crate](../../docs/sdks/rust.md)
