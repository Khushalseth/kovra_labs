// An "agent" that buys a forecast, using an agent wallet with a spending policy.
import { payFetch } from "@kovra/agent";
import { loadKeypair } from "@kovra/sdk";

const wallet = await loadKeypair(process.env.KOVRA_AGENT_KEYPAIR ?? "./agent.json");

const res = await payFetch("http://localhost:4020/v1/forecast?city=Lisbon", {
  wallet,
  cluster: "devnet",
  maxPrice: "0.05 USDC",
  onPayment: (p) => console.log(`Paid ${p.amount} ${p.currency} → ${p.signature} (${p.finalizedInMs} ms)`),
});

console.log(res.status, await res.json());
