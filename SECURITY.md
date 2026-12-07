# Security policy

## Reporting a vulnerability

Please **don't** report security issues in public GitHub issues, discussions or pull requests.

Report privately in either of these ways:

1. **GitHub private vulnerability reporting:** use the **Report a vulnerability** button on this repository's **Security** tab.
2. **Email:** `security@kovra.network`, encrypted with our PGP key:

```text
Fingerprint: 4A1F 9C3E 7B20 D85E 61A4  F03C 92B7 1D6E 5C08 A3F1
```

Include a description, the impact, affected versions, and steps or a proof of concept to reproduce. Test only on devnet, testnet or a local validator.

## What happens next

| Step | Target time |
|---|---|
| Acknowledgement | 24 hours |
| Severity assessment | 3 business days |
| Fix for critical issues | 7 days |
| Public advisory | After the fix is deployed to mainnet |

## Bug bounty

Valid reports are eligible for rewards of up to **$1,000,000**. Scope, severity levels and rules are in [docs/security/bug-bounty.md](docs/security/bug-bounty.md).

## Supported versions

| Component | Supported |
|---|---|
| Validator 1.4.x | Yes |
| Validator 1.3.x | Security fixes until January 31, 2027 |
| Validator ≤ 1.2.x | No |
| `@kovra/sdk` 1.x | Yes |

## Safe harbour

We won't pursue legal action against researchers who act in good faith under this policy, avoid harm to users and their funds, and give us reasonable time to fix issues before disclosure.

## Acknowledgements

We thank the following researchers for responsibly disclosed reports:

- **m4rlowe** — fee sponsor budget accounting (Medium, 2026)
- **quietbyte** — webhook timestamp tolerance (Low, 2026)
- **0xtidewater** — RPC memory exhaustion via `getSignaturesForAddress` (Medium, 2026)
