import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import test from 'node:test';
import * as web3 from '@solana/web3.js';
import { CASE_SIZE, caseInstruction, casePda, decodeCase, loadCases } from '../public/cases-client.js';

const idl = JSON.parse(await readFile(new URL('../public/cases-idl.json', import.meta.url)));
const connection = new web3.Connection('http://127.0.0.1:8899', 'confirmed');
const program = new web3.PublicKey(idl.address);
const owner = web3.Keypair.generate();
const intruder = web3.Keypair.generate();
const poor = web3.Keypair.generate();
const original = new Uint8Array(32).fill(7);
const evidence = new Uint8Array(32).fill(9);
const deposit = 1_000_000n;
const createArgs = (id, amount = deposit) => ({ id, hash: original, amount, network: 'mainnet-beta' });

async function fund(wallet, amount) {
  const validity = await connection.getLatestBlockhash();
  const signature = await connection.requestAirdrop(wallet.publicKey, amount);
  const { value } = await connection.confirmTransaction({ signature, ...validity }, 'confirmed');
  assert.equal(value.err, null);
}

function submit(name, wallet, address, args, extraAccount) {
  const instruction = caseInstruction(web3, idl, name, wallet.publicKey, address, args);
  if (extraAccount) instruction.keys.push({ pubkey: extraAccount, isSigner: false, isWritable: true });
  return web3.sendAndConfirmTransaction(connection, new web3.Transaction().add(instruction), [wallet], {
    commitment: 'confirmed', preflightCommitment: 'confirmed',
  });
}

async function readCase(address) {
  const account = await connection.getAccountInfo(address);
  assert.ok(account);
  return decodeCase(web3, idl, address, account);
}

test('Payment Case program on local validator', async t => {
  assert.ok((await connection.getAccountInfo(program))?.executable, 'load the built program into the local validator');
  await fund(owner, 30_000_000);
  await fund(intruder, 10_000_000);
  await fund(poor, 900_000);
  const rent = await connection.getMinimumBalanceForRentExemption(CASE_SIZE);
  const id = randomBytes(16);
  const address = casePda(web3, program, owner.publicKey, id);
  const otherId = randomBytes(16);
  const second = casePda(web3, program, owner.publicKey, otherId);
  const wrong = casePda(web3, program, intruder.publicKey, id);

  await t.test('initializes the owner PDA and transfers exact lamports separate from rent', async () => {
    const signature = await submit('create_case', owner, address, createArgs(id));
    const record = await readCase(address);
    assert.equal(record.owner, owner.publicKey.toBase58());
    assert.equal(record.status, 'Open');
    assert.equal(record.network, 'mainnet-beta');
    assert.equal(record.deposit, deposit);
    assert.equal(record.transactionHash, '07'.repeat(32));
    assert.equal(record.evidenceHash, record.transactionHash);
    const tx = await connection.getTransaction(signature, { commitment: 'confirmed' });
    assert.ok(tx?.meta);
    assert.equal(tx.meta.preBalances[0] - tx.meta.postBalances[0], rent + Number(deposit) + tx.meta.fee);
    assert.equal(await connection.getBalance(address), rent + Number(deposit));
  });

  await t.test('rejects duplicate ID, invalid amount, insufficient SOL and substituted PDA', async () => {
    await assert.rejects(submit('create_case', owner, address, createArgs(id)), /already in use|in use/i);
    await assert.rejects(submit('create_case', owner, second, createArgs(otherId, deposit - 1n)), /InvalidDeposit|0x1770/);
    assert.equal(await connection.getAccountInfo(second), null);
    const poorCase = casePda(web3, program, poor.publicKey, otherId);
    await assert.rejects(submit('create_case', poor, poorCase, createArgs(otherId)), /insufficient|0x1\b/i);
    assert.equal(await connection.getAccountInfo(poorCase), null);
    await assert.rejects(submit('create_case', owner, wrong, createArgs(id)), /ConstraintSeeds|seeds constraint|0x7d6/i);
  });

  await t.test('creates independent cases and filters by owner', async () => {
    await submit('create_case', owner, second, createArgs(otherId, 2_000_000n));
    await submit('create_case', intruder, wrong, createArgs(id));
    const cases = await loadCases(connection, web3, idl, owner.publicKey);
    assert.deepEqual(new Set(cases.map(item => item.address)), new Set([address.toBase58(), second.toBase58()]));
    assert.equal((await readCase(second)).deposit, 2_000_000n);
  });

  await t.test('rejects unauthorized evidence edit and refund recipient substitution', async () => {
    await assert.rejects(submit('submit_evidence', intruder, address, { hash: evidence }), /Constraint|0x7d/);
    await assert.rejects(submit('close_case', intruder, address), /Constraint|0x7d/);
    assert.equal((await readCase(address)).status, 'Open');
    assert.equal(await connection.getBalance(address), rent + Number(deposit));
  });

  await t.test('updates then locks evidence and rejects invalid transitions', async () => {
    await assert.rejects(submit('submit_evidence', owner, address, { hash: new Uint8Array(32) }), /EmptyHash|0x1771/);
    await submit('submit_evidence', owner, address, { hash: evidence });
    await submit('finalize_evidence', owner, address);
    const record = await readCase(address);
    assert.equal(record.status, 'Evidence finalized');
    assert.equal(record.evidenceHash, '09'.repeat(32));
    assert.equal(record.transactionHash, '07'.repeat(32));
    assert.ok(record.finalized >= record.created);
    await assert.rejects(submit('submit_evidence', owner, address, { hash: original }), /InvalidState|0x1772/);
    await assert.rejects(submit('finalize_evidence', owner, address), /InvalidState|0x1772/);
  });

  await t.test('refunds only the owner, retains rent and finalized evidence, and prevents repeat refunds', async () => {
    const before = await connection.getBalance(owner.publicKey);
    const attackerBefore = await connection.getBalance(intruder.publicKey);
    const signature = await submit('close_case', owner, address, undefined, intruder.publicKey);
    const tx = await connection.getTransaction(signature, { commitment: 'confirmed' });
    assert.ok(tx?.meta);
    assert.equal(await connection.getBalance(owner.publicKey), before + Number(deposit) - tx.meta.fee);
    assert.equal(await connection.getBalance(intruder.publicKey), attackerBefore);
    assert.equal(await connection.getBalance(address), rent);
    const record = await readCase(address);
    assert.equal(record.status, 'Closed / refunded');
    assert.equal(record.evidenceHash, '09'.repeat(32));
    assert.ok(record.closedAt >= record.finalized);
    await assert.rejects(submit('close_case', owner, address), /InvalidState|0x1772/);
    assert.equal(await connection.getBalance(address), rent);
  });

  await t.test('cancels an open case without permanently locking its deposit', async () => {
    await submit('close_case', owner, second);
    const record = await readCase(second);
    assert.equal(record.status, 'Closed / refunded');
    assert.equal(record.finalized, 0);
    assert.equal(await connection.getBalance(second), rent);
    await assert.rejects(submit('finalize_evidence', owner, second), /InvalidState|0x1772/);
  });
});
