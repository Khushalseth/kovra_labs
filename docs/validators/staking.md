# Staking and rewards

Staking KOV secures the network. Stake determines how often a validator leads and how much its votes count. Rewards come from issuance and from fees.

## Delegating

You don't need to run a validator to stake. Delegate to one:

```bash
kovra create-stake-account ~/stake.json 1000
kovra delegate-stake ~/stake.json <VOTE_ACCOUNT>
```

Or use any wallet that supports staking. Stake becomes active at the next epoch boundary (up to 48 hours) and earns rewards from then on.

### Choosing a validator

Look at:

- **Commission:** the share of rewards the validator keeps. 0 to 10% is typical.
- **Uptime and skip rate:** shown on the explorer. Low skip rates mean more rewards.
- **Stake concentration:** delegating to smaller validators makes the network more decentralised.
- **Version:** validators running outdated software may be delinquent after upgrades.

## Rewards

Each epoch, issuance is distributed to stake accounts in proportion to their stake and their validator's vote credits.

| Source | Share | Who gets it |
|---|---|---|
| Issuance | 100% | Delegators and validators, after commission |
| Base fees | 50% | Block leader |
| Priority fees | 100% | Block leader |

With about 64% of supply staked, the gross issuance yield is about 7.8% per year. A validator charging 5% commission passes about 7.4% to delegators.

## Unstaking

```bash
kovra deactivate-stake ~/stake.json
# after the next epoch boundary:
kovra withdraw-stake ~/stake.json <DESTINATION> ALL
```

Deactivation completes at the end of the current epoch. If a lot of stake is leaving at once, it's released gradually, up to 9% of total stake per epoch.

## Slashing

Kovra slashes for one offence: **signing conflicting Kiln votes for the same slot**, which is the only way to attack finality.

| | Penalty |
|---|---|
| Validator self-stake | 100% |
| Delegated stake | 5% |
| Validator | Removed from the delegation program; identity banned from leader schedule for 30 epochs |

Downtime isn't slashed. An offline validator simply earns nothing, and neither do its delegators.

The 5% delegator penalty is deliberate. It gives delegators a reason to choose carefully, while keeping the loss small enough that honest mistakes by a validator don't ruin them. Slashed KOV is burned.

## Commission changes

Validators can change commission at any time, but increases take effect only after two full epochs, giving delegators time to move.
