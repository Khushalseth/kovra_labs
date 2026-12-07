# Migrating programs

This guide moves an existing Anchor program and its frontend from Solana to Kovra devnet. It usually takes about ten minutes. The same steps work for native Rust programs; skip the Anchor-specific parts.

## 1. Point your tools at Kovra

```bash
solana config set --url https://rpc.devnet.kovra.network
# or, with the Kovra CLI:
kovra config set --url devnet
```

Fund your deploy key:

```bash
kovra airdrop 5
```

A typical Anchor program needs 2 to 4 KOV of rent for its program data account.

## 2. Update Anchor.toml

Add a Kovra provider so you can switch between chains:

```toml title="Anchor.toml"
[provider]
cluster = "https://rpc.devnet.kovra.network"
wallet = "~/.kovra/id.json"

[programs.devnet]
escrow_market = "Kv9n3XpR4tQe8wYbV2sLmF6aJcHd7uN1kZoP5gTrE2B"
```

## 3. Decide on a program ID

You have two options.

**Keep the same program ID.** If you still have the program's keypair (in `target/deploy/<name>-keypair.json`), deploy with it and the program gets the same address on Kovra as on Solana. Your frontend and any PDAs derived from the program ID stay the same.

**Use a new program ID.** Run `anchor keys sync` after generating a new keypair. This updates `declare_id!` and `Anchor.toml`. Choose this if you don't control the original keypair or want to keep the deployments separate.

## 4. Build and deploy

```bash
anchor build
anchor deploy --provider.cluster https://rpc.devnet.kovra.network
```

```text
Deploying program "escrow_market"...
Program Id: Kv9n3XpR4tQe8wYbV2sLmF6aJcHd7uN1kZoP5gTrE2B
Deploy success
```

No code changes are needed. The bytecode is identical to what you'd deploy on Solana.

## 5. Run your tests against Kovra

```bash
anchor test --skip-local-validator --provider.cluster https://rpc.devnet.kovra.network
```

For fast local iteration, the Kovra test validator behaves like `solana-test-validator` but includes the Kovra native programs:

```bash
kovra-test-validator --reset
anchor test --skip-local-validator
```

## 6. Update the frontend

Change the RPC URL. That's usually all.

```ts
- const connection = new Connection(clusterApiUrl("devnet"));
+ const connection = new Connection("https://rpc.devnet.kovra.network", "confirmed");
```

If your app shows SOL anywhere in the UI, show KOV instead. If it adds priority fees to every transaction, you can skip them for simple transfers, which land in the payment lane at a fixed price.

## 7. Optional: use Kovra-native features

Once the program is running, consider:

- **Fee sponsorship**, so users without KOV can use your app. See [fee sponsorship](../architecture/fees.md#fee-sponsorship).
- **The Escrow program**, if you wrote your own escrow logic. It's audited and saves you maintaining one. See [SVM runtime](../architecture/runtime.md#escrow-program).
- **Payment intents**, if your program takes payments and you want receipts that Kovra Pay and explorers understand.

## Checklist before mainnet

- [ ] Program upgrade authority is a multisig (Harbor Vault or Squads-compatible)
- [ ] Program verified on the explorer with `kovra program verify`
- [ ] Separate keys from your Solana deployment
- [ ] Frontend reads the genesis hash and refuses to sign on the wrong chain
- [ ] Monitoring alerts on `getHealth` for your RPC provider
