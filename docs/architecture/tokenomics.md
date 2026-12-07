# KOV token

KOV is Kovra's native token. It's used to stake and secure the network, to pay fees (directly or through stablecoin conversion), and to vote on protocol parameters.

## Supply

| | |
|---|---|
| Genesis supply | 1,000,000,000 KOV |
| Decimals | 9 (1 KOV = 1,000,000,000 grains) |
| Circulating supply, Dec 1 2026 | 412,600,000 KOV |
| Total supply, Dec 1 2026 | 1,041,200,000 KOV |

## Genesis allocation

| Allocation | Share | Unlock |
|---|---|---|
| Community and ecosystem | 38% | Grants, liquidity programs and incentives, released over 6 years |
| Core contributors | 20% | 1-year cliff, then monthly over 3 years |
| Investors | 17% | 1-year cliff, then monthly over 3 years |
| Kovra Foundation | 15% | Operations and research, released over 5 years |
| Validator delegation program | 6% | Delegated to independent validators; never sold |
| Community airdrop | 4% | Fully unlocked at mainnet launch |

Every unlock schedule is enforced by Stream program accounts whose addresses are listed in [`network/mainnet.json`](https://github.com/Khushalseth / kovra_labs/blob/main/network/mainnet.json). You can verify remaining balances on the explorer at any time.

## Issuance

New KOV is issued each epoch as staking rewards.

- Initial annual issuance: **5.0%** of total supply
- Issuance falls by **12% each year**
- Long-term floor: **1.5%** per year

| Year | Issuance rate |
|---|---|
| 2026 | 5.00% |
| 2027 | 4.40% |
| 2028 | 3.87% |
| 2029 | 3.41% |
| 2030 | 3.00% |
| … | … |
| 2036 onward | 1.50% |

## Fee burn

40% of every base fee is burned. When network fee volume is high enough, the burn exceeds issuance and total supply falls. At the November 2026 average of 380 million transactions a day, the burn removes about 12,700 KOV a day, compared with about 142,000 KOV issued. Payment volume, not speculation, is what moves this number.

## Staking yield

Staking rewards are shared between validators and their delegators according to each validator's commission. With 64% of supply staked, the nominal yield is around **7.8%** before commission. Details are in [Staking and rewards](../validators/staking.md).

## Governance

KOV holders vote, through their stake, on:

- Fee parameters (base fee in USD, lane share, burn ratio)
- Accepted fee currencies
- Community treasury spending

Votes run for one epoch and pass with a two-thirds majority of participating stake and a quorum of 33% of total stake. Protocol code changes still ship through validator software releases and feature gates.
