//! Tip jar: anyone can tip a creator in USDC. Each tip is written as a
//! Kovra Pay receipt, so explorers, wallets and Kovra Pay understand it.
use anchor_lang::prelude::*;
use anchor_spl::token_interface::{transfer_checked, Mint, TokenAccount, TokenInterface, TransferChecked};

declare_id!("KvTipJar9mQ2pX4tR8vB3yH6sD1fG5aJ2eU9cW3zA7k");

/// Tips must be at least 0.01 USDC (6 decimals).
const MIN_TIP: u64 = 10_000;
const MAX_MESSAGE: usize = 140;

#[program]
pub mod tip_jar {
    use super::*;

    pub fn create_jar(ctx: Context<CreateJar>, title: String) -> Result<()> {
        require!(title.len() <= 64, TipJarError::TitleTooLong);
        let jar = &mut ctx.accounts.jar;
        jar.creator = ctx.accounts.creator.key();
        jar.mint = ctx.accounts.mint.key();
        jar.title = title;
        jar.total_tipped = 0;
        jar.tip_count = 0;
        jar.bump = ctx.bumps.jar;
        Ok(())
    }

    pub fn tip(ctx: Context<Tip>, amount: u64, message: String) -> Result<()> {
        require!(amount >= MIN_TIP, TipJarError::TipTooSmall);
        require!(message.len() <= MAX_MESSAGE, TipJarError::MessageTooLong);

        transfer_checked(
            CpiContext::new(
                ctx.accounts.token_program.to_account_info(),
                TransferChecked {
                    from: ctx.accounts.tipper_tokens.to_account_info(),
                    mint: ctx.accounts.mint.to_account_info(),
                    to: ctx.accounts.creator_tokens.to_account_info(),
                    authority: ctx.accounts.tipper.to_account_info(),
                },
            ),
            amount,
            ctx.accounts.mint.decimals,
        )?;

        let jar = &mut ctx.accounts.jar;
        jar.total_tipped = jar.total_tipped.checked_add(amount).ok_or(TipJarError::Overflow)?;
        jar.tip_count = jar.tip_count.checked_add(1).ok_or(TipJarError::Overflow)?;

        // Record a Kovra Pay receipt referencing this jar and tip number.
        kovra_sdk::program::pay::record_receipt(
            &ctx.accounts.pay_program,
            &ctx.accounts.tipper.to_account_info(),
            &ctx.accounts.creator_tokens.to_account_info(),
            amount,
            &[jar.key().as_ref(), &jar.tip_count.to_le_bytes()].concat(),
        )?;

        emit!(Tipped { jar: jar.key(), tipper: ctx.accounts.tipper.key(), amount, message });
        Ok(())
    }
}

#[derive(Accounts)]
pub struct CreateJar<'info> {
    #[account(mut)]
    pub creator: Signer<'info>,
    pub mint: InterfaceAccount<'info, Mint>,
    #[account(init, payer = creator, space = 8 + Jar::INIT_SPACE, seeds = [b"jar", creator.key().as_ref()], bump)]
    pub jar: Account<'info, Jar>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Tip<'info> {
    #[account(mut)]
    pub tipper: Signer<'info>,
    #[account(mut, seeds = [b"jar", jar.creator.as_ref()], bump = jar.bump, has_one = mint)]
    pub jar: Account<'info, Jar>,
    pub mint: InterfaceAccount<'info, Mint>,
    #[account(mut, token::mint = mint, token::authority = tipper)]
    pub tipper_tokens: InterfaceAccount<'info, TokenAccount>,
    #[account(mut, token::mint = mint, token::authority = jar.creator)]
    pub creator_tokens: InterfaceAccount<'info, TokenAccount>,
    /// CHECK: address is constrained to the Kovra Pay native program.
    #[account(address = kovra_sdk::program::pay::ID)]
    pub pay_program: UncheckedAccount<'info>,
    pub token_program: Interface<'info, TokenInterface>,
}

#[account]
#[derive(InitSpace)]
pub struct Jar {
    pub creator: Pubkey,
    pub mint: Pubkey,
    #[max_len(64)]
    pub title: String,
    pub total_tipped: u64,
    pub tip_count: u64,
    pub bump: u8,
}

#[event]
pub struct Tipped {
    pub jar: Pubkey,
    pub tipper: Pubkey,
    pub amount: u64,
    pub message: String,
}

#[error_code]
pub enum TipJarError {
    #[msg("Title must be 64 bytes or fewer")]
    TitleTooLong,
    #[msg("Tips must be at least 0.01")]
    TipTooSmall,
    #[msg("Message must be 140 bytes or fewer")]
    MessageTooLong,
    #[msg("Arithmetic overflow")]
    Overflow,
}
