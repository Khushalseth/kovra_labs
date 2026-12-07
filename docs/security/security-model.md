# Security model

This page describes what Kovra guarantees, what it assumes, and where the risks are. It's written for people evaluating Kovra for real money: security teams, auditors, treasury managers and validator operators.

## Guarantees

If the assumptions below hold, Kovra guarantees:

1. **Finality.** A `finalized` block will never be reverted.
2. **Validity.** Every finalized transaction was signed by the required keys and executed according to the runtime rules.
3. **Policy enforcement.** Transfers from an agent wallet, subscription pulls and escrow releases can't exceed the limits recorded in their program accounts.
4. **Fee predictability.** Payment-lane transactions pay the base fee and nothing more.
5. **Censorship resistance (bounded).** A transaction rejected by one leader will be included by a later honest leader, typically within 2 seconds.

## Assumptions

| Assumption | If it fails |
|---|---|
| Validators holding more than ⅔ of stake follow the protocol | With ⅓ or more malicious stake, the chain can halt. Conflicting finality requires double-signing, which is provably slashable. |
| Ed25519, BLS12-381 and SHA-256 are secure | Signatures could be forged. This is shared with nearly all blockchains. |
| The Sextant oracle price is within 10% of the market | The KOV amount charged for the fixed USD fee is off by the same margin. No funds are at risk. |
| Network delay is usually under 400 ms | Liveness slows (more skipped slots); safety is unaffected. |

## Threats and mitigations

### Long-range and double-finality attacks

An attacker with old validator keys tries to build an alternative history. **Mitigation:** finality certificates are aggregated BLS signatures over a stake snapshot. Nodes refuse histories that conflict with a certificate they've seen, and new nodes bootstrap from a recent trusted snapshot hash published by multiple independent operators.

### Spam and denial of service

**Mitigation:** stake-weighted QUIC ingress, separate payment-lane queues, local fee markets in the general lane, and per-IP limits on public RPC. A flood of general-lane traffic doesn't affect payment-lane latency. See [Spark networking](../architecture/networking.md).

### MEV and front-running

Payments are not usually front-runnable, but DeFi trades are. **Mitigation:** payment-lane ordering is first-come-first-served and ignores tips. The general lane uses the same model as Solana, and validators signing the Kovra validator charter commit not to run sandwich attacks; violations lead to removal from the delegation program.

### Compromised agents

An AI agent is tricked into sending funds. **Mitigation:** policies are enforced by the runtime, not the agent. See [Agent wallets and policies](../agents/agent-wallets.md).

### Bridge risk

Assets bridged from other chains are only as safe as the bridge. Kovra's finality certificates make it simpler to build light-client bridges, but each bridge has its own trust assumptions. Kovra Labs doesn't operate a bridge; review each one's audits before use.

### Kovra Pay service compromise

If Kovra Pay's servers were compromised, an attacker could change checkout pages or webhooks. They could **not** move funds out of non-custodial settlement wallets, because Kovra Pay never holds those keys. Merchants can verify every webhook against the chain with `kovra_getPaymentReceipt`.

## Upgrade process

1. Changes are proposed as pull requests in the open-source repositories.
2. Consensus and runtime changes require review by two core maintainers outside the author's team and an external audit.
3. Releases go to testnet for at least two weeks.
4. Features activate on mainnet only when 95% of stake runs a supporting release.

There is no admin key that can change balances, pause the chain or upgrade native programs outside this process.

## Incident response

Security incidents are handled by the Kovra Security Council: seven people from four organisations, including two independent validators. The council can coordinate an emergency validator release but **can't** sign transactions or change state on its own. Post-mortems are published within 14 days in the [`security/` advisories](https://github.com/Khushalseth / kovra_labs/security/advisories).

To report a vulnerability, see [Bug bounty](bug-bounty.md).
