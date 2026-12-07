# Payment links and invoices

Payment links let you get paid without building anything. Create one, share the URL by email, chat or a QR code, and every payment shows up in your dashboard and webhooks like any other.

## Create a link in the dashboard

1. Go to **Payments → Payment links → New link**.
2. Enter a name, a price and a currency. Leave the price empty to let customers choose the amount (useful for donations and tips).
3. Optionally limit the number of payments, set an expiry date, or collect the customer's email and shipping address.
4. Click **Create** and copy the link, which looks like `https://pay.kovra.network/l/northwind-beans`.

## Create a link with the API

```ts
const link = await pay.paymentLinks.create({
  name: "Single-origin beans, 250 g",
  amount: "18.00",
  currency: "USDC",
  maxPayments: 200,
  collect: { email: true, shippingAddress: true },
  metadata: { sku: "BEANS-ETH-250" },
});

console.log(link.url); // https://pay.kovra.network/l/plink_5Rt…
```

Each completed payment through a link creates a normal payment object with `paymentLink` set, so your existing webhook handler works unchanged.

## Invoices

An invoice is a payment link for one customer, with line items and a due date. Kovra Pay emails it, sends reminders, and marks it paid automatically.

```ts
const invoice = await pay.invoices.create({
  customer: { email: "accounts@harbourline.example", name: "Harbourline Ltd" },
  currency: "USDC",
  dueDate: "2026-12-31",
  lineItems: [
    { description: "Design retainer, December", amount: "2400.00" },
    { description: "Illustration, 6 spot images", quantity: 6, unitAmount: "150.00" },
  ],
  memo: "Thanks for your business.",
});

await pay.invoices.send(invoice.id);
```

| Invoice status | Meaning |
|---|---|
| `draft` | Created, not sent |
| `open` | Sent; waiting for payment |
| `paid` | Paid in full |
| `overdue` | Past the due date and unpaid. Reminders continue every 3 days. |
| `void` | Canceled by you |

## QR codes

Every link and invoice has a QR code at `<url>/qr.svg`. Print it on a menu, a receipt or a market stall sign. Mobile wallets that support Kovra Pay links open checkout straight from the camera.

## Events

| Event | When |
|---|---|
| `payment_link.completed` | A payment through the link settled |
| `payment_link.exhausted` | `maxPayments` reached |
| `invoice.sent`, `invoice.paid`, `invoice.overdue` | Invoice lifecycle |
