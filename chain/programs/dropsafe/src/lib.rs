use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Transfer};
declare_id!("CRuJfRMBgNwH1e6NeHY39me5Bg9mAB8L2ACtgc7E7EPs");
const DELAY: i64 = 72 * 3600;

#[program]
pub mod dropsafe {
    use super::*;
    pub fn init_vault(
        ctx: Context<Init>,
        guardian: Pubkey,
        keeper: Pubkey,
        limit: u32,
        cautious: bool,
    ) -> Result<()> {
        let v = &mut ctx.accounts.vault;
        v.owner = ctx.accounts.owner.key();
        require!(
            guardian != v.owner && guardian != Pubkey::default(),
            Fault::Invalid
        );
        v.guardian = guardian;
        v.keeper = keeper;
        v.limit = limit;
        v.cautious = cautious;
        v.bump = ctx.bumps.vault;
        Ok(())
    }
    pub fn configure(ctx: Context<Manage>, limit: u32, cautious: bool, paused: bool) -> Result<()> {
        let v = &mut ctx.accounts.vault;
        v.limit = limit;
        v.cautious = cautious;
        v.paused = paused;
        Ok(())
    }
    pub fn set_guardian(ctx: Context<Manage>, guardian: Pubkey) -> Result<()> {
        let v = &mut ctx.accounts.vault;
        require!(
            guardian != v.owner && guardian != Pubkey::default(),
            Fault::Invalid
        );
        v.next = guardian;
        v.change = Clock::get()?.unix_timestamp + DELAY;
        Ok(())
    }
    pub fn apply_guardian(ctx: Context<Manage>) -> Result<()> {
        let v = &mut ctx.accounts.vault;
        require!(
            v.change > 0 && Clock::get()?.unix_timestamp >= v.change,
            Fault::Locked
        );
        v.guardian = v.next;
        v.change = 0;
        Ok(())
    }
    pub fn request_withdrawal(ctx: Context<Manage>, mint: Pubkey, amount: u64) -> Result<()> {
        let v = &mut ctx.accounts.vault;
        require!(amount > 0 && v.amount == 0, Fault::Invalid);
        v.amount = amount;
        v.mint = mint;
        v.unlock = Clock::get()?.unix_timestamp + DELAY;
        Ok(())
    }
    pub fn cancel_withdrawal(ctx: Context<Cancel>) -> Result<()> {
        let v = &mut ctx.accounts.vault;
        require!(
            ctx.accounts.actor.key() == v.owner || ctx.accounts.actor.key() == v.guardian,
            Fault::Invalid
        );
        v.amount = 0;
        Ok(())
    }
    pub fn sweep(ctx: Context<MoveFunds>, amount: u64) -> Result<()> {
        require!(!ctx.accounts.vault.paused, Fault::Locked);
        require_keys_eq!(ctx.accounts.actor.key(), ctx.accounts.vault.keeper);
        ctx.accounts.send(true, amount)
    }
    pub fn execute_withdrawal(ctx: Context<MoveFunds>) -> Result<()> {
        let v = &ctx.accounts.vault;
        require!(
            v.amount > 0 && Clock::get()?.unix_timestamp >= v.unlock,
            Fault::Locked
        );
        require_keys_eq!(v.mint, ctx.accounts.safe.mint);
        ctx.accounts.send(false, v.amount)?;
        ctx.accounts.vault.amount = 0;
        ctx.accounts.vault.paused = true;
        Ok(())
    }
}
#[account]
#[derive(InitSpace)]
pub struct Vault {
    pub owner: Pubkey,
    pub guardian: Pubkey,
    pub keeper: Pubkey,
    pub next: Pubkey,
    pub mint: Pubkey,
    pub change: i64,
    pub unlock: i64,
    pub amount: u64,
    pub bump: u8,
    pub limit: u32,
    pub cautious: bool,
    pub paused: bool,
}
#[derive(Accounts)]
pub struct Init<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,
    #[account(init,payer=owner,space=8+Vault::INIT_SPACE,seeds=[b"vault",owner.key().as_ref()],bump)]
    pub vault: Account<'info, Vault>,
    pub system_program: Program<'info, System>,
}
#[derive(Accounts)]
pub struct Manage<'info> {
    pub owner: Signer<'info>,
    #[account(mut,has_one=owner)]
    pub vault: Account<'info, Vault>,
}
#[derive(Accounts)]
pub struct Cancel<'info> {
    pub actor: Signer<'info>,
    #[account(mut)]
    pub vault: Account<'info, Vault>,
}
#[derive(Accounts)]
pub struct MoveFunds<'info> {
    pub actor: Signer<'info>,
    #[account(mut,seeds=[b"vault",vault.owner.as_ref()],bump=vault.bump)]
    pub vault: Account<'info, Vault>,
    #[account(mut,constraint=pocket.owner==vault.owner,constraint=pocket.mint==safe.mint)]
    pub pocket: Account<'info, TokenAccount>,
    #[account(mut,constraint=safe.owner==vault.key(),constraint=safe.close_authority.is_none(),constraint=safe.delegate.is_none())]
    pub safe: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}
impl<'info> MoveFunds<'info> {
    fn send(&self, inward: bool, amount: u64) -> Result<()> {
        let (from, to) = if inward {
            (&self.pocket, &self.safe)
        } else {
            (&self.safe, &self.pocket)
        };
        token::transfer(
            CpiContext::new_with_signer(
                self.token_program.key(),
                Transfer {
                    from: from.to_account_info(),
                    to: to.to_account_info(),
                    authority: self.vault.to_account_info(),
                },
                &[&[b"vault", self.vault.owner.as_ref(), &[self.vault.bump]]],
            ),
            amount,
        )
    }
}
#[error_code]
pub enum Fault {
    Invalid,
    Locked,
}
