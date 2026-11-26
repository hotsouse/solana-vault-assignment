# Week 14 compliance — Variant B

The local methodology PDF, page 8, allows a team to build a small MVP with instructor approval. The table maps its Variant B requirements, submission format and readiness checklist to the implementation. Local validator results and public Devnet evidence are tracked independently.

| Requirement | Implementation and source | Test or Devnet evidence | Status |
|---|---|---|---|
| Own program deployed to Devnet | Anchor program in `programs/chaincase_cases/src/lib.rs` | Finalized deploy, executable program account and exact SBF byte match. See Devnet evidence. | PASS |
| Several working program actions | `create_case`, `submit_evidence`, `finalize_evidence`, `close_case` in `programs/chaincase_cases/src/lib.rs` | All four executed on the local validator and public Devnet. | PASS |
| At least one PDA | Owner-derived `PaymentCase` in `programs/chaincase_cases/src/lib.rs` | Initialization and final PDA verified on Devnet. Substitution rejection passed locally. | PASS |
| SOL or token operations | System Program transfer and exact controlled refund in `programs/chaincase_cases/src/lib.rs` | Local and finalized Devnet balances verify a 1,000,000-lamport deposit and refund. | PASS |
| Web interface | Existing workspace with `public/payment-cases.js` | HTTP smoke and Chrome lifecycle passed both locally and against public Devnet. | PASS |
| Wallet connection | Phantom provider in `public/payment-cases.js` | Automated checks used a compatible test provider. The project owner manually confirmed native Phantom connection, balance, the full Devnet deposit/evidence/refund lifecycle, and restoration after reload and reconnect. | PASS |
| Repository with program, interface and README | Program, `public/`, `README.md` in the Week 14 branch | Local Git and HTTP checks passed. | PASS |
| Devnet program address in README | Week 14 README section | Actual program ID and deployment Explorer links in README. | PASS |
| Main actions work through UI | Create, edit evidence, finalize, refund in `public/payment-cases.js` | Chrome exercised all four actions against public Devnet with a test signer. | PASS |
| Working app through a link or classroom launch | `npm ci`, `npm start` and localhost in `README.md` | HTTP and headless browser passed against the local server. | PASS |
| No private keys or seed phrases in repository | Git exclusions and committed source review | Gitleaks flagged two public Solana addresses in historical redesign notes. No actual credential found by the scan. | PASS |
| Each team member has genuine individual Git commits | Original Git history preserved | Only original author `hotsouse` and actual Codex-authored Week 14 commits verified. Team roster and other contributions are unconfirmed. | PARTIAL |
| Instructor agrees to Variant B | Approval outside technical implementation | No approval evidence supplied. | PENDING EXTERNAL APPROVAL |
