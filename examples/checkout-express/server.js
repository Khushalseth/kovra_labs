import "dotenv/config";
import express from "express";
import { KovraPay } from "@kovra/pay";

const pay = new KovraPay(process.env.KOVRA_SECRET_KEY);
const app = express();
const PUBLIC_URL = process.env.PUBLIC_URL ?? "http://localhost:3000";

// In a real app these live in a database.
const orders = new Map();

app.get("/", (_req, res) => {
  res.type("html").send(`
    <h1>Northwind Coffee</h1>
    <p>Flat white and a cardamom bun: 4.20 USDC</p>
    <form method="post" action="/checkout"><button>Pay with Kovra</button></form>
  `);
});

app.post("/checkout", async (_req, res, next) => {
  try {
    const orderId = String(Date.now());
    orders.set(orderId, { status: "pending", total: "4.20" });

    const payment = await pay.payments.create(
      {
        amount: "4.20",
        currency: "USDC",
        description: `Order ${orderId}`,
        successUrl: `${PUBLIC_URL}/orders/${orderId}`,
        cancelUrl: PUBLIC_URL,
        metadata: { orderId },
      },
      { idempotencyKey: `order-${orderId}` },
    );

    res.redirect(303, payment.checkoutUrl);
  } catch (err) {
    next(err);
  }
});

app.get("/orders/:id", (req, res) => {
  const order = orders.get(req.params.id);
  if (!order) return res.status(404).send("Order not found");
  // The webhook may arrive a moment after the redirect; refresh shows the final state.
  res.type("html").send(`<h1>Order ${req.params.id}</h1><p>Status: <b>${order.status}</b></p>`);
});

// Raw body is required for signature verification.
app.post("/webhooks/kovra", express.raw({ type: "application/json" }), (req, res) => {
  let event;
  try {
    event = pay.webhooks.verify(req.body, req.header("Kovra-Signature"), process.env.KOVRA_WEBHOOK_SECRET);
  } catch {
    return res.status(400).send("Invalid signature");
  }

  if (event.type === "payment.settled") {
    const order = orders.get(event.data.metadata.orderId);
    if (order) {
      order.status = "paid";
      order.signature = event.data.signature;
      console.log(`Order ${event.data.metadata.orderId} paid in slot ${event.data.slot}`);
    }
  }

  res.sendStatus(200);
});

app.listen(3000, () => console.log(`Shop running on ${PUBLIC_URL}`));
