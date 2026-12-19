'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { createApp } = require('../src/app');

test('end-to-end marketplace, inbox and knowledge flow', async (t) => {
  const { server, chain } = createApp({ difficulty: 1, secret: 'test', officerCode: 'CODE', razorpay: null });
  await new Promise((r) => server.listen(0, r));
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const call = async (p, { body, token, method = body ? 'POST' : 'GET' } = {}) => {
    const r = await fetch(base + p, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
    return { status: r.status, body: await r.json() };
  };

  const farmer = (await call('/register', { body: { role: 'farmer', name: 'F', district: 'Thrissur', email: 'f@x.in', password: 'secret1' } })).body;
  const buyer = (await call('/register', { body: { role: 'consumer', name: 'B', district: 'Kochi', email: 'b@x.in', password: 'secret1' } })).body;
  assert.strictEqual(buyer.user.balance, 1000);

  assert.strictEqual((await call('/register', { body: { role: 'officer', name: 'O', district: 'Thrissur', email: 'o@x.in', password: 'secret1', officerCode: 'nope' } })).status, 403);
  const officer = (await call('/register', { body: { role: 'officer', name: 'O', district: 'Thrissur', email: 'o@x.in', password: 'secret1', officerCode: 'CODE' } })).body;
  assert.strictEqual((await call('/login', { body: { email: 'f@x.in', password: 'wrong' } })).status, 401);

  // Consumers cannot list produce
  assert.strictEqual((await call('/products', { token: buyer.token, body: { name: 'x', category: 'Fruits', unit: 'kg', price: 1, stock: 1 } })).status, 403);
  const p = (await call('/products', { token: farmer.token, body: { name: 'Banana', category: 'Fruits', unit: 'kg', price: 50, stock: 10 } })).body;
  assert.ok(p.listingTx);

  assert.strictEqual((await call('/orders', { token: buyer.token, body: { productId: p.id, quantity: 11, deliveryAddress: 'here' } })).status, 400);
  const o = (await call('/orders', { token: buyer.token, body: { productId: p.id, quantity: 4, deliveryAddress: 'here' } })).body;
  assert.strictEqual(o.total, 200);
  assert.strictEqual((await call('/me', { token: buyer.token })).body.balance, 800);
  assert.strictEqual((await call(`/products/${p.id}`)).body.stock, 6);

  assert.strictEqual((await call(`/orders/${o.id}/deliver`, { token: buyer.token, body: {} })).status, 409);
  assert.strictEqual((await call(`/orders/${o.id}/ship`, { token: farmer.token, body: {} })).body.status, 'SHIPPED');
  assert.strictEqual((await call(`/orders/${o.id}/deliver`, { token: buyer.token, body: {} })).body.status, 'DELIVERED');
  assert.strictEqual((await call('/me', { token: farmer.token })).body.balance, 200);

  const trace = (await call(`/trace/${p.id}`)).body.map((x) => x.type);
  assert.deepStrictEqual(trace, ['PRODUCT_LISTED', 'ORDER_PLACED', 'ORDER_SHIPPED', 'ORDER_DELIVERED']);
  assert.strictEqual((await call('/chain/verify')).body.valid, true);
  assert.ok(chain.chain.length >= 6);

  // Krishibhavan inbox: district targeting + read state
  assert.strictEqual((await call('/notices', { token: farmer.token, body: { type: 'scheme', title: 't', body: 'b' } })).status, 403);
  await call('/notices', { token: officer.token, body: { type: 'scheme', title: 'Local scheme', body: 'b' } });
  await call('/notices', { token: officer.token, body: { type: 'alert', title: 'State alert', body: 'b', allDistricts: true } });
  let inbox = (await call('/notices', { token: farmer.token })).body;
  assert.strictEqual(inbox.notices.length, 2);
  assert.strictEqual(inbox.unread, 2);
  await call(`/notices/${inbox.notices[0].id}/read`, { token: farmer.token, body: {} });
  assert.strictEqual((await call('/notices', { token: farmer.token })).body.unread, 1);
  assert.strictEqual((await call('/notices', { token: buyer.token })).status, 403); // inbox is for farmers

  // Knowledge hub
  const k = (await call('/knowledge?type=seed')).body;
  assert.ok(k.length >= 3 && k.every((a) => a.type === 'seed'));
  assert.ok((await call('/knowledge?q=drip')).body.some((a) => a.id === 'drip-fertigation'));
  assert.ok((await call('/knowledge/sri')).body.body.length > 0);
});

test('countable units require whole-number quantities', async (t) => {
  const { server } = createApp({ difficulty: 1, secret: 'test', razorpay: null });
  await new Promise((r) => server.listen(0, r));
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const call = async (p, body, token) => {
    const r = await fetch(base + p, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
    return { status: r.status, body: await r.json() };
  };
  const farmer = (await call('/register', { role: 'farmer', name: 'F', district: 'D', email: 'f@x.in', password: 'secret1' })).body.token;
  const buyer = (await call('/register', { role: 'consumer', name: 'B', district: 'D', email: 'b@x.in', password: 'secret1' })).body.token;
  const coconut = (await call('/products', { name: 'Tender coconut', category: 'Fruits', unit: 'piece', price: 40, stock: 10 }, farmer)).body;
  const milk = (await call('/products', { name: 'Milk', category: 'Dairy', unit: 'litre', price: 50, stock: 10 }, farmer)).body;
  const rice = (await call('/products', { name: 'Rice', category: 'Grains', unit: 'Kilogram', price: 60, stock: 10 }, farmer)).body;
  assert.strictEqual(coconut.wholeUnits, true);
  assert.strictEqual(milk.wholeUnits, false);
  assert.strictEqual((await call('/orders', { productId: coconut.id, quantity: 0.5, deliveryAddress: 'here' }, buyer)).status, 400);
  assert.strictEqual((await call('/orders', { productId: coconut.id, quantity: 2, deliveryAddress: 'here' }, buyer)).body.total, 80);
  assert.strictEqual((await call('/orders', { productId: milk.id, quantity: 0.5, deliveryAddress: 'here' }, buyer)).body.total, 25);
  assert.strictEqual(rice.wholeUnits, false);
  assert.strictEqual((await call('/orders', { productId: rice.id, quantity: 1.5, deliveryAddress: 'here' }, buyer)).body.total, 90);
});

test('harvest dates on produce: validated, future allowed, editable and recorded on the ledger', async (t) => {
  const { server, chain } = createApp({ difficulty: 1, secret: 'test', razorpay: null });
  await new Promise((r) => server.listen(0, r));
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const call = async (p, body, token, method) => {
    const r = await fetch(base + p, { method: method || (body ? 'POST' : 'GET'), headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
    return { status: r.status, body: await r.json() };
  };
  const farmer = (await call('/register', { role: 'farmer', name: 'F', district: 'D', email: 'f@x.in', password: 'secret1' })).body.token;
  const other = (await call('/register', { role: 'farmer', name: 'G', district: 'D', email: 'g@x.in', password: 'secret1' })).body.token;
  const item = { name: 'Mango', category: 'Fruits', unit: 'kg', price: 120, stock: 50 };
  const iso = (days) => new Date(Date.now() + days * 864e5).toISOString().slice(0, 10);
  for (const bad of ['2026-02-30', 'tomorrow', '12/03/2026', iso(365 * 3), iso(-365 * 6)]) {
    assert.strictEqual((await call('/products', { ...item, harvestDate: bad }, farmer)).status, 400, bad);
  }
  const planned = (await call('/products', { ...item, harvestDate: iso(90) }, farmer)).body;
  assert.strictEqual(planned.harvestDate, iso(90));
  assert.strictEqual((await call('/products', item, farmer)).body.harvestDate, '');
  const listed = chain.transactionsWhere((x) => x.type === 'PRODUCT_LISTED' && x.data.productId === planned.id)[0];
  assert.strictEqual(listed.data.harvestDate, iso(90));

  const moved = (await call(`/products/${planned.id}`, { harvestDate: iso(-2) }, farmer, 'PATCH')).body;
  assert.strictEqual(moved.harvestDate, iso(-2));
  assert.deepStrictEqual((await call(`/trace/${planned.id}`)).body.map((x) => x.type), ['PRODUCT_LISTED', 'HARVEST_DATE_UPDATED']);
  await call(`/products/${planned.id}`, { harvestDate: iso(-2), price: 130 }, farmer, 'PATCH'); // unchanged date: no new harvest record
  assert.deepStrictEqual((await call(`/trace/${planned.id}`)).body.map((x) => x.type), ['PRODUCT_LISTED', 'HARVEST_DATE_UPDATED', 'PRICE_UPDATED']);
  assert.strictEqual((await call(`/products/${planned.id}`, { harvestDate: 'soon' }, farmer, 'PATCH')).status, 400);
  assert.strictEqual((await call(`/products/${planned.id}`, { harvestDate: iso(1) }, other, 'PATCH')).status, 404);
  assert.strictEqual((await call('/chain/verify')).body.valid, true);
});
