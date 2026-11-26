export const DEVNET_RPC = 'https://api.devnet.solana.com';
export const DEVNET_GENESIS = 'EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG';
export const CASE_SIZE = 163;
const NETWORKS = ['devnet', 'mainnet-beta'];
const STATUSES = ['Open', 'Evidence finalized', 'Closed / refunded'];
const encoder = new TextEncoder();

export function depositLamports(input) {
  const match = /^(0|[1-9][0-9]*)(?:\.([0-9]{1,9}))?$/.exec(input.trim());
  if (!match || match[1] !== '0') throw Error('Enter a deposit between 0.001 and 0.01 SOL, with up to nine decimals.');
  const amount = BigInt((match[2] ?? '').padEnd(9, '0'));
  if (amount < 1_000_000n || amount > 10_000_000n) throw Error('The deposit must be between 0.001 and 0.01 SOL.');
  return amount;
}

export function formatSol(lamports) {
  const units = BigInt(lamports);
  const decimals = String(units % 1_000_000_000n).padStart(9, '0').replace(/0+$/, '');
  return `${units / 1_000_000_000n}${decimals ? '.' + decimals : ''} SOL`;
}

export function hex(bytes) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function transactionCommitment(network, signature) {
  if (!NETWORKS.includes(network)) throw Error('Unsupported evidence network.');
  return sha256(encoder.encode(`chaincase:transaction:v1\n${network}\n${signature}`));
}

export async function sha256(bytes) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
}

export function transactionError(error) {
  const message = error?.message || String(error);
  if (error?.code === 4001 || /user rejected|declined|user denied/i.test(message)) return 'Wallet approval was rejected.';
  if (/insufficient|0x1\b/i.test(message)) return 'Insufficient Devnet SOL for the deposit, rent or transaction fee.';
  return message;
}

export function walletAddress(provider) {
  return provider?.isConnected ? provider.publicKey?.toBase58() ?? null : null;
}

export function casePda(web3, program, owner, id) {
  return web3.PublicKey.findProgramAddressSync([encoder.encode('payment_case'), owner.toBytes(), id], program)[0];
}

export function caseInstruction(web3, idl, name, owner, address, args = {}) {
  const instruction = idl.instructions.find(item => item.name === name);
  const create = name === 'create_case';
  const data = new Uint8Array(8 + (create ? 57 : name === 'submit_evidence' ? 32 : 0));
  data.set(instruction.discriminator);
  if (create) {
    const network = NETWORKS.indexOf(args.network);
    if (network < 0) throw Error('Unsupported evidence network.');
    data.set(args.id, 8);
    data.set(args.hash, 24);
    data[56] = network;
    new DataView(data.buffer).setBigUint64(57, args.amount, true);
  } else if (name === 'submit_evidence') {
    data.set(args.hash, 8);
  }
  const keys = [
    { pubkey: owner, isSigner: true, isWritable: true },
    { pubkey: address, isSigner: false, isWritable: true },
  ];
  if (create) keys.push({ pubkey: web3.SystemProgram.programId, isSigner: false, isWritable: false });
  return new web3.TransactionInstruction({ programId: new web3.PublicKey(idl.address), keys, data });
}

export function decodeCase(web3, idl, pubkey, account) {
  const data = Uint8Array.from(account.data);
  const discriminator = idl.accounts.find(item => item.name === 'PaymentCase').discriminator;
  if (account.owner.toBase58() !== idl.address || data.length !== CASE_SIZE ||
      !discriminator.every((byte, index) => data[index] === byte)) throw Error('Invalid Payment Case account.');
  const view = new DataView(data.buffer);
  const owner = new web3.PublicKey(data.slice(8, 40));
  const id = data.slice(40, 56);
  const [expected, bump] = web3.PublicKey.findProgramAddressSync(
    [encoder.encode('payment_case'), owner.toBytes(), id], account.owner);
  const network = NETWORKS[data[128]];
  const status = STATUSES[data[129]];
  if (!pubkey.equals(expected) || bump !== data[162] || !network || !status) throw Error('Invalid Payment Case state.');
  return {
    address: pubkey.toBase58(),
    owner: owner.toBase58(),
    id: hex(id),
    transactionHash: hex(data.slice(56, 88)),
    evidenceHash: hex(data.slice(88, 120)),
    deposit: view.getBigUint64(120, true),
    network,
    status,
    open: data[129] === 0,
    closed: data[129] === 2,
    created: Number(view.getBigInt64(130, true)),
    updated: Number(view.getBigInt64(138, true)),
    finalized: Number(view.getBigInt64(146, true)),
    closedAt: Number(view.getBigInt64(154, true)),
  };
}

export async function loadCases(connection, web3, idl, owner, minContextSlot) {
  const rows = await connection.getProgramAccounts(new web3.PublicKey(idl.address), {
    commitment: 'confirmed',
    minContextSlot,
    filters: [{ dataSize: CASE_SIZE }, { memcmp: { offset: 8, bytes: owner.toBase58() } }],
  });
  return rows.map(({ pubkey, account }) => decodeCase(web3, idl, pubkey, account))
    .sort((left, right) => right.created - left.created);
}

export async function devnetConnection(web3, idl, configuredProgram) {
  if (configuredProgram !== idl.address) throw Error('The configured Devnet program and client IDL addresses differ.');
  const connection = new web3.Connection(DEVNET_RPC, { commitment: 'confirmed', disableRetryOnRateLimit: true });
  if (await connection.getGenesisHash() !== DEVNET_GENESIS) throw Error('The connection is not Solana Devnet.');
  const account = await connection.getAccountInfo(new web3.PublicKey(idl.address), 'confirmed');
  if (!account?.executable) throw Error('The configured program is not executable on Solana Devnet.');
  return connection;
}

export async function waitForConfirmation(connection, signature, validity) {
  const deadline = Date.now() + 75_000;
  while (Date.now() < deadline) {
    const { value: [status] } = await connection.getSignatureStatuses([signature], { searchTransactionHistory: true });
    if (status?.err) throw Error(`Transaction failed on Devnet: ${JSON.stringify(status.err)}`);
    if (['confirmed', 'finalized'].includes(status?.confirmationStatus)) return status.slot;
    if (!status && await connection.getBlockHeight('confirmed') > validity.lastValidBlockHeight) {
      throw Error('The blockhash expired before RPC confirmed this transaction. Check Explorer and refresh before retrying.');
    }
    await new Promise(resolve => setTimeout(resolve, 1300));
  }
  throw Error('Confirmation is still unknown. Check Explorer and refresh before retrying.');
}
