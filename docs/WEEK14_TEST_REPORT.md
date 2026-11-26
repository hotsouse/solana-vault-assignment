# Week 14 automated verification

| Scope | Command or method | Result |
|---|---|---|
| Baseline | `npm test` and `npm run smoke` with Node 22.16.0 and loopback access | 55/55 and smoke passed |
| Anchor program build | `anchor build --no-idl -- --tools-version v1.54 --arch v0` | SBF binary built with Anchor 0.31.1 and Agave 4.0.0 |
| Client contract | `anchor idl build`, byte comparison against the checked-in IDL | Exact match |
| Node and frontend regression checks | `npm test` | 61/61 passed |
| HTTP application smoke | `npm run smoke` | Passed |
| Real local validator | `npm run test:program` | 8/8 passed, including the suite and seven subtests |
| Browser lifecycle | Headless Chrome, test wallet and mocked source lookup, actual local validator transactions | Create, update, finalize, close/refund and disconnect passed, including layout at 390 px |
| Public Devnet browser lifecycle | Chrome, wallet-compatible test signer, live transaction lookup and RPC | All four instructions passed. Finalized account and exact refund checked against RPC data. |
| Secret review | Gitleaks Git scan across all local refs, keypair filename check and public RPC config review | The historical matches are public Solana account addresses. Local keypairs are ignored. |
| Dependency audit | `npm audit --omit=dev` | No findings after using the patched JSON-RPC dependency |

The local validator checks exact deposit and refund amounts against account balances and transaction fees. It covers retained rent and final commitment, independent cases, open cancellation, duplicate IDs/refunds, low balance, invalid amount and state, unauthorized modification, a substituted PDA, and an attempted redirect to another recipient.

The unit tests check exact amount conversion, case states, wallet connection/account change/disconnect, error feedback and Devnet enforcement. Headless Chrome used a Phantom-compatible test signer. The project owner subsequently confirmed the native Phantom flow manually on Devnet: connect and view the wallet balance, create a Payment Case and PDA with a 0.001 SOL deposit, submit evidence and see the SHA-256 commitment change, finalize, close and recover the deposit, then reload, reconnect and find the closed case. Local validator and public Devnet results are tracked separately in the [Devnet evidence](WEEK14_DEVNET_EVIDENCE.md).

Agave 2.1.0's stock SBF Cargo lacked Rust 2024 support. Its builder with newer platform-tools targeted the retired SBF target name. Switching the builder to Agave 4.0.0 resolved both issues. The build emits warnings from Anchor macro expansions for compatibility cfgs and a deprecated realloc call.
