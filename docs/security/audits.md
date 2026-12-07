# Audits

Every part of Kovra that can move funds has been reviewed by an independent security firm before reaching mainnet. Summaries are below; full findings and fix references are listed in [`audits/`](https://github.com/Khushalseth / kovra_labs/tree/main/audits) in the repository.

## Completed audits

| Scope | Firm | Period | Commit | Findings (C / H / M / L) | Status |
|---|---|---|---|---|---|
| Kiln consensus and BLS aggregation | Halden Security | Aug to Sep 2025 | `a41c9e2` | 0 / 2 / 3 / 6 | All fixed |
| Native payment programs (Pay, Escrow, Stream, Fee Sponsor) | Northgate Labs | Oct to Nov 2025 | `7f02b1d` | 1 / 1 / 4 / 9 | All fixed |
| SVM runtime fork and payment-lane scheduler | Fernhill Security | Nov to Dec 2025 | `c88e4a0` | 0 / 1 / 2 / 5 | All fixed |
| Agent program and policy enforcement | Halden Security | Feb to Mar 2026 | `19be7c3` | 0 / 0 / 2 / 4 | All fixed |

C = critical, H = high, M = medium, L = low or informational.

## Notable findings

**Northgate Labs, critical (NG-01): escrow timeout could be bypassed.** Before the fix, a seller could call `release` with a manipulated clock sysvar account in a specific CPI path, releasing funds before the timeout. The program now reads the clock only from the runtime sysvar and rejects passed-in clock accounts. Fixed in `3e91a07` before mainnet. No funds were ever at risk.

**Halden Security, high (HS-04): vote aggregation could accept a duplicate signer.** A malformed signer bitmap could count one validator's stake twice when computing whether a certificate met the two-thirds threshold. Fixed by validating the bitmap against the epoch stake snapshot before aggregation. Fixed in `b2d40f8`, on testnet only at the time.

**Fernhill Security, high (FS-02): payment-lane classification could be gamed.** A transaction could include an allow-listed instruction plus a general-lane instruction behind a lookup table and still be classified as payment-lane. Classification now resolves lookup tables before checking every instruction. Fixed in `f5a2c19`.

## Ongoing review

- **Continuous fuzzing.** The runtime, Kiln message handling and native programs are fuzzed continuously on dedicated hardware. Crashes open private issues automatically.
- **Formal verification.** The Kiln safety property (no two conflicting finality certificates without a third of stake double-signing) is verified in TLA+. The spec is in `specs/kiln.tla`.
- **Bug bounty.** Up to $1,000,000 for critical issues. See [Bug bounty](bug-bounty.md).

## Requesting a report

Full reports are published in the repository within 30 days of the fix shipping to mainnet. If you need a report under NDA sooner, for example for a compliance review, email `security@kovra.network`.
