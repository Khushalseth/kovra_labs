# @kovra/sdk

TypeScript SDK for the Kovra network. Sends payments, pays fees in stablecoins, sponsors fees for users, and creates agent wallets with on-chain spending limits.

```bash
npm install @kovra/sdk
```

```ts
import { Kovra, loadKeypair } from "@kovra/sdk";

const kovra = new Kovra({ cluster: "devnet" });
const payer = await loadKeypair("~/.kovra/id.json");

const receipt = await kovra.pay({
  from: payer,
  to: "KvDemoMerchant1111111111111111111111111111",
  amount: "4.20",
  currency: "USDC",
  feeCurrency: "USDC",
});
```

`@kovra/sdk` is a thin layer over `@solana/web3.js`. `kovra.connection` is a regular web3.js `Connection`, so anything that works with Solana works here.

## Modules

| File | What's in it |
|---|---|
| `src/client.ts` | `Kovra` class: payments, finality, fee estimates, agent wallets |
| `src/clusters.ts` | Cluster endpoints and native program addresses |
| `src/tokens.ts` | Stablecoin mints per cluster |
| `src/amount.ts` | Decimal string ↔ base unit conversion (no floats) |
| `src/agents.ts` | Agent policy encoding and instructions |

## Develop

```bash
npm install
npm run build
npm test
```

Full documentation: [docs/sdks/typescript.md](../../docs/sdks/typescript.md)
