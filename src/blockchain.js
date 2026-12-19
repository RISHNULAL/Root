'use strict';
// A small, self-contained proof-of-work blockchain used as the marketplace's
// tamper-evident ledger. Every transaction is signed with the sender's
// Ed25519 key; every block links to the previous block's hash.

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const SYSTEM = 'SYSTEM';

// Deterministic JSON (sorted keys) so hashes and signatures are reproducible.
function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object') {
    return '{' + Object.keys(value).sort()
      .map((k) => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}';
  }
  return JSON.stringify(value);
}

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

function createWallet() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const pub = publicKey.export({ type: 'spki', format: 'pem' });
  return {
    publicKey: pub,
    privateKey: privateKey.export({ type: 'pkcs8', format: 'pem' }),
    address: addressOf(pub),
  };
}

function addressOf(publicKeyPem) {
  return '0x' + sha256(publicKeyPem).slice(0, 40);
}

function txPayload(tx) {
  return canonical({ type: tx.type, from: tx.from, data: tx.data, timestamp: tx.timestamp });
}

function signTransaction({ type, data }, wallet) {
  const tx = { type, from: wallet ? wallet.address : SYSTEM, data, timestamp: Date.now() };
  if (wallet) {
    tx.publicKey = wallet.publicKey;
    tx.signature = crypto.sign(null, Buffer.from(txPayload(tx)), wallet.privateKey).toString('base64');
  }
  tx.id = sha256(txPayload(tx) + (tx.signature || ''));
  return tx;
}

function verifyTransaction(tx) {
  if (tx.id !== sha256(txPayload(tx) + (tx.signature || ''))) return false;
  // System transactions are committed only by the server (welcome credits,
  // payments confirmed by the payment gateway).
  const systemOnly = ['FAUCET', 'GENESIS', 'ORDER_PAID'].includes(tx.type);
  if (tx.from === SYSTEM) return systemOnly;
  if (systemOnly) return false; // users can never mint credits
  if (!tx.publicKey || !tx.signature) return false;
  if (addressOf(tx.publicKey) !== tx.from) return false;
  try {
    return crypto.verify(null, Buffer.from(txPayload(tx)), tx.publicKey, Buffer.from(tx.signature, 'base64'));
  } catch {
    return false;
  }
}

function hashBlock(b) {
  return sha256(canonical({
    index: b.index, timestamp: b.timestamp, previousHash: b.previousHash,
    nonce: b.nonce, transactions: b.transactions,
  }));
}

class Blockchain {
  constructor({ difficulty = 3, file = null } = {}) {
    this.difficulty = difficulty;
    this.file = file;
    this.chain = null;
    if (file && fs.existsSync(file)) {
      const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
      this.difficulty = saved.difficulty;
      this.chain = saved.chain;
    }
    if (!this.chain) {
      this.chain = [this.#mine(0, '0'.repeat(64), [signTransaction({ type: 'GENESIS', data: { note: 'Farmer Marketplace ledger' } })])];
      this.#save();
    }
    this.state = this.#replay();
  }

  #mine(index, previousHash, transactions) {
    const block = { index, timestamp: Date.now(), previousHash, nonce: 0, transactions };
    const prefix = '0'.repeat(this.difficulty);
    block.hash = hashBlock(block);
    while (!block.hash.startsWith(prefix)) {
      block.nonce++;
      block.hash = hashBlock(block);
    }
    return block;
  }

  #save() {
    if (!this.file) return;
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = this.file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify({ difficulty: this.difficulty, chain: this.chain }));
    fs.renameSync(tmp, this.file);
  }

  // Derive balances and escrow from the transaction history.
  #replay(chain = this.chain) {
    const state = { balances: {}, escrow: {} };
    for (const block of chain) for (const tx of block.transactions) applyTx(state, tx);
    return state;
  }

  get latest() { return this.chain[this.chain.length - 1]; }

  balanceOf(address) { return this.state.balances[address] || 0; }

  // Validate, mine and append a block holding the given transactions.
  commit(transactions) {
    const draft = structuredClone(this.state);
    for (const tx of transactions) {
      if (!verifyTransaction(tx)) throw new Error('Invalid transaction signature');
      applyTx(draft, tx, true);
    }
    const block = this.#mine(this.latest.index + 1, this.latest.hash, transactions);
    this.chain.push(block);
    this.state = draft;
    this.#save();
    return block;
  }

  verify() {
    const prefix = '0'.repeat(this.difficulty);
    for (let i = 0; i < this.chain.length; i++) {
      const b = this.chain[i];
      if (b.hash !== hashBlock(b)) return { valid: false, block: i, reason: 'Block hash mismatch (data altered)' };
      if (!b.hash.startsWith(prefix)) return { valid: false, block: i, reason: 'Proof of work missing' };
      if (i > 0 && b.previousHash !== this.chain[i - 1].hash) return { valid: false, block: i, reason: 'Broken link to previous block' };
      for (const tx of b.transactions) {
        if (!verifyTransaction(tx)) return { valid: false, block: i, reason: `Bad signature on tx ${tx.id.slice(0, 12)}` };
      }
    }
    try {
      const s = { balances: {}, escrow: {} };
      for (const b of this.chain) for (const tx of b.transactions) applyTx(s, tx, true);
    } catch (e) {
      return { valid: false, reason: 'Ledger rules violated: ' + e.message };
    }
    return { valid: true, blocks: this.chain.length };
  }

  transactionsWhere(pred) {
    const out = [];
    for (const b of this.chain) for (const tx of b.transactions) if (pred(tx)) out.push({ ...tx, block: b.index, blockHash: b.hash });
    return out;
  }
}

// Ledger rules. With strict=true, rule violations throw.
function applyTx(state, tx, strict = false) {
  const bal = state.balances;
  const fail = (m) => { if (strict) throw new Error(m); };
  const d = tx.data;
  switch (tx.type) {
    case 'FAUCET':
      bal[d.to] = (bal[d.to] || 0) + d.amount;
      break;
    case 'ORDER_PLACED': {
      if (!(d.total > 0)) return fail('Order total must be positive');
      if ((bal[tx.from] || 0) < d.total) return fail('Insufficient balance');
      if (state.escrow[d.orderId]) return fail('Duplicate order');
      bal[tx.from] -= d.total;
      state.escrow[d.orderId] = { buyer: tx.from, seller: d.seller, amount: d.total, status: 'HELD' };
      break;
    }
    case 'ORDER_PAID': {
      // Paid through an external gateway (Razorpay): funds held by the platform.
      if (!(d.total > 0)) return fail('Order total must be positive');
      if (state.escrow[d.orderId]) return fail('Duplicate order');
      state.escrow[d.orderId] = { buyer: d.buyer, seller: d.seller, amount: d.total, status: 'HELD', external: true };
      break;
    }
    case 'ORDER_DELIVERED': {
      const e = state.escrow[d.orderId];
      if (!e || e.status !== 'HELD') return fail('No funds in escrow for this order');
      if (e.buyer !== tx.from) return fail('Only the buyer can confirm delivery');
      bal[e.seller] = (bal[e.seller] || 0) + e.amount;
      e.status = 'RELEASED';
      break;
    }
    case 'ORDER_REJECTED': {
      const e = state.escrow[d.orderId];
      if (!e || e.status !== 'HELD') return fail('No funds in escrow for this order');
      if (e.seller !== tx.from) return fail('Only the seller can reject an order');
      if (!e.external) bal[e.buyer] = (bal[e.buyer] || 0) + e.amount; // gateway refunds happen off-chain
      e.status = 'REFUNDED';
      break;
    }
    default:
      // Record-only transactions (GENESIS, PRODUCT_LISTED, ORDER_SHIPPED, ...)
      break;
  }
}

module.exports = { Blockchain, createWallet, signTransaction, verifyTransaction, addressOf, canonical, sha256, SYSTEM };
