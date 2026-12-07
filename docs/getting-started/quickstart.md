# Quickstart

This guide takes you from nothing to a confirmed payment on devnet in about five minutes. You'll install the CLI, create a wallet, get test funds, and send a USDC payment from a small TypeScript script.

## Before you start

You need:

- Node.js 20 or later (`node --version` to check)
- A terminal on macOS, Linux or Windows (WSL works well on Windows)

## 1. Install the Kovra CLI

```bash
curl -sSfL https://release.kovra.network/install | sh
```

Restart your terminal, then check the install:

```bash
kovra --version
# kovra-cli 1.4.2 (src:7f3c2e1a; feat:3469865029)
```

> [!TIP]
> Already have the Solana CLI? It works too. Point it at Kovra with `solana config set --url https://rpc.devnet.kovra.network`. The commands below use `kovra`, but every one has a `solana` equivalent.

## 2. Create a wallet and point at devnet

```bash
kovra-keygen new --outfile ~/.kovra/id.json
kovra config set --url devnet --keypair ~/.kovra/id.json
```

The CLI prints your new address. It's a base58 public key, the same format Solana uses.

## 3. Get test funds

Devnet KOV pays for fees. Test USDC is what you'll send.

```bash
kovra airdrop 5
kovra faucet usdc 100
```

```text
Requesting airdrop of 5 KOV
Final in 0.79s. Balance: 5 KOV
Minted 100.00 test USDC to 7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU
```

## 4. Send a payment from code

Create a project and install the SDK:

```bash
mkdir kovra-hello && cd kovra-hello
npm init -y
npm install @kovra/sdk
```

Save this as `pay.mjs`:

```ts title="pay.mjs"
import { Kovra, loadKeypair } from "@kovra/sdk";

const kovra = new Kovra({ cluster: "devnet" });
const payer = await loadKeypair("~/.kovra/id.json");

// Any address works. This one belongs to the devnet demo merchant.
const merchant = "KvDemoMerchant1111111111111111111111111111";

const receipt = await kovra.pay({
  from: payer,
  to: merchant,
  amount: "4.20",
  currency: "USDC",
  memo: "order-4821",
});

console.log("Signature:", receipt.signature);
console.log("Final in", receipt.finalizedInMs, "ms");
console.log(`https://explorer.kovra.network/tx/${receipt.signature}?cluster=devnet`);
```

Run it:

```bash
node pay.mjs
```

```text
Signature: 5Xq9tRb2...mP2vLk
Final in 784 ms
https://explorer.kovra.network/tx/5Xq9tRb2...mP2vLk?cluster=devnet
```

Open the explorer link. You'll see the transfer, the memo, and a network fee of about $0.0001 paid in KOV.

## 5. Pay the fee in USDC instead

Your users may not hold KOV. Kovra can take the fee in a stablecoin instead. Add one option:

```ts
const receipt = await kovra.pay({
  from: payer,
  to: merchant,
  amount: "4.20",
  currency: "USDC",
  feeCurrency: "USDC", // fee is taken from the USDC balance
});
```

Or, as a merchant, you can pay your customers' fees for them. See [fee sponsorship](../architecture/fees.md#fee-sponsorship).

## Where to go next

- Accepting payments in an app? Go to [Accept a payment](../payments/checkout.md).
- Bringing a Solana program over? Go to [Migrating programs](../solana/migrating-programs.md).
- Building an agent? Go to [Agent wallets and policies](../agents/agent-wallets.md).
