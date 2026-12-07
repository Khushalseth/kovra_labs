# Python SDK

`kovra-pay` is the official Python client for the Kovra Pay API. It also includes a lightweight chain client for reading balances and receipts. Python 3.9+ is supported.

```bash
pip install kovra-pay
```

## Payments

```python
import os
from kovra_pay import KovraPay

pay = KovraPay(os.environ["KOVRA_SECRET_KEY"])

payment = pay.payments.create(
    amount="4.20",
    currency="USDC",
    description="Order 4821",
    success_url="https://shop.example/orders/4821",
    metadata={"order_id": "4821"},
    idempotency_key="order-4821",
)

print(payment.checkout_url)
```

## Webhooks with Flask

```python
from flask import Flask, request, abort
from kovra_pay import KovraPay, SignatureError

app = Flask(__name__)
pay = KovraPay(os.environ["KOVRA_SECRET_KEY"])

@app.post("/webhooks/kovra")
def kovra_webhook():
    try:
        event = pay.webhooks.verify(
            request.get_data(),               # raw bytes
            request.headers["Kovra-Signature"],
            os.environ["KOVRA_WEBHOOK_SECRET"],
        )
    except SignatureError:
        abort(400)

    if event.type == "payment.settled":
        mark_paid(event.data.metadata["order_id"], event.data.signature)

    return "", 200
```

## Async

```python
from kovra_pay import AsyncKovraPay

async with AsyncKovraPay(os.environ["KOVRA_SECRET_KEY"]) as pay:
    async for p in pay.payments.iterate(status="settled"):
        print(p.id, p.amount)
```

## Reading the chain

```python
from kovra_pay.chain import ChainClient

chain = ChainClient("devnet")
receipt = chain.get_payment_receipt("pay_8sK2pQ")
print(receipt.status, receipt.slot)
```

For full chain access (building and signing transactions), use `solders` and `solana-py` pointed at a Kovra RPC URL. They work unchanged.

## Data work

Every list method can return a pandas DataFrame:

```python
df = pay.payments.list(status="settled", created_gte="2026-11-01").to_dataframe()
df.groupby("currency")["amount"].sum()
```
