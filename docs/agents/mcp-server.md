# MCP server

`@kovra/mcp` is a Model Context Protocol server that gives AI agents tools for reading Kovra and making payments. Any MCP-compatible client can use it: desktop AI apps, coding assistants, or your own agent framework.

The server signs with an [agent wallet](agent-wallets.md), so whatever the model decides to do, its spending stays inside the policy you set.

## Install and configure

Create an agent wallet first (see [Agent wallets and policies](agent-wallets.md)), then add the server to your MCP client's configuration:

```json title="mcp.json"
{
  "mcpServers": {
    "kovra": {
      "command": "npx",
      "args": ["-y", "@kovra/mcp"],
      "env": {
        "KOVRA_CLUSTER": "devnet",
        "KOVRA_AGENT_KEYPAIR": "/Users/you/.kovra/agent-research-assistant.json",
        "KOVRA_MAX_PRICE": "0.50 USDC"
      }
    }
  }
}
```

Restart the client. The Kovra tools appear in its tool list.

To run it over HTTP instead of stdio, for remote or hosted agents:

```bash
npx @kovra/mcp --transport http --port 8765
```

## Tools

| Tool | Description | Spends money |
|---|---|---|
| `kovra_get_balance` | Balances of the agent wallet | No |
| `kovra_get_policy` | Current policy and remaining daily allowance | No |
| `kovra_lookup_transaction` | Decode a transaction by signature | No |
| `kovra_get_payment_receipt` | Look up a Kovra Pay receipt | No |
| `kovra_estimate_fee` | Estimate the fee for a payment | No |
| `kovra_pay` | Send a payment to an address or verified merchant domain | **Yes** |
| `kovra_pay_http` | Fetch a URL, paying if it returns 402 | **Yes** |
| `kovra_create_payment_link` | Create a Kovra Pay link (needs `KOVRA_SECRET_KEY`) | No |

Every spending tool takes a required `reason` argument, which is written into the payment memo. You get an audit trail of why the agent paid for each thing, in its own words.

## Example conversation

```text
User:  Get me tomorrow's hourly forecast for Lisbon from Weatherline.

Agent: [calls kovra_pay_http { url: "https://api.weatherline.dev/v1/forecast?city=Lisbon&hourly=1",
        max_price: "0.05 USDC", reason: "Hourly Lisbon forecast requested by user" }]
       → paid 0.002 USDC, final in 0.81 s, receipt 3vQb…9kTz

Agent: Tomorrow in Lisbon: 14°C at 8am rising to 19°C by 3pm, light rain after 6pm…
```

## Limits that apply

1. **`KOVRA_MAX_PRICE`**, checked by the MCP server before it signs anything.
2. **The wallet policy**, checked by the Kovra runtime. This is the one that matters, because it holds even if the server is modified or compromised.
3. **The wallet balance.** Keep it small.

## Human approval

Set `KOVRA_CONFIRM_ABOVE="1.00 USDC"` and the server returns a confirmation request instead of paying for anything above that amount. MCP clients that support elicitation show it to the user; others show it as a tool result that the user must approve in chat.

## Logs

The server writes one JSON line per tool call to `~/.kovra/mcp.log`, including the tool, arguments, signature and outcome. Turn it off with `KOVRA_MCP_LOG=off`.
