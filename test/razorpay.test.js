'use strict';
const test = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');
const { createApp } = require('../src/app');
const { createRazorpay } = require('../src/razorpay');

const KEY_SECRET = 'test_secret';
const WEBHOOK_SECRET = 'whsec';

// Fake Razorpay REST API.
function mockGateway() {
  const calls = [];
  let n = 0;
  const fetchImpl = async (url, opts) => {
    const body = opts.body ? JSON.parse(opts.body) : null;
    calls.push({ url, method: opts.method, body, auth: opts.headers.Authorization });
    const json = (o, status = 200) => ({ ok: status < 400, status, json: async () => o });
    if (url.endsWith('/orders')) return json({ id: `order_${++n}`, amount: body.amount, currency: 'INR', receipt: body.receipt });
    if (/\/payments\/[^/]+\/refund$/.test(url)) return json({ id: `rfnd_${++n}`, amount: body.amount });
    if (/\/payments\/[^/]+$/.test(url)) return json({ id: url.split('/').pop(), method: 'upi' });
    return json({ error: { description: 'not found' } }, 404);
  };
  return { calls, rzp: createRazorpay({ keyId: 'rzp_test_abc', keySecret: KEY_SECRET, webhookSecret: WEBHOOK_SECRET, fetchImpl }) };
}

const sig = (orderId, paymentId) => crypto.createHmac('sha256', KEY_SECRET).update(`${orderId}|${paymentId}`).digest('hex');

async function setup(t) {
  const gw = mockGateway();
  const { server, db } = createApp({ difficulty: 1, secret: 's', razorpay: gw.rzp });
  await new Promise((r) => server.listen(0, r));
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const call = async (p, { body, token, headers = {}, raw } = {}) => {
    const r = await fetch(base + p, { method: body || raw ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', ...headers, ...(token && { Authorization: `Bearer ${token}` }) }, body: raw ?? (body && JSON.stringify(body)) });
    return { status: r.status, body: await r.json() };
  };
  const farmer = (await call('/register', { body: { role: 'farmer', name: 'F', district: 'D', email: 'f@x.in', password: 'secret1' } })).body;
  const buyer = (await call('/register', { body: { role: 'consumer', name: 'B', district: 'D', email: 'b@x.in', password: 'secret1' } })).body;
  const p = (await call('/products', { token: farmer.token, body: { name: 'Rice', category: 'Grains', unit: 'kg', price: 60, stock: 10 } })).body;
  return { gw, db, call, farmer, buyer, p };
}

test('Razorpay checkout: create, verify, escrow, release', async (t) => {
  const { gw, call, farmer, buyer, p } = await setup(t);
  assert.strictEqual((await call('/meta')).body.payments.mode, 'razorpay');
  assert.strictEqual(buyer.user.balance, 0); // no demo credit in Razorpay mode

  const o = (await call('/orders', { token: buyer.token, body: { productId: p.id, quantity: 2, deliveryAddress: 'Kochi', phone: '9999999999' } })).body;
  assert.strictEqual(o.status, 'PENDING_PAYMENT');
  assert.strictEqual(o.checkout.amount, 12000); // paise
  assert.strictEqual(o.checkout.key, 'rzp_test_abc');
  assert.ok(gw.calls[0].auth.startsWith('Basic '));
  assert.strictEqual((await call(`/products/${p.id}`)).body.stock, 8); // reserved

  // Farmer does not see unpaid orders.
  assert.strictEqual((await call('/orders', { token: farmer.token })).body.length, 0);

  // Forged signature is rejected.
  const bad = await call(`/orders/${o.id}/pay`, { token: buyer.token, body: { razorpay_payment_id: 'pay_1', razorpay_order_id: o.rzpOrderId, razorpay_signature: 'f'.repeat(64) } });
  assert.strictEqual(bad.status, 400);
  // Signature for a different order is rejected.
  const other = await call(`/orders/${o.id}/pay`, { token: buyer.token, body: { razorpay_payment_id: 'pay_1', razorpay_order_id: 'order_x', razorpay_signature: sig('order_x', 'pay_1') } });
  assert.strictEqual(other.status, 400);

  const paid = (await call(`/orders/${o.id}/pay`, { token: buyer.token, body: { razorpay_payment_id: 'pay_1', razorpay_order_id: o.rzpOrderId, razorpay_signature: sig(o.rzpOrderId, 'pay_1') } })).body;
  assert.strictEqual(paid.status, 'PLACED');
  assert.strictEqual(paid.paymentMethod, 'upi');

  // Paying twice is a no-op.
  await call(`/orders/${o.id}/pay`, { token: buyer.token, body: { razorpay_payment_id: 'pay_1', razorpay_order_id: o.rzpOrderId, razorpay_signature: sig(o.rzpOrderId, 'pay_1') } });
  const trace = (await call(`/trace/${p.id}`)).body.map((x) => x.type);
  assert.deepStrictEqual(trace, ['PRODUCT_LISTED', 'ORDER_PAID']);

  await call(`/orders/${o.id}/ship`, { token: farmer.token, body: {} });
  await call(`/orders/${o.id}/deliver`, { token: buyer.token, body: {} });
  assert.strictEqual((await call('/me', { token: farmer.token })).body.balance, 120);
  assert.strictEqual((await call('/chain/verify')).body.valid, true);
});

test('Razorpay: farmer rejection refunds through the gateway', async (t) => {
  const { gw, call, farmer, buyer, p } = await setup(t);
  const o = (await call('/orders', { token: buyer.token, body: { productId: p.id, quantity: 1, deliveryAddress: 'Kochi' } })).body;
  await call(`/orders/${o.id}/pay`, { token: buyer.token, body: { razorpay_payment_id: 'pay_9', razorpay_order_id: o.rzpOrderId, razorpay_signature: sig(o.rzpOrderId, 'pay_9') } });
  const r = (await call(`/orders/${o.id}/reject`, { token: farmer.token, body: {} })).body;
  assert.strictEqual(r.status, 'REJECTED');
  const refund = gw.calls.find((c) => c.url.endsWith('/payments/pay_9/refund'));
  assert.strictEqual(refund.body.amount, 6000);
  assert.strictEqual((await call(`/products/${p.id}`)).body.stock, 10);
  assert.strictEqual((await call('/chain/verify')).body.valid, true);
});

test('Razorpay webhook marks order paid only with a valid signature', async (t) => {
  const { call, buyer, p } = await setup(t);
  const o = (await call('/orders', { token: buyer.token, body: { productId: p.id, quantity: 1, deliveryAddress: 'Kochi' } })).body;
  const payload = JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: { id: 'pay_w', order_id: o.rzpOrderId, method: 'card' } } } });
  const good = crypto.createHmac('sha256', WEBHOOK_SECRET).update(payload).digest('hex');
  assert.strictEqual((await call('/razorpay/webhook', { raw: payload, headers: { 'X-Razorpay-Signature': 'nope' } })).status, 400);
  assert.strictEqual((await call('/razorpay/webhook', { raw: payload, headers: { 'X-Razorpay-Signature': good } })).status, 200);
  const mine = (await call('/orders', { token: buyer.token })).body[0];
  assert.strictEqual(mine.status, 'PLACED');
  assert.strictEqual(mine.paymentMethod, 'card');
});

test('unpaid orders can be cancelled and expire, releasing stock', async (t) => {
  const { db, call, buyer, p } = await setup(t);
  const a = (await call('/orders', { token: buyer.token, body: { productId: p.id, quantity: 3, deliveryAddress: 'Kochi' } })).body;
  assert.strictEqual((await call(`/orders/${a.id}/cancel`, { token: buyer.token, body: {} })).body.status, 'CANCELLED');
  const b = (await call('/orders', { token: buyer.token, body: { productId: p.id, quantity: 4, deliveryAddress: 'Kochi' } })).body;
  db.orders.find((x) => x.id === b.id).createdAt -= 31 * 60 * 1000;
  assert.strictEqual((await call('/orders', { token: buyer.token })).body.length, 0);
  assert.strictEqual((await call(`/products/${p.id}`)).body.stock, 10);
});
