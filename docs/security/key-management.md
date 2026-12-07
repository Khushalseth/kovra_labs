# Key management

Whoever holds a private key controls the funds at its address. There's no password reset. This page gives practical guidance for the keys you're most likely to manage.

## Summary

| Key | Where it should live | Never |
|---|---|---|
| Personal wallet | Hardware wallet, or a mobile wallet with passkey backup | In a screenshot, email or cloud note |
| Merchant settlement wallet | Multisig (2-of-3 or 3-of-5) with hardware signers | On a web server |
| Program upgrade authority | Multisig, ideally with a timelock | On a developer laptop |
| Kovra Pay secret API key | Server environment variables or a secrets manager | In client-side code or a git repository |
| Agent wallet | The agent's runtime, with a tight [policy](../agents/agent-wallets.md) | Shared with the owner key |
| Validator identity | Validator server, file permissions `600` | Reused as the withdraw authority |
| Validator withdraw authority | Offline, hardware wallet | On the validator server |

## Merchant settlement wallets

Use a multisig. If one signer's device is lost or compromised, funds are safe and you can rotate that signer.

A reasonable setup for a small business:

- 2-of-3 multisig
- Signer 1: founder's hardware wallet
- Signer 2: finance lead's hardware wallet
- Signer 3: hardware wallet in a safe, used only for recovery

Kovra Pay supports multisig settlement wallets natively. Refunds and payouts appear as pending approvals in the dashboard, and you can auto-approve refunds below a threshold.

## Server keys

If a server must sign transactions (for example to issue refunds automatically):

1. Generate the key on the server, or in a cloud KMS that supports Ed25519, and never copy it elsewhere.
2. Give that key the minimum authority it needs. For refunds, use an [agent wallet](../agents/agent-wallets.md) with a policy that only allows payments to previous payers, under a daily cap.
3. Rotate it on a schedule and when anyone with access leaves.

## API keys

- Use **restricted keys** for services that only need part of the API. Create them in **Developers → API keys → Restricted key** with specific permissions (for example, read payments and create refunds only).
- If a key leaks, roll it immediately from the dashboard. The old key keeps working for a grace period you choose (from zero to 24 hours) so you can deploy the new one.
- Kovra Pay scans public GitHub repositories for `sk_live_` keys and automatically rolls any it finds, emailing you when it does.

## Validator keys

| Key | Purpose | Storage |
|---|---|---|
| Identity | Signs gossip and blocks | On the validator, `chmod 600` |
| Vote account authority | Signs votes | On the validator |
| Withdraw authority | Withdraws commission and can change authorities | Offline hardware wallet only |
| BLS voting key | Signs Kiln finality votes | On the validator, generated with `kovra-keygen bls` |

If the withdraw authority is compromised, the attacker can drain commission and change the vote account. Keep it offline.

## Seed phrases

If you use a seed phrase:

- Write it on paper or steel, not in a digital file.
- Store copies in two separate secure places.
- Never type it into a website. Kovra Labs will never ask for it.
