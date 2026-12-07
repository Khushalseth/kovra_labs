# Rust crate

`kovra-sdk` is for two audiences: on-chain programs that want to call Kovra's native payment programs, and off-chain services that need an async RPC client.

```bash
cargo add kovra-sdk
# for programs, disable default features to avoid pulling in the client:
cargo add kovra-sdk --no-default-features --features program
```

## In a program: create a payment receipt

If your program takes payments, writing a Kovra Pay receipt lets explorers, wallets and Kovra Pay understand them.

```rust title="lib.rs"
use anchor_lang::prelude::*;
use kovra_sdk::program::pay::{self, PayIntentArgs};

#[program]
pub mod ticketing {
    use super::*;

    pub fn buy_ticket(ctx: Context<BuyTicket>, event_id: u64) -> Result<()> {
        let price = ctx.accounts.event.price; // in token base units

        pay::cpi::settle_intent(
            CpiContext::new(ctx.accounts.pay_program.to_account_info(), ctx.accounts.into_pay_accounts()),
            PayIntentArgs {
                amount: price,
                reference: event_id.to_le_bytes().to_vec(),
            },
        )?;

        ctx.accounts.ticket.owner = ctx.accounts.buyer.key();
        Ok(())
    }
}
```

## In a program: check an agent policy

```rust
use kovra_sdk::program::agent;

let policy = agent::Policy::try_from(&ctx.accounts.agent_policy)?;
require!(policy.allows_program(&crate::ID), ErrorCode::NotAllowed);
```

The runtime already enforces policies on transfers. This check is for programs that want to refuse agent wallets entirely, or require a specific policy.

## Off chain: RPC client

```rust title="main.rs"
use kovra_sdk::{Cluster, KovraClient, Amount, Currency};
use kovra_sdk::signer::read_keypair_file;

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    let client = KovraClient::new(Cluster::Devnet);
    let payer = read_keypair_file("~/.kovra/id.json")?;

    let receipt = client
        .pay(&payer, "KvDemoMerchant1111111111111111111111111111".parse()?, Amount::from_str("4.20")?, Currency::Usdc)
        .fee_currency(Currency::Usdc)
        .send_and_finalize()
        .await?;

    println!("final in {} ms: {}", receipt.finalized_in_ms, receipt.signature);
    Ok(())
}
```

## Feature flags

| Feature | Default | Includes |
|---|---|---|
| `client` | Yes | Async RPC client, transaction builders |
| `program` | No | CPI helpers for native programs, `no_std` compatible |
| `pay-api` | No | Typed client for the Kovra Pay REST API |

## Minimum supported Rust version

1.79. Programs build with the Kovra platform tools (`kovra-cargo build-sbf`), which are the same as Solana's `cargo build-sbf`.
