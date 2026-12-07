# Solana compatibility

Kovra aims to be a drop-in target for Solana programs and clients. If something works on Solana mainnet and isn't listed under differences below, it should work on Kovra. If it doesn't, that's a bug. Please [open an issue](https://github.com/Khushalseth / kovra_labs/issues/new?labels=compatibility).

## What works unchanged

- **Programs.** SBF bytecode compiled for Solana deploys as is. Anchor, native Rust, and Seahorse/Python-compiled programs are all supported.
- **Accounts and addresses.** Same Ed25519 keys, same base58 addresses, same PDA derivation.
- **Token standards.** SPL Token, Token-2022 (including transfer hooks, confidential transfers and metadata extensions) and the Associated Token Account program.
- **JSON-RPC.** All standard HTTP and WebSocket methods with identical request and response shapes.
- **Client libraries.** `@solana/web3.js` (v1 and v2), `@solana/kit`, `solana-client` for Rust, `solders` and `solana-py` for Python.
- **CLI.** The `solana` CLI and `anchor` CLI work with a Kovra RPC URL.
- **Wallets.** Any wallet that lets users add a custom RPC endpoint can sign Kovra transactions.

## Differences

| Area | Solana | Kovra | What to do |
|---|---|---|---|
| Finality | ~32 blocks (12 to 13 s) | 2 voting rounds (~0.8 s) | Nothing. `finalized` just arrives sooner. |
| Fee model | One market with priority fees | Payment lane plus general lane | Priority fees are ignored for payment-lane transactions. Remove them to save a little. |
| Fee currency | SOL only | KOV, USDC, USDT, EURC | Optional. Set `feeCurrency` with `@kovra/sdk`. |
| Block compute | 48M CU | 96M CU | Nothing. |
| Native token | SOL, 9 decimals | KOV, 9 decimals | Read balances as before; just label them KOV. |
| Native programs | Solana's | Solana's, plus Kovra Pay, Escrow, Stream, Agent and Fee Sponsor | New programs are optional. |
| Vote program | Tower BFT votes | Kiln notarize and finalize votes | Only relevant if you parse vote transactions. |
| Program IDs | Mainnet addresses | Same for SPL programs; your own programs get new IDs unless you reuse keypairs | See [Migrating programs](migrating-programs.md). |

## Assets aren't shared

Kovra is a separate chain. SOL, USDC on Solana, and NFTs on Solana don't exist on Kovra until someone bridges them. Stablecoins on Kovra arrive through bridges such as Waypoint or through on-ramps. Never send Solana assets to a Kovra address from a Solana wallet expecting them to appear on Kovra; they'll land on Solana at the same address.

> [!WARNING]
> A keypair controls the same address on both chains. If you reuse a Solana key on Kovra, anyone with that key can spend on both. Use separate keys for production.

## Detecting Kovra at runtime

If a client needs to know which chain it's talking to, call `getGenesisHash` and compare against the values in [Networks and endpoints](../getting-started/networks.md#chain-parameters), or call the Kovra-specific `kovra_getNetworkInfo`:

```ts
const info = await fetch(rpcUrl, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "kovra_getNetworkInfo" }),
}).then((r) => r.json());
// { result: { network: "mainnet", version: "1.4.2", paymentLaneShare: 0.3, ... } }
```

Solana nodes respond with "Method not found", so the check is safe to run anywhere.
