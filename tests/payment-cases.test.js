import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import * as web3 from '@solana/web3.js';
import {
  CASE_SIZE, DEVNET_GENESIS, DEVNET_RPC, caseInstruction, casePda, decodeCase, depositLamports,
  devnetConnection, formatSol, transactionCommitment, transactionError, waitForConfirmation, walletAddress,
} from '../public/cases-client.js';
import { mountPaymentCases } from '../public/payment-cases.js';

const idl = JSON.parse(await readFile(new URL('../public/cases-idl.json', import.meta.url)));
const program = new web3.PublicKey(idl.address);
const owner = web3.Keypair.generate().publicKey;
const caseId = new Uint8Array(16).fill(3);

test('deposit parsing uses exact lamports and enforces the program range', () => {
  assert.equal(depositLamports('0.001'), 1_000_000n);
  assert.equal(depositLamports('0.009999999'), 9_999_999n);
  assert.equal(depositLamports('0.01'), 10_000_000n);
  assert.equal(formatSol(1_000_001n), '0.001000001 SOL');
  for (const amount of ['', 'NaN', '1e-3', '-0.001', '0.000999999', '0.010000001', '0.0010000001']) {
    assert.throws(() => depositLamports(amount), /deposit/);
  }
});

test('transaction references commit the network and write instructions use the IDL address', async () => {
  const devnet = await transactionCommitment('devnet', 'sample');
  const mainnet = await transactionCommitment('mainnet-beta', 'sample');
  assert.notDeepEqual(devnet, mainnet);
  await assert.rejects(transactionCommitment('testnet', 'sample'), /network/);
  const address = casePda(web3, program, owner, caseId);
  const ix = caseInstruction(web3, idl, 'create_case', owner, address, {
    id: caseId, hash: mainnet, network: 'mainnet-beta', amount: 1_000_000n,
  });
  assert.equal(ix.programId.toBase58(), idl.address);
  assert.equal(ix.data[56], 1);
  assert.equal(Buffer.from(ix.data).readBigUInt64LE(57), 1_000_000n);
  assert.equal(ix.keys[0].isSigner, true);

  const endpoints = [];
  const fakeWeb3 = { ...web3, Connection: class {
    constructor(url) { endpoints.push(url); }
    async getGenesisHash() { return DEVNET_GENESIS; }
    async getAccountInfo(address) { assert.ok(program.equals(address)); return { executable: true }; }
  } };
  await devnetConnection(fakeWeb3, idl, idl.address);
  assert.deepEqual(endpoints, [DEVNET_RPC]);
  await assert.rejects(devnetConnection(fakeWeb3, idl, owner.toBase58()), /addresses differ/);
  await assert.rejects(devnetConnection({ ...fakeWeb3, Connection: class {
    async getGenesisHash() { return 'mainnet-hash'; }
  } }, idl, idl.address), /not Solana Devnet/);
});

test('account decoding validates owner, discriminator, seed and status', () => {
  const bytes = Buffer.alloc(CASE_SIZE);
  Buffer.from(idl.accounts.find(item => item.name === 'PaymentCase').discriminator).copy(bytes);
  owner.toBuffer().copy(bytes, 8);
  Buffer.from(caseId).copy(bytes, 40);
  bytes.writeBigUInt64LE(1_000_000n, 120);
  const [address, bump] = web3.PublicKey.findProgramAddressSync([Buffer.from('payment_case'), owner.toBytes(), caseId], program);
  bytes[162] = bump;
  const account = { data: bytes, owner: program };
  for (const [code, label] of ['Open', 'Evidence finalized', 'Closed / refunded'].entries()) {
    bytes[129] = code;
    assert.equal(decodeCase(web3, idl, address, account).status, label);
  }
  assert.throws(() => decodeCase(web3, idl, owner, account), /state/);
  assert.throws(() => decodeCase(web3, idl, address, { ...account, owner }), /account/);
  bytes[0] ^= 1;
  assert.throws(() => decodeCase(web3, idl, address, account), /account/);
});

test('confirmation must succeed before the UI can report a successful transaction', async () => {
  assert.match(transactionError({ code: 4001 }), /rejected/);
  assert.match(transactionError(Error('insufficient funds for rent')), /Insufficient Devnet SOL/);
  assert.equal(walletAddress({ isConnected: false, publicKey: owner }), null);
  const status = value => ({ getSignatureStatuses: async () => ({ value: [value] }), getBlockHeight: async () => 2 });
  assert.equal(await waitForConfirmation(status({ slot: 72, confirmationStatus: 'confirmed', err: null }),
    'signature', { lastValidBlockHeight: 1 }), 72);
  await assert.rejects(waitForConfirmation(status({ err: 'program failure' }), 'signature', {}), /failed on Devnet/);
  await assert.rejects(waitForConfirmation(status(null), 'signature', { lastValidBlockHeight: 1 }), /expired/);
});

test('Payment Cases connects, switches and disconnects a Phantom-compatible provider', async t => {
  const events = {};
  const providerEvents = {};
  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
    delete globalThis.solanaWeb3;
    delete globalThis.window;
  });
  const second = web3.Keypair.generate().publicKey;
  const phantom = {
    isPhantom: true, isConnected: false, publicKey: owner,
    on: (event, callback) => { providerEvents[event] = callback; },
    async connect() { this.isConnected = true; },
    async disconnect() { this.isConnected = false; providerEvents.disconnect(); },
  };
  globalThis.window = { phantom: { solana: phantom } };
  globalThis.solanaWeb3 = { ...web3, Connection: class {
    async getBalance(address) { return address.equals(owner) ? 2_000_000 : 3_000_000; }
  } };
  globalThis.fetch = async () => new Response(JSON.stringify({ programId: null }));
  const root = { isConnected: true, innerHTML: '', addEventListener: (event, callback) => { events[event] = callback; } };
  const click = wallet => events.click({ target: { closest: () => ({ dataset: { wallet } }) } });
  const settle = () => new Promise(resolve => setImmediate(resolve));
  mountPaymentCases(root);
  assert.match(root.innerHTML, /Connect Phantom/);
  click('connect');
  await settle();
  assert.match(root.innerHTML, new RegExp(owner.toBase58()));
  assert.match(root.innerHTML, /Devnet balance: 0\.002 SOL/);
  assert.match(root.innerHTML, /awaiting deployment configuration/);
  phantom.publicKey = second;
  providerEvents.accountChanged();
  await settle();
  assert.match(root.innerHTML, new RegExp(second.toBase58()));
  assert.doesNotMatch(root.innerHTML, new RegExp(owner.toBase58()));
  assert.match(root.innerHTML, /Devnet balance: 0\.003 SOL/);
  click('disconnect');
  await settle();
  assert.match(root.innerHTML, /Connect Phantom/);
  assert.doesNotMatch(root.innerHTML, /Devnet balance/);
});
