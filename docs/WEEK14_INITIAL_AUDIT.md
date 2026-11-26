# Week 14 initial audit

## Baseline

The supplied folder was an export without Git metadata. The matching `hotsouse/chaincase` remote has main at `d6047d9`, with earlier uploads `fb559c9` and `1e0a734`. The export includes later redesign changes and QA artifacts. The Week 14 branch starts at that main commit and captures the supplied export before the feature changes.

The app uses a dependency-free Node HTTP server, static ES modules, browser-local case storage and a server-side Solana RPC allowlist. It supports transaction signature lookup, finalized SPL transfer parsing (outer and inner instructions), reconciliation against merchant/provider claims, CSV/JSON import, report export and labeled simulations. The existing parser deliberately excludes native SOL. No Jupiter integration, separate RPC dashboard, pagination, wallet connection or on-chain program was found. The historical README, project status, submission audit, redesign delivery, security and QA files were reviewed as previous work and retained.

The baseline has no build script. With temporary Node 22.16.0, 55 of 55 existing tests and HTTP smoke passed with localhost networking enabled. In restricted execution, HTTP tests hit EPERM on loopback. The baseline automated checks use fixtures or mocked RPC. Rust, Cargo, Agave and Anchor were absent from PATH. No default Solana CLI keypair was present.

## Requirements and plan

Page 8 of the local methodology PDF confirms an independent Devnet program with multiple actions, at least one PDA and SOL or token operations, a web interface with wallet connection, README, documented program address, working UI, no committed keys or seed phrases, and individual team commits. Variant B requires instructor agreement. Approval has no supplied evidence.

Keep read-only investigations intact. Add an owner-derived Anchor PDA that holds a refundable Devnet SOL deposit separately from rent accounting, a Payment Cases section using Phantom, a client IDL, validator tests, and evidence reports. Verify deployment and real transaction evidence only when an authorized funded wallet is available.
