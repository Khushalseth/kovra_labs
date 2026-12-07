# Network parameters

Machine-readable parameters for each Kovra cluster. Tools, wallets and indexers can fetch these files directly from GitHub:

```text
https://raw.githubusercontent.com/Khushalseth / kovra_labs/main/network/mainnet.json
```

| File | Cluster |
|---|---|
| [`mainnet.json`](mainnet.json) | Mainnet |
| [`testnet.json`](testnet.json) | Testnet |
| [`devnet.json`](devnet.json) | Devnet |
| [`network.schema.json`](network.schema.json) | JSON Schema for the files above |

Each file includes the genesis hash, RPC and entrypoint addresses, protocol parameters (slot time, compute limits, payment lane share, fee split) and the addresses of native programs.

Values change only through releases and governance votes. Changes are listed in the [changelog](../docs/resources/changelog.md).
