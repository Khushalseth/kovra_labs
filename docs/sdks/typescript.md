# TypeScript SDK

Three packages cover most JavaScript and TypeScript work on Kovra. They run in Node.js 20+, Bun, Deno and modern browsers (except `@kovra/pay`, which is server-only).

| Package | Use it for |
|---|---|
| `@kovra/sdk` | Chain access: transfers, fee currencies, sponsorship, agent wallets |
| `@kovra/pay` | Kovra Pay API: payments, refunds, payouts, webhooks |
| `@kovra/agent` | `payFetch` and helpers for agents paying over HTTP 402 |

The source for `@kovra/sdk` is in [`sdk/typescript`](https://github.com/Khushalseth / kovra_labs/tree/main/sdk/typescript).

## Install

```bash
npm install @kovra/sdk @kovra/pay
```

## @kovra/sdk

`@kovra/sdk` wraps `@solana/web3.js`. You can use either, and pass objects between them freely.

```ts
import { Kovra, loadKeypair } from "@kovra/sdk";

const kovra = new Kovra({ cluster: "devnet" }); // "mainnet" | "testnet" | "devnet" | custom URL
const wallet = await loadKeypair("~/.kovra/id.json");

// The underlying web3.js Connection
const slot = await kovra.connection.getSlot("finalized");
```

### Send a payment

```ts
const receipt = await kovra.pay({
  from: wallet,
  to: "KvDemoMerchant1111111111111111111111111111",
  amount: "12.50",
  currency: "USDC",
  memo: "invoice 2026-118",
  feeCurrency: "USDC",
});
// { signature, slot, finalizedInMs, fee: { currency: "USDC", amount: "0.0001" } }
```

`pay` creates the recipient's token account if needed, picks the payment lane, waits for `finalized` and returns a receipt.

### Build without sending

```ts
const tx = await kovra.buildPayment({ from: wallet.publicKey, to, amount: "12.50", currency: "USDC" });
// sign with any wallet adapter, then:
const sig = await kovra.connection.sendRawTransaction(signed.serialize());
await kovra.waitForFinality(sig);
```

### Fees

```ts
const estimate = await kovra.fees.estimate(tx);
const sponsor = await kovra.sponsors.create({ owner: wallet, budget: "50 USDC" });
```

### Agent wallets

```ts
const agent = await kovra.agents.createWallet({
  owner: wallet,
  policy: { perTransaction: "2.00 USDC", perDay: "50.00 USDC", expiresAt: "2027-01-31" },
});
await kovra.agents.revoke({ owner: wallet, wallet: agent.address });
```

See [Agent wallets and policies](../agents/agent-wallets.md).

## @kovra/pay

```ts
import { KovraPay } from "@kovra/pay";

const pay = new KovraPay(process.env.KOVRA_SECRET_KEY!, {
  apiVersion: "2026-09-01",
  maxRetries: 2,
  timeoutMs: 20_000,
});

const payment = await pay.payments.create({ amount: "4.20", currency: "USDC" });
const page = await pay.payments.list({ status: "settled", limit: 50 });

for await (const p of pay.payments.iterate({ status: "settled" })) {
  // auto-paginates
}
```

Errors are typed:

```ts
import { KovraPayError } from "@kovra/pay";

try {
  await pay.refunds.create({ payment: "pay_missing" });
} catch (err) {
  if (err instanceof KovraPayError && err.code === "resource_missing") {
    // handle
  }
}
```

## @kovra/agent

```ts
import { payFetch } from "@kovra/agent";

const res = await payFetch("https://api.weatherline.dev/v1/forecast", {
  wallet: agentKeypair,
  maxPrice: "0.05 USDC",
});
```

See [Pay per request (HTTP 402)](../agents/http-402.md).

## TypeScript types

All packages ship their own types. Strict mode is supported. Amounts are typed as `` `${number}` `` strings to stop floats slipping in.
