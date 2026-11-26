<div align="center">

<img src="assets/chaincase-logo.png" alt="ChainCase project logo" width="180" />

# ChainCase

### Solana Payment Dispute Investigation

**Verify on-chain facts. Investigate conflicting payment records. Export evidence.**

![Solana](https://img.shields.io/badge/Solana-Devnet%20%2B%20Mainnet-6B46C1) ![Node.js](https://img.shields.io/badge/Node.js-20.11%2B-43853D) ![License](https://img.shields.io/badge/License-MIT-blue) ![Colosseum](https://img.shields.io/badge/Colosseum-2026-black) ![Status](https://img.shields.io/badge/Status-Hackathon%20MVP-orange)

[Features](#features) · [Architecture](#architecture) · [Quick Start](#start-in-3-steps) · [Testing](#testing) · [Limitations](#limitations-and-threat-model) · [Week 14 Payment Cases](#week-14--payment-cases)

</div>

---

> The original hackathon documentation below describes the read-only investigation workspace. The Week 14 section covers the Devnet Payment Cases extension.

> **Hackathon submission:** Colosseum Crypto World's Fair 2026 — Payments & Remittance. ChainCase is an early-stage, read-only MVP, **not** a payment gateway, custody solution, settlement certificate, or production-ready financial system.

## The problem

A stablecoin transfer can be finalized on Solana while a merchant's order management system or a payment provider reports **FAILED**, **PENDING**, or **UNKNOWN**. Teams then manually inspect blockchain explorers and reconcile separate records. Blockchain confirmation alone does **not** establish that the merchant received a credit from a payment processor.

## Our solution

ChainCase investigates a single disputed SPL-token payment by comparing **independently retrieved Solana transaction evidence** with the **merchant and provider statuses supplied by the user**. It highlights contradictions, preserves uncertainty, and generates a structured investigation report. It never signs transactions or moves funds.

## Who it is for

Crypto-native SaaS businesses, digital agencies, and online merchants that accept Solana stablecoin payments and need a repeatable way to examine disputed orders.

## Features

| Capability | MVP behavior |
| --- | --- |
| On-chain verification | Queries Solana JSON-RPC for transaction details and finality |
| SPL-token checks | Compares recipient token account, token mint, and exact raw token amount |
| Discrepancy detection | Flags mismatches, failed transactions, and conflicting reported statuses |
| Evidence provenance | Distinguishes independently verified chain facts from imported claims |
| CSV import | Imports order status rows with `order_id,merchant_status,provider_status` |
| Investigation exports | Exports JSON evidence packages and printable reports |
| Local case history | Stores cases in browser local storage, with no account required |
| Safe demo mode | Offers clearly labeled simulated scenarios for walkthroughs |

## Why Solana

Solana's public ledger lets ChainCase independently inspect transaction execution, finality, and SPL-token transfer details. This is useful when off-chain payment records disagree. The blockchain provides evidence about the transfer; it does **not** authenticate merchant ledgers or provider claims.

## Product preview

Run the local app using the instructions below to explore the dashboard and sample investigations. **A public deployment and video links have not yet been added.** Add authentic screenshots or a recorded demo once captured.

## Architecture

```text
Merchant / operator
      |
      v
Browser UI (HTML / CSS / JavaScript)
  |-- Case inputs and CSV status import
  |-- Deterministic discrepancy engine
  |-- Local case history and evidence export
  |
  +--> POST /api/verify
           |
           v
       Node.js HTTP backend
           |
           +--> Solana JSON-RPC
                  |-- getTransaction (finalized)
                  +-- getSignatureStatuses (fallback)
```

**Trust boundary:** blockchain responses provide on-chain evidence; manually entered or CSV-imported merchant/provider statuses remain unverified claims. No smart contract is needed because the app does not execute payments.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | HTML, CSS, vanilla JavaScript |
| Backend | Node.js native HTTP server |
| Blockchain | Solana JSON-RPC; parsed SPL-token instructions |
| Data | Browser `localStorage`, CSV import, JSON export |
| Verification | Deterministic checks with `BigInt` for raw token amounts |
| Tests | Node.js test runner, mocked RPC, smoke tests |
| Deployment assets | Dockerfile and CI workflow |

## Testing

```bash
npm test
npm run smoke
```

The automated tests use synthetic fixtures and mocked RPC responses; they are **not** proof of successful live Devnet transfers. For a live verification, supply a genuine finalized SPL-token transaction.

## Team and development

Independent student-led project. AI coding assistance, including ChatGPT, was used for architecture, implementation, debugging, tests, and documentation. Human design contributions should be credited in the official team submission according to actual involvement.

## Roadmap

- [x] Read-only transaction verification logic
- [x] Deterministic mismatch classifications
- [x] Local case management and evidence exports
- [x] Mocked-RPC automated testing
- [ ] Document a reproducible live Devnet transaction walkthrough
- [ ] Add authenticated integrations with merchant/payment-provider systems
- [ ] Add production-grade access control and persistent storage
- [ ] Validate workflow with prospective customers

---

## Start in 3 steps

Requirements: **Node.js 22** (or a current Node.js version >=20.11). npm comes with Node. No `npm install` is needed to run the app; it has zero runtime dependencies.

**Windows PowerShell** after extracting the ZIP:

```powershell
cd "$env:USERPROFILE\Downloads\chaincase"
node --version
npm start
```

**Ubuntu / WSL** after extracting the ZIP inside your home directory:

```bash
cd ~/chaincase
node --version
npm start
```

Open **http://localhost:3000** in a browser.

Expected terminal output:

```
ChainCase ready at http://localhost:3000
```

**Check everything locally:**

```bash
npm test
npm run smoke
```

Expected: all tests pass; the smoke script prints `OK` for the frontend assets, `/api/health`, and rejects invalid transaction input. Tests use **synthetic test fixtures and a mocked RPC**, not actual token payments.

### If the server does not start

- `node: command not found`: install Node 22 LTS from https://nodejs.org/ (Windows) or use nvm in Ubuntu.
- `EADDRINUSE`: port 3000 is occupied. On macOS/Linux/WSL: `PORT=3001 npm start`; in PowerShell: `$env:PORT=3001; npm start`.
- Site loads but verifying a transaction fails: ensure outbound HTTPS can reach `https://api.devnet.solana.com`. Public endpoints can enforce rate limits, return old-history gaps or temporarily reject requests.
- A transfer to a wallet owner address is not automatically a transfer to its SPL token account. Use the actual recipient token account address.
- No uploaded CSV? Header must match precisely, and one row must have the same order ID as the case.
- Cases disappear after clearing browser data: persistence is local-only. Export your JSON first.

## Use a real transaction

1. Click **New case**.
2. Enter the expected **SPL recipient token account** (not the wallet owner), token mint, decimal amount and transaction signature.
3. Select **devnet** to begin with test assets. Use a known, finalized SPL-token transfer. A SOL-only transfer will not match.
4. Enter the separately observed merchant and provider statuses—or set them to Unknown.
5. Click **Create & verify**.
6. Inspect **Investigation** for findings, **Evidence & reconciliation** for provenance or CSV import, and **Report & export** to download a JSON investigation package or print to PDF.

To explore the workflow without a real Solana transaction, click **Explore sample case**. Every example is marked **SIMULATION**.

### CSV template

```csv
order_id,merchant_status,provider_status
INV-2026-041,FAILED,PAID
```

The input statuses are manual statements. ChainCase does not authenticate webhook signatures or attest to third-party ledger integrity.

## Architecture

```text
Browser (responsive SPA, HTML/CSS/ES modules)
 ├─ User form, cases and reports
 ├─ localStorage (local-only case history)
 ├─ deterministic analyzer (public/engine.js)
 └─ POST /api/verify
       │
       ▼
Native Node HTTP server (server/index.js)
 ├─ Input validation and request size/rate limits
 ├─ Fixed server-side RPC endpoint allowlist (devnet/mainnet-beta)
 └─ Solana RPC (server/rpc.js)
       ├─ getTransaction (finalized, jsonParsed)
       └─ getSignatureStatuses (when not returned)
```

**Why no Anchor smart contract?** The product does not move funds or enforce a payment. It needs independent historical chain verification, which is available through the existing Solana ledger. Creating a program would add attack surface without product value.

**Why no backend DB?** Scope: anonymous, solo-user hackathon demo. localStorage lets the user investigate and export locally without sign-in. Production must add authenticated multi-tenant storage, encrypted data controls and signed provider integrations.

**Why Solana is relevant:** Solana provides a publicly verifiable transaction state and SPL token transfers. An ordinary private database cannot independently prove those facts. The offchain status comparisons do not inherently require blockchain.

### Evidence states

| Classification | Interpretation |
|---|---|
| `RECORDS_ALIGNED` | Finalized matching transfer and both externally supplied statuses are PAID; third-party records not authenticated |
| `NEEDS_PROVIDER_REVIEW` | Finalized matching transfer, but at least one offchain status failed or pending |
| `MISMATCH` | Parsed transfer does not match mint, token account or expected raw amount |
| `ONCHAIN_VERIFIED` | Matching transfer, merchant/provider outcome not established |
| `ONCHAIN_FAILED` | Transaction finalized but execution failed |
| `AWAITING_FINALITY` | Signature found but not yet finalized |
| `INCONCLUSIVE` | Missing, stale or unavailable evidence; never assume the transaction failed |

## Files

```text
chaincase/
├── public/
│   ├── index.html       Responsive app shell
│   ├── app.js           UX flows, local case storage, imports and exports
│   ├── engine.js        Deterministic classification and report generation
│   ├── csv.js           CSV parser
│   ├── style.css        Responsive visual system
│   └── favicon.svg
├── server/
│   ├── index.js         HTTP server and REST routes
│   └── rpc.js           Solana RPC and SPL instruction parsing
├── tests/               Unit, API, mocked-RPC integration, bootstrap, smoke tests
├── docs/
│   ├── SECURITY.md
│   ├── DEPLOYMENT.md
│   ├── DEMO_AND_PITCH.md
│   └── SUBMISSION_AUDIT.md
├── .github/workflows/ci.yml
├── Dockerfile
├── .env.example
├── package-lock.json
└── LICENSE
```

## API contract

`GET /api/health` → `200` JSON health report.

`POST /api/verify`

```json
{"network":"devnet","signature":"<a genuine 64-byte base58 Solana signature>"}
```

Returns JSON: `source`, `state`, `signature`, `network`, `slot`, `blockTime`, `transfers[]`, `warnings[]`, `explorerUrl`. The `source` value `LIVE_RPC` means the HTTP server received a Solana RPC response; unit/integration tests label their simulated transport accordingly and do not prove live network connectivity. Invalid input → `400`, throttling → `429`, RPC failure → `503`.

## Limitations and threat model

Read [SECURITY.md](docs/SECURITY.md) before providing any real business data. Highlights:

- Not audited. Not for payment authorization, refunds, automatic crediting, accounting settlement or legally conclusive dispute resolution.
- No client authentication, shared case database or server-side durable storage. localStorage is accessible to browser extensions/scripts and has no strong confidentiality or integrity guarantees.
- No encrypted exports; exported JSON can include transaction and merchant context.
- No direct payer identity verification. No automatic assignment of a transaction to an order without a trustworthy binding.
- Mint metadata and branding are not verified. An SPL mint called "USDC" is not automatically real USDC.
- Requires parsed SPL-token transfers; not native SOL, compressed token transfers, exotic token extensions or smart-contract-internal accounting claims.
- RPC results depend on network and provider reliability. Multi-source RPC verification, retry queues, observability and operational auditing are future work.

## License

MIT. Created for the 2026 Colosseum Crypto World's Fair hackathon. This project does not claim endorsement by Colosseum or Solana.

## UX redesign and demo verification

See [delivery notes](docs/REDESIGN_DELIVERY.md) for changed files, 55 passing tests, responsive browser review, live Devnet verification, report artifacts and the recording workflow. The investigation interface now includes three evidence sources, contextual next steps, CSV/JSON claim imports, per-source provenance and a printable business report.

## Week 14 — Payment Cases

ChainCase helps teams investigate discrepancies between a Solana payment and merchant or provider records. The original workspace reads and reconciles finalized SPL transfers, preserves the source of user claims, and exports reports. Payment Cases adds a public record of an evidence commitment and a refundable educational deposit in test SOL.

**Solana Devnet program ID** — `6trMYLqv7JE3WrztBTpbjrzLQxtm8UFsk7eT5Fvg26tq`. The program is executable and the deployed binary matches the local build. [Program in Devnet Explorer](https://explorer.solana.com/address/6trMYLqv7JE3WrztBTpbjrzLQxtm8UFsk7eT5Fvg26tq?cluster=devnet) · [Deployment transaction](https://explorer.solana.com/tx/2SdV3NKdG9KdGbG5k6DLGQ1xG1hcuqQDLL735b7Q1K9y1KPjk2hoijh7oUMXLYuYLRvxqmN1BxYW4siqxfA7dPi4?cluster=devnet) · [Week 14 Devnet evidence](docs/WEEK14_DEVNET_EVIDENCE.md).

### Run in the classroom

Use Node.js 22 and Phantom on a desktop browser. From the project root:

```bash
npm ci
npm start
```

Open [localhost:3000](http://localhost:3000) and select **Payment Cases**. The original **Investigations** screen continues to run with its own Devnet and Mainnet read-only RPC selection. Payment Cases uses the verified Devnet program address from the bundled IDL by default. Use the configuration shown under deployment for a fresh deployment.

1. Enable Testnet Mode in Phantom and select Solana Devnet. Fund the wallet with Devnet test SOL, then connect and verify its displayed balance.
2. Enter a real transaction signature, select its source network and choose **Look up transaction**. The lookup shows finality, slot and parsed SPL transfer count. A finalized successful source transaction enables case creation. Its payment validity is still a separate investigation. [Verified demo source transaction](https://explorer.solana.com/tx/37ugZfD8RFUH36owVBds3X47WLxkkTdj5K6Mb6NJhFKUYiNmT8VXcQLkjkquheC9RAXxbGePwfVnr7egANEKSYMw?cluster=devnet).
3. Choose a refundable deposit from 0.001 to 0.01 SOL. Create the case and confirm the transaction in Phantom. Fees and the permanent account’s rent are charged separately.
4. In **My Cases**, select a small evidence file and submit its hash. Finalize the current commitment, then close to recover the deposit. An open case also offers **Cancel and refund**.
5. Follow the transaction and case PDA links in Devnet Explorer. The closed PDA and its evidence commitment remain readable.

### Program and evidence architecture

The Anchor 0.31.1 program derives each 163-byte `PaymentCase` PDA from `["payment_case", owner_pubkey, case_id_bytes]` under the program ID. The UI samples a 16-byte case ID from browser cryptographic randomness. Anchor enforces unique account initialization for each owner and ID pair. A successful case creation allocates the PDA with the owner as rent payer and transfers the deposit from that signer by System Program CPI.

```mermaid
flowchart LR
  Owner["Owner wallet · signer"]
  Program["chaincase_cases · Anchor program"]
  Case["PaymentCase PDA · owner, ID, commitments, status, timestamps, deposit"]
  Owner -->|"Signed create, update, finalize, close"| Program
  Program -->|"Initializes and owns account"| Case
  Owner -->|"Creation rent + test SOL deposit"| Case
  Case -->|"Exact recorded deposit on closure"| Owner
```

| Instruction | Permitted input state | Result |
|---|---|---|
| `create_case` | No existing PDA for owner and ID | Sets Open and transfers 1,000,000–10,000,000 lamports into the PDA |
| `submit_evidence` | Open | Replaces the current evidence commitment and records the update time |
| `finalize_evidence` | Open | Sets Finalized, locks the commitment and records the time |
| `close_case` | Open or Finalized | Returns the recorded deposit once to the signing owner and retains the account and rent reserve |

The case stores a source-network enum and an immutable SHA-256 reference. The reference preimage is UTF-8 `chaincase:transaction:v1\n<network>\n<signature>` using literal newline separators and the source codes `devnet` and `mainnet-beta`. The initial evidence commitment equals that reference. Submitting a file replaces the current commitment with the SHA-256 of its raw bytes. The browser keeps file contents local. The PDA retains the latest commitment and timestamps. Earlier submissions can be inspected in transaction history while RPC history is available. A commitment and its finalization document registration and locking by the owner. Claims and real-world events require independent verification.

Anchor checks the signer, program ownership, account type, stored owner, PDA seeds and bump. The refund instruction takes the authenticated signer as its sole recipient. The closed status prevents a second refund, and lamport arithmetic is checked. The browser requires a matching IDL and executable Devnet program and waits for confirmation before refreshing balances and cases. Native SOL payments are outside the original SPL reconciliation parser. The program demonstrates deposit custody on Devnet with test SOL only. This is an educational feature and has no independent professional audit or validated commercial requirement. The deployment's upgrade authority can replace program code and must be protected.

### Build and automated tests

Install Anchor CLI **0.31.1**, Agave CLI **4.0.0**, Rust and Node **22**. SBF platform-tools **v1.54** and SBPF **v0** were verified. From the project root:

```bash
npm ci
npm test
npm run smoke
anchor build --no-idl -- --tools-version v1.54 --arch v0
anchor idl build -o target/idl/chaincase_cases.json
cmp public/cases-idl.json target/idl/chaincase_cases.json
```

In a separate terminal, launch the built program in a new local ledger:

```bash
solana-test-validator --ledger "$(mktemp -d)" --bind-address 127.0.0.1 \
  --bpf-program 6trMYLqv7JE3WrztBTpbjrzLQxtm8UFsk7eT5Fvg26tq target/deploy/chaincase_cases.so
```

Run `npm run test:program` from the project root. Tests use local validator SOL. The deployed UI remains restricted to public Devnet. The browser SDK is served by the existing Node server from the pinned npm package.

### Deploy a new instance to Devnet

Use an authorized, funded Devnet payer. For a fresh program address, generate **one** local program keypair in the ignored `target/deploy/` directory, then run `anchor keys sync`. Check that both network entries in `Anchor.toml` match `declare_id!`.

```bash
mkdir -p target/deploy target/idl
solana-keygen new --outfile target/deploy/chaincase_cases-keypair.json
anchor keys sync
anchor build --no-idl -- --tools-version v1.54 --arch v0
anchor idl build -o public/cases-idl.json
solana --url devnet --keypair /secure/path/devnet-payer.json --commitment finalized \
  program deploy --use-rpc --program-id target/deploy/chaincase_cases-keypair.json \
  target/deploy/chaincase_cases.so
PROGRAM_ID="$(solana-keygen pubkey target/deploy/chaincase_cases-keypair.json)"
solana --url devnet --keypair /secure/path/devnet-payer.json program show "$PROGRAM_ID"
CHAINCASE_DEVNET_PROGRAM_ID="$PROGRAM_ID" npm start
```

Preserve the program keypair and the payer/upgrade authority in secure storage. Keypairs, real environment files and build output are excluded by Git. Use a new program address only for a new instance. A redeployment or upgrade of the existing address requires the corresponding authority.

### Contributions and verification

The supplied history records original uploads by the GitHub author `hotsouse`. Week 14 implementation commits are attributed to Codex. Individual team-member commits and instructor approval for Variant B require separate evidence.

See the [initial audit](docs/WEEK14_INITIAL_AUDIT.md), [implementation report](docs/WEEK14_IMPLEMENTATION_REPORT.md), [test report](docs/WEEK14_TEST_REPORT.md) and [compliance matrix](docs/WEEK14_COMPLIANCE.md).
