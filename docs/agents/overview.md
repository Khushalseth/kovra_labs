# Agent payments overview

AI agents increasingly need to spend money: an API call here, a dataset there, a GPU hour, a train ticket. Giving an agent a credit card or an unrestricted wallet is risky. Giving it nothing means a human has to approve every purchase, which defeats the point of having an agent.

Kovra's answer is to put the limits **in the network**, not in the agent.

## The three pieces

**1. Agent wallets with on-chain policies.** You create a wallet for an agent and attach a policy: per-transaction and daily caps, allowed recipients, allowed programs and an expiry. The [Agent program](../architecture/runtime.md#agent-program) checks every transfer the agent signs against that policy. If a prompt injection convinces the agent to send 500 USDC to an attacker, the transaction fails at the protocol level, whatever the agent's code says. [Read more](agent-wallets.md).

**2. Pay per request over HTTP 402.** HTTP has had a `402 Payment Required` status code since 1997, reserved for future use. Kovra gives it a concrete meaning: a server replies 402 with a price, the agent pays on Kovra, and retries with a receipt. Settlement takes under a second and costs a hundredth of a cent, so charging $0.002 per call is practical. [Read more](http-402.md).

**3. An MCP server.** The Model Context Protocol lets AI applications call external tools. `@kovra/mcp` exposes Kovra as a set of tools (check balance, pay, create a payment link, look up a receipt) that any MCP-compatible agent can use, with its spending bounded by the wallet's policy. [Read more](mcp-server.md).

## Why this works better on Kovra

| Requirement | Why it matters for agents | Kovra |
|---|---|---|
| Tiny fees | Agents make many small purchases | ~$0.0001 per payment, fixed |
| Fast finality | Agents can't wait minutes to use what they bought | ~0.8 s |
| Enforced limits | Agents can be manipulated | Policies checked by the runtime |
| Stablecoin fees | Agents shouldn't need to manage a gas token | Pay fees in USDC |
| Revocation | Humans need an off switch | One transaction revokes a wallet |

## A typical setup

```text
  You (owner key, in a hardware wallet or multisig)
     │  creates + funds + can revoke
     ▼
  Agent wallet  ── policy: ≤ 2 USDC per tx, ≤ 50 USDC per day, expires Jan 31
     │  signs payments
     ▼
  APIs and merchants that accept HTTP 402 or Kovra Pay
```

Fund the agent wallet with only what you're willing to lose in a day, and top it up on a schedule from your main treasury. The policy is a second line of defence, not a replacement for limiting the balance.

## What agents can't do

- Change or remove their own policy. Only the owner key can.
- Spend more than the policy allows, even across many small transactions; daily caps are tracked on chain.
- Pay recipients outside the allow-list, if you set one.
- Keep working after expiry or revocation.
