# Agent wallets and policies

An agent wallet is a normal Kovra address whose spending is constrained by a policy account owned by the Agent program. This guide creates one on devnet, funds it, and shows what happens when an agent tries to break the rules.

## 1. Create the wallet

```ts
import { Kovra, loadKeypair } from "@kovra/sdk";

const kovra = new Kovra({ cluster: "devnet" });
const owner = await loadKeypair("~/.kovra/id.json");

const agent = await kovra.agents.createWallet({
  owner,
  label: "research-assistant",
  policy: {
    perTransaction: "2.00 USDC",
    perDay: "50.00 USDC",
    allowMerchants: ["api.weatherline.dev", "data.northbeam.io"],
    allowPrograms: ["KvPay1111111111111111111111111111111111111"],
    expiresAt: "2027-01-31T00:00:00Z",
  },
});

console.log(agent.address);         // the agent's spending address
console.log(agent.keypairPath);     // saved to ./agent-research-assistant.json
```

The SDK generates a new keypair for the agent, creates the policy account, and links them. Give the agent process **only** the agent keypair, never the owner key.

## 2. Fund it

```ts
await kovra.pay({ from: owner, to: agent.address, amount: "20", currency: "USDC" });
```

## Policy fields

| Field | Type | Description |
|---|---|---|
| `perTransaction` | amount | Maximum value of a single transfer |
| `perDay` | amount | Maximum total over a rolling 24-hour window |
| `perMonth` | amount | Optional rolling 30-day cap |
| `allowMerchants` | string[] | Domains verified with Kovra Pay, or raw addresses. Empty means any recipient. |
| `allowPrograms` | string[] | Programs the agent may invoke. Defaults to token transfers and Kovra Pay only. |
| `expiresAt` | ISO date | After this, all transfers fail |
| `requireMemo` | boolean | Every payment must include a memo (useful for audit trails) |

Amounts can be in any accepted stablecoin or KOV; caps are compared in USD at the oracle price.

## Merchant domains

Recipients can be listed by domain. Merchants prove they own a domain by publishing their Kovra address at `https://<domain>/.well-known/kovra.json`:

```json
{ "addresses": ["KvWthr9mQ2pX7tN4cR8vB3yL6sD1fG5aH2eU9kJ4nP7"], "name": "Weatherline" }
```

Kovra Pay verifies this file and records the mapping on chain. A policy that allows `api.weatherline.dev` allows only the addresses that domain published.

## 3. What a violation looks like

```ts
// agent process, using only the agent keypair
await kovra.pay({ from: agentKeypair, to: "Att4ck3rWa11et…", amount: "5.00", currency: "USDC" });
```

```text
KovraError: Transaction rejected by agent policy
  code: -32091
  reason: "amount 5.00 USDC exceeds perTransaction 2.00 USDC"
  policy: 4nVq…P8kd
```

The transaction is rejected before it's included in a block, and no fee is charged. If the agent tries many small payments to an unlisted address, each fails with `recipient not in allowMerchants`.

## Reading usage

```ts
const status = await kovra.agents.getPolicy(agent.address);
// { spentToday: "11.48 USDC", remainingToday: "38.52 USDC", expiresAt: "...", revoked: false }
```

Or from the CLI: `kovra agent policy <address>`.

## Updating and revoking

Only the owner can change a policy:

```ts
await kovra.agents.updatePolicy({ owner, wallet: agent.address, policy: { perDay: "100.00 USDC" } });
await kovra.agents.revoke({ owner, wallet: agent.address });   // immediate, irreversible
```

Revoking also lets the owner sweep the remaining balance back:

```ts
await kovra.agents.sweep({ owner, wallet: agent.address, to: owner.publicKey });
```

## Good practice

- Keep the owner key in a hardware wallet or multisig, never on the machine running the agent.
- Fund agent wallets with small balances and top them up on a schedule.
- Always set `expiresAt`. Agents outlive the projects they were built for.
- Use `requireMemo` so each payment says what it was for.
- Watch `agent.policy_rejected` events from Kovra Pay to spot an agent behaving oddly.
