# Agent pays an API over HTTP 402

Two processes:

- `server.mjs`: an API that replies `402 Payment Required` with a price of 0.002 USDC, and serves the forecast once paid.
- `agent.mjs`: a client using `payFetch` with an agent wallet. It pays, retries, and prints the receipt.

## Run it

```bash
npm install

# 1. Create an agent wallet with limits (devnet)
kovra agent create --per-tx "0.10 USDC" --per-day "2 USDC" --expires 2027-01-31 --out agent.json
kovra faucet usdc 5 --to $(kovra-keygen pubkey agent.json)

# 2. Start the API, paid to your own address
KOVRA_RECEIVE_ADDRESS=$(kovra address) npm run server

# 3. In another terminal, run the agent
npm run agent
```

Expected output:

```text
Paid 0.002 USDC → 3vQb…9kTz (791 ms)
200 { city: 'Lisbon', hourly: [...], paidWith: '3vQb…9kTz' }
```

Try changing the server price to `"0.50"`. The agent refuses because it's above `maxPrice`, and even if you raise `maxPrice`, the wallet policy (`0.10 USDC` per transaction) makes the network reject the payment.

Guide: [Pay per request (HTTP 402)](../../docs/agents/http-402.md)
