# Week 14 Devnet evidence

Verified on 26 November 2026. The public RPC returned Devnet genesis hash `EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG`. Its RPC faucet returned code 410. The user funded the dedicated Devnet wallet with 5 test SOL. The initial bulk deployment hit RPC rate limits, so the verified buffer was completed in confirmed batches and finalized through the Agave CLI.

| Deployment item | Verified value |
|---|---|
| Executable program | [6trMYLqv7JE3WrztBTpbjrzLQxtm8UFsk7eT5Fvg26tq](https://explorer.solana.com/address/6trMYLqv7JE3WrztBTpbjrzLQxtm8UFsk7eT5Fvg26tq?cluster=devnet) |
| Finalized deployment | [2SdV3NKdG9KdGbG5k6DLGQ1xG1hcuqQDLL735b7Q1K9y1KPjk2hoijh7oUMXLYuYLRvxqmN1BxYW4siqxfA7dPi4](https://explorer.solana.com/tx/2SdV3NKdG9KdGbG5k6DLGQ1xG1hcuqQDLL735b7Q1K9y1KPjk2hoijh7oUMXLYuYLRvxqmN1BxYW4siqxfA7dPi4?cluster=devnet) |
| ProgramData account | [91rvgo1WgWtjRJPKjnU893f3V8JgE1rKaDTrgmAGxj6b](https://explorer.solana.com/address/91rvgo1WgWtjRJPKjnU893f3V8JgE1rKaDTrgmAGxj6b?cluster=devnet) |
| Deployment slot | 526,388,755 |
| Upgrade authority | `4h9T4164JWtb8eWwfZPoGPsHqAJPEMYhqn196bXefobW` |
| ProgramData balance | 1,064,590,200 lamports |
| Byte-for-byte deployed binary comparison | Match, 209,392 bytes |
| SBF binary SHA-256 | `d70124fcb3fd85d81af4441fdbf2cbdbcab6f3cd503e1a1122e3b500fddbf380` |

## Browser lifecycle

Headless Chrome ran the existing server and production UI against public Devnet. A Phantom-compatible test provider requested signatures from an isolated loopback test signer. The source lookup, fees, program transactions, account reads and finalized transaction metadata came from public Devnet. The production application contains no test signer.

- Source transfer of 0.02 test SOL to the test wallet — [37ugZfD8RFUH36owVBds3X47WLxkkTdj5K6Mb6NJhFKUYiNmT8VXcQLkjkquheC9RAXxbGePwfVnr7egANEKSYMw](https://explorer.solana.com/tx/37ugZfD8RFUH36owVBds3X47WLxkkTdj5K6Mb6NJhFKUYiNmT8VXcQLkjkquheC9RAXxbGePwfVnr7egANEKSYMw?cluster=devnet).
- Case PDA — [Cs3AaCfVKXDbjGHZn7GuedAZGiFv8V86uLsRyG8TtE52](https://explorer.solana.com/address/Cs3AaCfVKXDbjGHZn7GuedAZGiFv8V86uLsRyG8TtE52?cluster=devnet).
- Case owner — `555kJnnnNqxJz98YytDeNVeJ6U85rqrXCpUGngVY7wTT`.
- Case ID — `59a17bdfbd0042edf82b5984c8b1ef64`.

| Instruction | Finalized Devnet transaction | Slot | PDA before → after (lamports) | Owner before → after (lamports) | Fee (lamports) |
|---|---|---:|---:|---:|---:|
| `create_case` | [4U6k3FnvRExLqTysbNBDEE4eoJ2M3qB4jfkLBNdcwnSeLJS4VYQUUzdkositpTr8QsEceXrpS8cYHzrX8Kh9hD84](https://explorer.solana.com/tx/4U6k3FnvRExLqTysbNBDEE4eoJ2M3qB4jfkLBNdcwnSeLJS4VYQUUzdkositpTr8QsEceXrpS8cYHzrX8Kh9hD84?cluster=devnet) | 526,388,858 | 0 → 2,478,280 | 20,000,000 → 17,516,720 | 5,000 |
| `submit_evidence` | [UT6DRdpPry99aXPwLqRMVU6nrpSxtQ1VsH24xqJNdKTge3Pw9KC24aymmfwk1mF6fLWfRRmcD8ksBnMKGqzSQjH](https://explorer.solana.com/tx/UT6DRdpPry99aXPwLqRMVU6nrpSxtQ1VsH24xqJNdKTge3Pw9KC24aymmfwk1mF6fLWfRRmcD8ksBnMKGqzSQjH?cluster=devnet) | 526,388,870 | 2,478,280 → 2,478,280 | 17,516,720 → 17,511,720 | 5,000 |
| `finalize_evidence` | [47ds1HCHdBPLLFaFQjgW8187ugB577uWjcR5pz9zP14M2e2AxCbzePL8kN9nRCrErt8P5dyvqM3tB9hGGaxfhngP](https://explorer.solana.com/tx/47ds1HCHdBPLLFaFQjgW8187ugB577uWjcR5pz9zP14M2e2AxCbzePL8kN9nRCrErt8P5dyvqM3tB9hGGaxfhngP?cluster=devnet) | 526,388,881 | 2,478,280 → 2,478,280 | 17,511,720 → 17,506,720 | 5,000 |
| `close_case` | [5gPDzazWApMAsku6M4TSggMapxd8TPA2vLvC6YAnK81XTpZFPoNwFjAuUiRtDteJJ6hY5fRD6uYggTfo3RFE8GUm](https://explorer.solana.com/tx/5gPDzazWApMAsku6M4TSggMapxd8TPA2vLvC6YAnK81XTpZFPoNwFjAuUiRtDteJJ6hY5fRD6uYggTfo3RFE8GUm?cluster=devnet) | 526,388,892 | 2,478,280 → 1,478,280 | 17,506,720 → 18,501,720 | 5,000 |

The create transaction transferred **1,000,000 lamports (0.001 SOL)** in addition to **1,478,280 lamports** of rent. Closure increased the owner balance by **995,000 lamports** after its **5,000-lamport** fee, for a gross refund of **1,000,000 lamports**. The PDA retained exactly **1,478,280 lamports** and decoded as **Closed / refunded** at finalized commitment.

- Original Devnet transaction commitment — `ae7ca3fd3b88a41753b6d146d77dc4042b02475d27309fa747601f8d2e25938c`.
- Preserved final evidence commitment — `6ac20a41fc7471a11b166fe4d5a446c74f8279f8004b1677b6883414a3b181cf`.
- Created 2026-11-26 09:27:39 UTC+05. Finalized 2026-11-26 09:27:45 UTC+05. Closed 2026-11-26 09:27:47 UTC+05.

The Chrome run covered the 390 px layout and disconnect. The project owner subsequently confirmed the native Phantom flow manually on Devnet: connect and view the wallet balance, create a Payment Case and PDA with a 0.001 SOL deposit, submit evidence and see the SHA-256 commitment change, finalize, close and recover the deposit, then reload, reconnect and find the closed case. The program keypair and upgrade authority are stored in the ignored local directory `.chaincase-local/` with restricted file permissions.
