# Hardware requirements

Kovra validators need fast CPUs, plenty of RAM and fast NVMe storage. The figures below are for mainnet as of release v1.4. Testnet and devnet can run on about half this.

## Validator

| Component | Minimum | Recommended |
|---|---|---|
| CPU | 24 cores / 48 threads, 3.0 GHz+, AVX2 and SHA extensions | AMD EPYC 9254 or 9354, or Ryzen 9 9950X |
| RAM | 384 GB ECC | 512 GB ECC |
| Accounts disk | 1 TB NVMe, high TBW | 2 TB enterprise NVMe |
| Ledger disk | 2 TB NVMe | 4 TB enterprise NVMe |
| OS disk | 500 GB SSD | 500 GB NVMe |
| Network | 1 Gbps symmetric, unmetered | 10 Gbps |
| OS | Ubuntu 22.04 or 24.04 LTS | Ubuntu 24.04 LTS |

Put the accounts database and the ledger on **separate** NVMe drives. Sharing one drive is the most common cause of validators falling behind.

## RPC node

RPC nodes serve applications and don't vote. They need more RAM for account indexes.

| Component | Recommended |
|---|---|
| CPU | 32 cores / 64 threads |
| RAM | 768 GB, or 1 TB with full `getProgramAccounts` indexes |
| Disks | As for a validator, plus 2 TB for indexes |
| Network | 10 Gbps |

## Cloud versus bare metal

Bare metal is strongly recommended. Cloud instances with enough RAM and local NVMe exist but often cost three to five times as much, and egress fees on 1 to 2 TB a day add up. If you use cloud, pick instances with local NVMe, not network-attached storage.

## Bandwidth

A mainnet validator transfers roughly 1.5 TB a day in and 1.5 TB out. Make sure your provider doesn't throttle or charge per gigabyte.

## Geography

The delegation program favours validators in regions with less stake. The current stake map is at `https://explorer.kovra.network/validators/map`. Running in an under-represented region improves your chance of receiving delegation and makes the network more resilient.
