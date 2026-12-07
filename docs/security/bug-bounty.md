# Bug bounty

If you find a security vulnerability in Kovra, we want to hear about it, and we'll pay you for it.

## Rewards

| Severity | Examples | Reward |
|---|---|---|
| Critical | Theft or permanent freezing of funds; conflicting finality without double-signing; minting KOV outside issuance | $100,000 to $1,000,000 |
| High | Bypassing an agent policy or subscription cap; halting the network with less than ⅓ of stake; draining a fee sponsor | $25,000 to $100,000 |
| Medium | Temporarily freezing funds; causing a validator crash with a crafted packet; a webhook signature bypass | $5,000 to $25,000 |
| Low | Information leaks with limited impact; minor RPC denial of service | $500 to $5,000 |

Critical rewards are 10% of funds at risk, with a minimum of $100,000 and a maximum of $1,000,000. Rewards are paid in USDC or KOV, your choice.

## In scope

- Validator software, including Kiln consensus, Spark networking and the SVM runtime fork
- Native programs: Kovra Pay, Escrow, Stream, Agent, Fee Sponsor
- `@kovra/sdk`, `@kovra/pay`, `@kovra/agent`, `kovra-sdk`, `kovra-pay` (Python), `@kovra/mcp`
- Kovra Pay API, dashboard and checkout (`*.pay.kovra.network`)

## Out of scope

- Third-party projects in the ecosystem (report to them directly)
- Attacks needing more than ⅓ of stake
- Social engineering, phishing, or physical attacks on Kovra Labs staff
- Denial of service through sheer volume against public RPC
- Issues already reported or already public

## How to report

1. Email `security@kovra.network`, encrypted with our PGP key (fingerprint `4A1F 9C3E 7B20 D85E 61A4  F03C 92B7 1D6E 5C08 A3F1`), or use [GitHub private vulnerability reporting](https://github.com/Khushalseth / kovra_labs/security/advisories/new).
2. Include a description, the impact, and steps or a proof of concept to reproduce it. Test against devnet or a local validator, never mainnet.
3. Give us reasonable time to fix it before disclosing publicly. We aim for 90 days at most, and usually much less.

## What to expect

| Step | Target time |
|---|---|
| Acknowledgement | 24 hours |
| Initial severity assessment | 3 business days |
| Fix for critical issues | 7 days |
| Reward payment | Within 14 days of the fix shipping |

We won't take legal action against researchers who act in good faith, follow this policy, and don't access or modify other users' funds or data beyond what's needed to demonstrate the issue.

## Hall of fame

With their permission, we credit researchers in release notes and in [`SECURITY.md`](https://github.com/Khushalseth / kovra_labs/blob/main/SECURITY.md).
