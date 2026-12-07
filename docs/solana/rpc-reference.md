# RPC reference

Kovra nodes implement the full Solana JSON-RPC API over HTTP and WebSocket, plus a few methods prefixed with `kovra_`. This page lists the methods you'll use most and documents the Kovra additions in full.

All requests are JSON-RPC 2.0 `POST`s:

```bash
curl https://rpc.devnet.kovra.network -s -X POST -H "Content-Type: application/json" -d '
  {"jsonrpc":"2.0","id":1,"method":"getSlot","params":[{"commitment":"finalized"}]}
'
```

```json
{ "jsonrpc": "2.0", "result": 61204918, "id": 1 }
```

## Standard methods

These behave exactly as documented for Solana.

| Method | Returns |
|---|---|
| `getBalance` | KOV balance of an account, in grains |
| `getAccountInfo` | Account data, owner and balance |
| `getTokenAccountsByOwner` | Token accounts held by an address |
| `getTokenAccountBalance` | Balance of one token account |
| `getLatestBlockhash` | A recent blockhash for building transactions |
| `sendTransaction` | Submits a signed transaction; returns its signature |
| `simulateTransaction` | Runs a transaction without committing it |
| `getSignatureStatuses` | Status and commitment for up to 256 signatures |
| `getTransaction` | A confirmed transaction with metadata and logs |
| `getSignaturesForAddress` | Recent signatures involving an address |
| `getSlot`, `getBlockHeight`, `getEpochInfo` | Chain position |
| `getProgramAccounts` | All accounts owned by a program (rate-limited) |
| `getHealth` | `"ok"` if the node is caught up |

WebSocket subscriptions: `accountSubscribe`, `logsSubscribe`, `programSubscribe`, `signatureSubscribe`, `slotSubscribe`.

## Kovra methods

### kovra_getNetworkInfo

Returns the network name and protocol parameters. Use it to check you're on the chain you expect.

**Parameters:** none

```json
{
  "network": "mainnet",
  "version": "1.4.2",
  "genesisHash": "KvMa1nGk3sQ8vR2tYwP9xZb4cN7mH5jL6eF1aD3uT7tQe",
  "slotMs": 400,
  "paymentLaneShare": 0.3,
  "baseFeeUsd": "0.0001",
  "feeCurrencies": ["KOV", "USDC", "USDT", "EURC"]
}
```

### kovra_estimateFee

Estimates the fee and lane for a transaction.

**Parameters:**

1. `transaction` (string): base64-encoded transaction, signed or unsigned
2. `config` (object, optional): `{ "feeCurrency": "USDC" }`

```json
{
  "lane": "payment",
  "baseFeeUsd": "0.0001",
  "fee": { "currency": "USDC", "amount": "0.0001" },
  "priorityFee": "0",
  "computeUnits": 4480
}
```

### kovra_getPaymentReceipt

Looks up the receipt written by the Kovra Pay program for a payment intent.

**Parameters:**

1. `intent` (string): the payment intent account address, or a Kovra Pay payment ID such as `pay_8sK2pQ`

```json
{
  "intent": "8sK2pQwz4vY1mR7tN3cX9bJ5hL2fD6aG8eU4kS1nP9q",
  "status": "settled",
  "amount": "4.20",
  "currency": "USDC",
  "payer": "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
  "recipient": "KvDemoMerchant1111111111111111111111111111",
  "signature": "5Xq9tRb2…mP2vLk",
  "slot": 61204918,
  "finalizedAt": "2026-12-07T08:12:44.812Z"
}
```

### kovra_getFinalityCertificate

Returns the aggregated BLS finality certificate for a slot. Bridges and light clients use it to verify finality without replaying blocks.

**Parameters:**

1. `slot` (number)

```json
{
  "slot": 61204918,
  "blockHash": "Gx7m…pQ2a",
  "signature": "a6f3…c91e",
  "signersBitmap": "ffff…7f",
  "stakeSigned": "0.8841"
}
```

### kovra_getAgentPolicy

Reads the spending policy and current usage of an agent wallet.

**Parameters:**

1. `wallet` (string): agent wallet address

```json
{
  "owner": "Tr3a…uRy1",
  "perTransaction": "2.00 USDC",
  "perDay": "50.00 USDC",
  "spentToday": "11.48 USDC",
  "allowMerchants": ["api.weatherline.dev"],
  "expiresAt": "2027-01-31T00:00:00Z",
  "revoked": false
}
```

## Errors

Standard JSON-RPC error codes apply. Kovra adds:

| Code | Meaning |
|---|---|
| `-32090` | Fee currency not accepted |
| `-32091` | Agent policy rejected the transaction (details in `data.reason`) |
| `-32092` | Fee sponsor budget exhausted |
