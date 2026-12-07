// A tiny weather API that charges 0.002 USDC per forecast over HTTP 402.
import express from "express";
import { requirePayment } from "@kovra/agent/server";

const RECEIVE = process.env.KOVRA_RECEIVE_ADDRESS;
if (!RECEIVE) throw new Error("Set KOVRA_RECEIVE_ADDRESS to the wallet that should get paid.");

const app = express();

app.get(
  "/v1/forecast",
  requirePayment({
    amount: "0.002",
    currency: "USDC",
    recipient: RECEIVE,
    cluster: "devnet",
    description: "One city forecast",
  }),
  (req, res) => {
    const city = String(req.query.city ?? "Lisbon");
    res.json({
      city,
      hourly: Array.from({ length: 12 }, (_, i) => ({ hour: 8 + i, tempC: 14 + Math.round(Math.sin(i / 3) * 4) })),
      paidWith: req.kovraPayment.signature,
    });
  },
);

app.listen(4020, () => console.log("Forecast API on http://localhost:4020 (0.002 USDC per call)"));
