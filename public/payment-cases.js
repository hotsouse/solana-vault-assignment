import {
  caseInstruction, casePda, depositLamports, devnetConnection, formatSol, hex, loadCases,
  CASE_SIZE, sha256, transactionCommitment, transactionError, waitForConfirmation, walletAddress, DEVNET_RPC,
} from './cases-client.js';

const explorer = (kind, value) => `https://explorer.solana.com/${kind}/${encodeURIComponent(value)}?cluster=devnet`;
const safe = value => String(value ?? '').replace(/[&<>"']/g,
  char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const date = timestamp => new Date(timestamp * 1000).toLocaleString();
const model = {
  address: null, balance: null, cases: [], message: '', tx: null, busy: false,
  network: 'devnet', signature: '', amount: '0.001', verification: null,
};
let root;
let provider;
let setup;
let session = 0;

export const paymentCasesShell = '<div id="payment-cases"></div>';

function caseCard(item) {
  const actions = item.open ? `
    <label>Evidence file <input type="file" name="evidence" /></label>
    <p class="field-hint">The browser hashes this file locally. Only the SHA-256 commitment is sent to Devnet.</p>
    <button type="submit" class="btn btn-ghost" value="submit_evidence">Submit evidence</button>
    <button type="submit" class="btn btn-ghost" value="finalize_evidence" formnovalidate>Finalize evidence</button>` : '';
  return `<article class="panel form-card payment-record">
    <h3><span class="status-pill ${item.closed ? 'neutral' : 'success'}">${safe(item.status)}</span>
      <a href="${explorer('address', item.address)}" target="_blank" rel="noopener">Case PDA ↗</a></h3>
    <dl>
      <dt>Case ID</dt><dd>${safe(item.id)}</dd>
      <dt>Owner</dt><dd>${safe(item.owner)}</dd>
      <dt>Source network</dt><dd>${safe(item.network)}</dd>
      <dt>Transaction commitment</dt><dd>${safe(item.transactionHash)}</dd>
      <dt>Current evidence hash</dt><dd>${safe(item.evidenceHash)}</dd>
      <dt>${item.closed ? 'Refunded deposit' : 'Refundable deposit'}</dt><dd>${formatSol(item.deposit)}</dd>
      <dt>Created</dt><dd>${date(item.created)}</dd>
      <dt>Updated</dt><dd>${date(item.updated)}</dd>
      ${item.finalized ? `<dt>Finalized</dt><dd>${date(item.finalized)}</dd>` : ''}
      ${item.closedAt ? `<dt>Closed</dt><dd>${date(item.closedAt)}</dd>` : ''}
    </dl>
    ${item.closed ? '' : `<form data-address="${safe(item.address)}"><fieldset ${model.busy ? 'disabled' : ''}>
      ${actions}<button type="submit" class="btn btn-primary" value="close_case" formnovalidate>
        ${item.open ? 'Cancel and refund' : 'Close and refund'}</button>
    </fieldset></form>`}
  </article>`;
}

function render() {
  if (!root?.isConnected) return;
  const checked = model.verification;
  const source = checked?.result;
  root.innerHTML = `
    <div class="section-heading"><div><div class="eyebrow">Solana Devnet · Test SOL</div>
      <h1 class="page-heading">Payment Cases</h1></div></div>
    <p class="notice">A case records an evidence commitment. Finalization locks that commitment.
      Transaction lookup and any claims about the payment are separate from case registration.</p>
    <section class="panel form-card">
      <h2>Phantom wallet</h2>
      ${model.address ? `<p><code>${safe(model.address)}</code></p>
        <p>Devnet balance: ${model.balance === null ? 'Unavailable' : formatSol(model.balance)}</p>
        <button type="button" data-wallet="refresh" class="btn btn-ghost" ${model.busy ? 'disabled' : ''}>Refresh</button>
        <button type="button" data-wallet="disconnect" class="btn btn-ghost" ${model.busy ? 'disabled' : ''}>Disconnect</button>`
      : `<button type="button" data-wallet="connect" class="btn btn-primary" ${model.busy ? 'disabled' : ''}>Connect Phantom</button>`}
      ${model.programId === null ? '<p class="field-hint">Devnet case program is awaiting deployment configuration.</p>' : ''}
      <p role="status" class="small-note">${safe(model.message)}
        ${model.tx ? `<br><a href="${explorer('tx', model.tx)}" target="_blank" rel="noopener">${safe(model.tx)} ↗</a>` : ''}
      </p>
    </section>
    <form class="panel form-card" data-create-case>
      <h2>Create Case</h2>
      <fieldset ${model.busy ? 'disabled' : ''}>
        <div class="field-grid">
          <div class="field"><label for="case-network">Evidence transaction network</label>
            <select id="case-network" name="network"><option value="devnet">Devnet</option>
              <option value="mainnet-beta" ${model.network === 'mainnet-beta' ? 'selected' : ''}>Mainnet · read only</option></select></div>
          <div class="field"><label for="case-deposit">Refundable deposit (SOL)</label>
            <input id="case-deposit" name="amount" inputmode="decimal" value="${safe(model.amount)}" required></div>
        </div>
        <div class="field"><label for="case-signature">Evidence transaction signature</label>
          <input id="case-signature" name="signature" maxlength="90" value="${safe(model.signature)}" required></div>
        <p class="field-hint">The deposit range is 0.001–0.01 SOL. The transaction fee and rent for the permanent record are separate.</p>
        <button type="submit" value="verify" class="btn btn-ghost" formnovalidate>Look up transaction</button>
        <button type="submit" value="create" class="btn btn-primary" ${model.address && model.programId ? '' : 'disabled'}>Create on Devnet</button>
      </fieldset>
      ${source ? `<p class="small-note" data-lookup>Lookup: ${safe(source.state.replaceAll('_', ' ').toLowerCase())}
        ${source.slot ? `· Slot ${safe(source.slot)}` : ''}
        · ${safe(source.transfers.length)} parsed SPL transfers
        · <a href="https://explorer.solana.com/tx/${encodeURIComponent(source.signature)}${source.network === 'devnet' ? '?cluster=devnet' : ''}" target="_blank" rel="noopener">Source transaction ↗</a></p>
        <p class="small-note" data-lookup>SHA-256: <code>${hex(checked.hash)}</code></p>` : ''}
    </form>
    <section class="payment-records"><h2>My Cases</h2>
      ${model.cases.length ? model.cases.map(caseCard).join('') :
        `<p class="small-note">${model.address ? 'No cases loaded for this wallet.' : 'Connect Phantom to retrieve your on-chain cases.'}</p>`}
    </section>`;
}

function readJSON(path) {
  return fetch(path).then(response => {
    if (!response.ok) throw Error(`Unable to load ${path} (HTTP ${response.status}).`);
    return response.json();
  });
}

async function loadClient() {
  if (!globalThis.solanaWeb3) {
    await new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = '/vendor/solana-web3.js';
      script.onload = resolve;
      script.onerror = () => { script.remove(); reject(Error('Unable to load the Solana client. Run npm ci and reload.')); };
      document.head.append(script);
    });
  }
  return globalThis.solanaWeb3;
}

async function initialize() {
  if (!setup) {
    setup = (async () => {
      const [{ programId }, web3] = await Promise.all([readJSON('/api/payment-cases'), loadClient()]);
      model.programId = null;
      if (!programId) return { web3, connection: new web3.Connection(DEVNET_RPC, 'confirmed') };
      const idl = await readJSON('/cases-idl.json');
      const connection = await devnetConnection(web3, idl, programId);
      model.programId = programId;
      return { web3, connection, idl };
    })().catch(error => { setup = undefined; throw error; });
  }
  return setup;
}

async function refresh(minContextSlot) {
  const address = model.address;
  const generation = session;
  if (!address) return;
  const { connection, web3, idl } = await initialize();
  const owner = new web3.PublicKey(address);
  const [balance, cases] = await Promise.all([
    connection.getBalance(owner, { commitment: 'confirmed', minContextSlot }),
    idl ? loadCases(connection, web3, idl, owner, minContextSlot) : [],
  ]);
  if (session === generation) Object.assign(model, { balance, cases });
}

async function setWallet(address) {
  if (model.address !== address) {
    session++;
    Object.assign(model, { address, balance: null, cases: [] });
    render();
  }
  try { await refresh(); }
  catch (error) { model.message = transactionError(error); }
  render();
}

async function connect() {
  const phantom = window.phantom?.solana;
  if (!phantom?.isPhantom) throw Error('Install the Phantom browser extension and unlock it to connect.');
  if (!provider) {
    provider = phantom;
    provider.on('accountChanged', () => { void setWallet(walletAddress(provider)); });
    provider.on('disconnect', () => { void setWallet(null); });
  }
  await provider.connect();
  await setWallet(walletAddress(provider));
}

function captureForm(form) {
  model.network = form.elements.network.value;
  model.signature = form.elements.signature.value.trim();
  model.amount = form.elements.amount.value;
  if (model.verification?.network !== model.network || model.verification?.signature !== model.signature) {
    model.verification = null;
  }
}

async function verify() {
  const { network, signature } = model;
  const response = await fetch('/api/verify', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ network, signature }),
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error || 'Transaction lookup failed.');
  model.verification = { network, signature, result, hash: await transactionCommitment(network, signature) };
}

async function send(name, item, args) {
  const address = model.address;
  if (!address) throw Error('Connect Phantom first.');
  const { web3, connection, idl } = await initialize();
  if (!idl) throw Error('Devnet case program is awaiting deployment configuration.');
  const owner = new web3.PublicKey(address);
  const program = new web3.PublicKey(idl.address);
  const pda = item ? new web3.PublicKey(item.address) : casePda(web3, program, owner, args.id);
  const validity = await connection.getLatestBlockhash('confirmed');
  const transaction = new web3.Transaction({ feePayer: owner, ...validity });
  transaction.add(caseInstruction(web3, idl, name, owner, pda, args));
  const { value: fee } = await connection.getFeeForMessage(transaction.compileMessage(), 'confirmed');
  if (fee === null) throw Error('Unable to estimate the Devnet fee. Retry in a moment.');
  const rent = name === 'create_case' ? await connection.getMinimumBalanceForRentExemption(CASE_SIZE) : 0;
  const required = BigInt(fee) + BigInt(rent) + (args?.amount ?? 0n);
  if (BigInt(await connection.getBalance(owner, 'confirmed')) < required) throw Error('Insufficient Devnet SOL for deposit, rent or fees.');
  if (walletAddress(provider) !== address) throw Error('The wallet changed. Retry with the active account.');
  model.message = 'Awaiting wallet approval…';
  render();
  const signed = await provider.signTransaction(transaction);
  if (walletAddress(provider) !== address) throw Error('The wallet changed before submission.');
  model.tx = await connection.sendRawTransaction(signed.serialize(), { preflightCommitment: 'confirmed' });
  model.message = 'Transaction submitted. Awaiting Devnet confirmation…';
  render();
  const slot = await waitForConfirmation(connection, model.tx, validity);
  model.message = 'Transaction confirmed on Devnet.';
  try { await refresh(slot); }
  catch (error) { model.message += ` Account refresh failed. ${transactionError(error)}`; }
}

async function run(action) {
  if (model.busy) return;
  model.busy = true;
  model.message = 'Loading…';
  model.tx = null;
  render();
  try { await action(); if (model.message === 'Loading…') model.message = ''; }
  catch (error) {
    model.message = model.tx
      ? `Transaction result: ${transactionError(error)}`
      : transactionError(error);
  } finally { model.busy = false; render(); }
}

export function mountPaymentCases(element) {
  root = element;
  root.addEventListener('click', event => {
    const action = event.target.closest('[data-wallet]')?.dataset.wallet;
    if (action === 'connect') void run(connect);
    if (action === 'refresh') void run(() => refresh());
    if (action === 'disconnect') void run(async () => { await provider.disconnect(); await setWallet(null); });
  });
  root.addEventListener('input', event => {
    const form = event.target.form;
    if (form?.matches('[data-create-case]')) {
      captureForm(form);
      const lookup = form.querySelectorAll('[data-lookup]');
      if (!model.verification) lookup.forEach(node => node.remove());
    }
  });
  root.addEventListener('submit', event => {
    event.preventDefault();
    const form = event.target;
    const action = event.submitter?.value;
    if (form.matches('[data-create-case]')) {
      captureForm(form);
      if (action === 'verify') return void run(verify);
      if (action !== 'create') return;
      void run(async () => {
        const amount = depositLamports(model.amount);
        if (!model.verification) await verify();
        const { result, hash, network } = model.verification;
        if (result.state !== 'FINALIZED_SUCCESS') throw Error('Choose a finalized, successful source transaction.');
        const id = crypto.getRandomValues(new Uint8Array(16));
        await send('create_case', null, { amount, hash, id, network });
      });
      return;
    }
    const item = model.cases.find(entry => entry.address === form.dataset.address);
    if (!item || !['submit_evidence', 'finalize_evidence', 'close_case'].includes(action)) return;
    const file = form.elements.evidence?.files[0];
    if (action === 'finalize_evidence' && !window.confirm('Lock this evidence commitment permanently?')) return;
    if (action === 'close_case' && !window.confirm('Close this case and return its deposit to your wallet?')) return;
    void run(async () => {
      if (action !== 'submit_evidence') return send(action, item);
      if (!file?.size || file.size > 10 * 1024 * 1024) throw Error('Select an evidence file between 1 byte and 10 MB.');
      return send(action, item, { hash: await sha256(await file.arrayBuffer()) });
    });
  });
  render();
  void initialize().then(() => render()).catch(error => { model.message = transactionError(error); render(); });
}
