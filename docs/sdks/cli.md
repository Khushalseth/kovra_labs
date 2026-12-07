# Kovra CLI

The `kovra` CLI manages keys, sends transactions, deploys programs, runs validators and talks to Kovra Pay. It's built from the same source as the Solana CLI, so every `solana` subcommand you know has a `kovra` equivalent, plus a few new ones.

## Install

```bash
curl -sSfL https://release.kovra.network/install | sh
```

On Windows, use WSL, or download the installer from the [releases page](https://github.com/Khushalseth / kovra_labs/releases).

Update to the latest release at any time:

```bash
kovra-install update
```

## Configuration

```bash
kovra config get
kovra config set --url mainnet          # or testnet, devnet, or a full URL
kovra config set --keypair ~/.kovra/id.json
kovra config set --commitment finalized
```

## Keys

```bash
kovra-keygen new --outfile ~/.kovra/id.json
kovra-keygen pubkey ~/.kovra/id.json
kovra-keygen recover --outfile ~/.kovra/restored.json   # from a seed phrase
kovra-keygen grind --starts-with Kv:1                    # vanity address
```

## Everyday commands

| Command | What it does |
|---|---|
| `kovra balance` | KOV balance of your default key |
| `kovra balance --token USDC` | Token balance |
| `kovra transfer <to> 1.5` | Send KOV |
| `kovra pay <to> 4.20 USDC --memo order-4821` | Send a token payment through the payment lane |
| `kovra confirm -v <signature>` | Show a transaction's status and logs |
| `kovra airdrop 5` | Devnet and testnet only |
| `kovra faucet usdc 100` | Devnet and testnet only |

## Programs

```bash
kovra program deploy target/deploy/my_program.so
kovra program show <program-id>
kovra program set-upgrade-authority <program-id> --new-upgrade-authority <multisig>
kovra program verify <program-id> --repo https://github.com/you/my_program
```

## Kovra Pay

The `kovra pay` subcommands need a secret key, either from `KOVRA_SECRET_KEY` or `kovra pay login`.

```bash
kovra pay login
kovra pay payments list --status settled --limit 10
kovra pay refunds create --payment pay_8sK2pQ --amount 1.20
kovra pay listen --forward-to http://localhost:3000/webhooks/kovra
kovra pay trigger payment.settled
```

## Agents

```bash
kovra agent create --per-tx "2 USDC" --per-day "50 USDC" --expires 2027-01-31 --out agent.json
kovra agent policy <agent-address>
kovra agent revoke <agent-address>
```

## Staking and validators

```bash
kovra create-stake-account stake.json 1000
kovra delegate-stake stake.json <vote-account>
kovra validators --sort stake
kovra feature status
```

See [Run a validator](../validators/run-a-validator.md) for the validator binary.

## Output formats

Add `--output json` to any command for machine-readable output, or `--output json-compact` for one line per result.
