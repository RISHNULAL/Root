'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { Blockchain, createWallet, signTransaction, verifyTransaction } = require('../src/blockchain');

test('signed transactions verify, tampered ones do not', () => {
  const w = createWallet();
  const tx = signTransaction({ type: 'PRODUCT_LISTED', data: { productId: 'p1', price: 10 } }, w);
  assert.ok(verifyTransaction(tx));
  assert.ok(!verifyTransaction({ ...tx, data: { productId: 'p1', price: 1 } }));
  const other = createWallet();
  assert.ok(!verifyTransaction({ ...tx, publicKey: other.publicKey }));
});

test('escrow: placed → delivered releases funds to seller', () => {
  const chain = new Blockchain({ difficulty: 2 });
  const buyer = createWallet();
  const seller = createWallet();
  chain.commit([signTransaction({ type: 'FAUCET', data: { to: buyer.address, amount: 100 } })]);
  chain.commit([signTransaction({ type: 'ORDER_PLACED', data: { orderId: 'o1', total: 40, seller: seller.address } }, buyer)]);
  assert.strictEqual(chain.balanceOf(buyer.address), 60);
  assert.strictEqual(chain.balanceOf(seller.address), 0);
  assert.throws(() => chain.commit([signTransaction({ type: 'ORDER_DELIVERED', data: { orderId: 'o1' } }, seller)]), /Only the buyer/);
  chain.commit([signTransaction({ type: 'ORDER_DELIVERED', data: { orderId: 'o1' } }, buyer)]);
  assert.strictEqual(chain.balanceOf(seller.address), 40);
  assert.deepStrictEqual(chain.verify(), { valid: true, blocks: 4 });
});

test('cannot spend more than balance or forge system credits', () => {
  const chain = new Blockchain({ difficulty: 1 });
  const buyer = createWallet();
  assert.throws(() => chain.commit([signTransaction({ type: 'ORDER_PLACED', data: { orderId: 'o', total: 5, seller: 'x' } }, buyer)]), /Insufficient/);
  const forged = signTransaction({ type: 'FAUCET', data: { to: buyer.address, amount: 1e6 } }, buyer);
  assert.throws(() => chain.commit([forged]));
});

test('rejection refunds buyer', () => {
  const chain = new Blockchain({ difficulty: 1 });
  const buyer = createWallet(); const seller = createWallet();
  chain.commit([signTransaction({ type: 'FAUCET', data: { to: buyer.address, amount: 50 } })]);
  chain.commit([signTransaction({ type: 'ORDER_PLACED', data: { orderId: 'o', total: 50, seller: seller.address } }, buyer)]);
  chain.commit([signTransaction({ type: 'ORDER_REJECTED', data: { orderId: 'o' } }, seller)]);
  assert.strictEqual(chain.balanceOf(buyer.address), 50);
});

test('tampering with a past block is detected', () => {
  const chain = new Blockchain({ difficulty: 2 });
  const w = createWallet();
  chain.commit([signTransaction({ type: 'FAUCET', data: { to: w.address, amount: 10 } })]);
  chain.commit([signTransaction({ type: 'PRODUCT_LISTED', data: { productId: 'p', price: 5 } }, w)]);
  chain.chain[1].transactions[0].data.amount = 9999;
  const r = chain.verify();
  assert.strictEqual(r.valid, false);
  assert.strictEqual(r.block, 1);
});
