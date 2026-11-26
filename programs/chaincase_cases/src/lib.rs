use anchor_lang::prelude::*;
use anchor_lang::system_program::{self, Transfer};

declare_id!("6trMYLqv7JE3WrztBTpbjrzLQxtm8UFsk7eT5Fvg26tq");

const CASE_SEED: &[u8] = b"payment_case";
const MIN_DEPOSIT: u64 = 1_000_000;
const MAX_DEPOSIT: u64 = 10_000_000;

#[program]
pub mod chaincase_cases {
    use super::*;

    pub fn create_case(
        ctx: Context<CreateCase>,
        case_id: [u8; 16],
        transaction_hash: [u8; 32],
        source_network: SourceNetwork,
        deposit_lamports: u64,
    ) -> Result<()> {
        require!((MIN_DEPOSIT..=MAX_DEPOSIT).contains(&deposit_lamports), CaseError::InvalidDeposit);
        validate_hash(transaction_hash)?;
        let now = Clock::get()?.unix_timestamp;
        ctx.accounts.payment_case.set_inner(PaymentCase {
            owner: ctx.accounts.owner.key(),
            case_id,
            transaction_hash,
            evidence_hash: transaction_hash,
            deposit_lamports,
            source_network,
            status: CaseStatus::Open,
            created_at: now,
            updated_at: now,
            finalized_at: 0,
            closed_at: 0,
            bump: ctx.bumps.payment_case,
        });
        system_program::transfer(
            CpiContext::new(
                ctx.accounts.system_program.to_account_info(),
                Transfer {
                    from: ctx.accounts.owner.to_account_info(),
                    to: ctx.accounts.payment_case.to_account_info(),
                },
            ),
            deposit_lamports,
        )
    }

    pub fn submit_evidence(ctx: Context<ManageCase>, evidence_hash: [u8; 32]) -> Result<()> {
        let payment_case = &mut ctx.accounts.payment_case;
        require!(payment_case.status == CaseStatus::Open, CaseError::InvalidState);
        validate_hash(evidence_hash)?;
        payment_case.evidence_hash = evidence_hash;
        payment_case.updated_at = Clock::get()?.unix_timestamp;
        Ok(())
    }

    pub fn finalize_evidence(ctx: Context<ManageCase>) -> Result<()> {
        let payment_case = &mut ctx.accounts.payment_case;
        require!(payment_case.status == CaseStatus::Open, CaseError::InvalidState);
        let now = Clock::get()?.unix_timestamp;
        payment_case.status = CaseStatus::Finalized;
        payment_case.finalized_at = now;
        payment_case.updated_at = now;
        Ok(())
    }

    pub fn close_case(ctx: Context<ManageCase>) -> Result<()> {
        let payment_case = &mut ctx.accounts.payment_case;
        require!(payment_case.status != CaseStatus::Closed, CaseError::InvalidState);
        let deposit = payment_case.deposit_lamports;
        let remaining = payment_case.get_lamports()
            .checked_sub(deposit)
            .ok_or(CaseError::InsufficientCustody)?;
        let rent = Rent::get()?.minimum_balance(payment_case.to_account_info().data_len());
        require!(remaining >= rent, CaseError::InsufficientCustody);

        // Only the program-owned case can be debited. The verified owner is the sole recipient.
        payment_case.sub_lamports(deposit)?;
        ctx.accounts.owner.add_lamports(deposit)?;
        let now = Clock::get()?.unix_timestamp;
        payment_case.status = CaseStatus::Closed;
        payment_case.closed_at = now;
        payment_case.updated_at = now;
        Ok(())
    }
}

fn validate_hash(hash: [u8; 32]) -> Result<()> {
    require!(hash != [0; 32], CaseError::EmptyHash);
    Ok(())
}

#[derive(Accounts)]
#[instruction(case_id: [u8; 16])]
pub struct CreateCase<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,
    #[account(
        init,
        payer = owner,
        space = 8 + PaymentCase::INIT_SPACE,
        seeds = [CASE_SEED, owner.key().as_ref(), case_id.as_ref()],
        bump,
    )]
    pub payment_case: Account<'info, PaymentCase>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ManageCase<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,
    #[account(
        mut,
        has_one = owner,
        seeds = [CASE_SEED, owner.key().as_ref(), payment_case.case_id.as_ref()],
        bump = payment_case.bump,
    )]
    pub payment_case: Account<'info, PaymentCase>,
}

#[account]
#[derive(InitSpace)]
pub struct PaymentCase {
    pub owner: Pubkey,
    pub case_id: [u8; 16],
    pub transaction_hash: [u8; 32],
    pub evidence_hash: [u8; 32],
    pub deposit_lamports: u64,
    pub source_network: SourceNetwork,
    pub status: CaseStatus,
    pub created_at: i64,
    pub updated_at: i64,
    pub finalized_at: i64,
    pub closed_at: i64,
    pub bump: u8,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, InitSpace)]
pub enum SourceNetwork {
    Devnet,
    MainnetBeta,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace)]
pub enum CaseStatus {
    Open,
    Finalized,
    Closed,
}

#[error_code]
pub enum CaseError {
    #[msg("The deposit must be between 0.001 and 0.01 SOL.")]
    InvalidDeposit,
    #[msg("The evidence commitment cannot be all zeros.")]
    EmptyHash,
    #[msg("This action is unavailable in the current case state.")]
    InvalidState,
    #[msg("The case cannot fund the recorded refund and retain its rent reserve.")]
    InsufficientCustody,
}
