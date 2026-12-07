# Changelog

Network releases and SDK releases. For the full list of commits, see [GitHub releases](https://github.com/Khushalseth / kovra_labs/releases).

## v1.4.2 — November 18, 2026

**Network**
- Fixed a rare case where a validator restarting from a snapshot during an epoch boundary would skip its first leader slot.
- Reduced memory use of the account index by about 9%.

**SDKs**
- `@kovra/sdk` 1.4.2: `kovra.pay` now returns `finalizedInMs`.
- `@kovra/mcp` 0.6.0: new `KOVRA_CONFIRM_ABOVE` setting for human approval of larger payments.

## v1.4.0 — October 6, 2026

**Network**
- Payment lane share raised from 25% to 30% of block compute, following governance proposal KIP-14.
- EURC accepted as a fee currency.

**Kovra Pay**
- Bank payouts added in Brazil (Pix), the UAE and five more countries, for 38 in total.
- API version `2026-09-01`: `payment.amount_received` renamed to `amount_settled`.

## v1.3.0 — August 25, 2026

**Agents**
- HTTP 402 pay-per-request profile published, with `payFetch` in `@kovra/agent` and Express middleware.
- `@kovra/mcp` MCP server released.
- Merchant domain verification through `/.well-known/kovra.json`.

**Network**
- `kovra_getAgentPolicy` RPC method.

## v1.2.0 — June 9, 2026

**Network**
- Payment lanes activated on mainnet (feature gate `payment_lane_v1`), with a 25% share.
- Priority fees ignored for payment-lane transactions.

**Kovra Pay**
- Subscriptions with usage-based billing.
- Escrow-backed disputes with Kovra Pay as arbiter.

## v1.1.0 — March 30, 2026

**Network**
- Agent program and policy enforcement activated on mainnet.
- Fee Sponsor program activated.
- Stablecoin fee payments (USDC, USDT).

## v1.0.0 — January 14, 2026

Mainnet launch.

- Kiln consensus with 400 ms slots and two-round finality
- SVM runtime with Kovra Pay, Escrow and Stream native programs
- Kovra Pay hosted checkout, payment links and wallet payouts
- 312 validators at genesis
