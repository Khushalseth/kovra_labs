# Networks and endpoints

Kovra runs three public clusters. They share the same software but hold separate state, tokens and validators.

| Cluster | Use it for | Resets |
|---|---|---|
| **Mainnet** | Real money | Never |
| **Testnet** | Validator testing and release candidates | Rarely, with two weeks' notice |
| **Devnet** | Building and testing apps | Occasionally; don't store anything you need |

## Endpoints

| Cluster | JSON-RPC | WebSocket |
|---|---|---|
| Mainnet | `https://rpc.kovra.network` | `wss://rpc.kovra.network` |
| Testnet | `https://rpc.testnet.kovra.network` | `wss://rpc.testnet.kovra.network` |
| Devnet | `https://rpc.devnet.kovra.network` | `wss://rpc.devnet.kovra.network` |

Kovra Pay has its own API, which is the same for test and live mode. Your API key decides which cluster you're on.

| Service | URL |
|---|---|
| Kovra Pay API | `https://api.pay.kovra.network/v1` |
| Explorer | `https://explorer.kovra.network` |
| Status page | `https://status.kovra.network` |

## Rate limits on public RPC

Public endpoints are shared and rate-limited:

- 100 requests per 10 seconds per IP
- 40 concurrent connections per IP
- 10 MB per 30 seconds of response data
- `getProgramAccounts` is limited to 5 calls per 10 seconds

If you hit a limit you'll get HTTP `429` with a `Retry-After` header. For production, use a dedicated RPC provider from the [ecosystem list](../../ECOSYSTEM.md) or run your own RPC node.

## Chain parameters

| Parameter | Mainnet value |
|---|---|
| Genesis hash | `KvMa1nGk3sQ8vR2tYwP9xZb4cN7mH5jL6eF1aD3uT7tQe` |
| Slot time | 400 ms |
| Slots per leader | 4 |
| Slots per epoch | 432,000 (about 48 hours) |
| Block compute limit | 96,000,000 CU |
| Payment lane share | 30% of block compute |
| Native token | KOV, 9 decimals (1 KOV = 10⁹ grains) |
| Base fee | 0.0001 USD, settled in KOV or an accepted stablecoin |

The same parameters for every cluster are available as JSON in the [`network/` folder](https://github.com/Khushalseth / kovra_labs/tree/main/network) of the repository.

## Faucets

Devnet and testnet tokens have no value. Get them from the CLI:

```bash
kovra airdrop 5 --url devnet         # up to 5 KOV per request
kovra faucet usdc 100 --url devnet   # up to 1,000 test USDC per day
```

Or from the web faucet at `https://faucet.kovra.network`.

## Commitment levels

Kovra uses the same commitment names as Solana, but `finalized` is reached much sooner.

| Commitment | Meaning | Typical time |
|---|---|---|
| `processed` | The node you asked has executed the transaction | ~150 ms |
| `confirmed` | Two-thirds of stake voted for the block | ~400 ms |
| `finalized` | The block is final and can't be rolled back | ~800 ms |

For payments, wait for `finalized`. The difference is less than half a second, and it removes any rollback risk.
