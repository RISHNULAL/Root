'use strict';
// HTTP API + static file server. No external dependencies.

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Blockchain, createWallet, signTransaction, sha256 } = require('./blockchain');
const { createRazorpay } = require('./razorpay');
const { Store } = require('./store');
const knowledge = require('./knowledge');
const { registerCommunity, matches, parseYouTubeId, VETERAN_YEARS } = require('./community');
const { registerVideos, INTEREST_FIELDS } = require('./videos');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png',
  '.webmanifest': 'application/manifest+json', '.mp4': 'video/mp4', '.webm': 'video/webm',
};
const ROLES = ['farmer', 'consumer', 'officer', 'mentor', 'vendor', 'developer'];
const CATEGORIES = ['Fruits', 'Vegetables', 'Grains', 'Seeds', 'Agri-Rentals', 'Spices', 'Dairy', 'Other'];
const NOTICE_TYPES = ['scheme', 'alert', 'update'];
const STARTER_CREDIT = 1000;
const PENDING_TTL = 30 * 60 * 1000;
const COUNTABLE_UNITS = /^(pieces?|pcs?|nos?|numbers?|dozens?|bunch(es)?|bundles?|packs?|packets?|box(es)?|bags?|sacks?|crates?|trays?|bottles?|jars?|heads?|each|units?)\.?$/i;
const wholeUnits = (unit) => COUNTABLE_UNITS.test(String(unit || '').trim());

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function createApp({ dataDir = null, difficulty = 3, secret, officerCode = 'KRISHI-DEMO', developerCode = 'ROOT-DEV', razorpay = undefined } = {}) {
  if (razorpay === undefined) {
    razorpay = createRazorpay({
      keyId: process.env.RAZORPAY_KEY_ID, keySecret: process.env.RAZORPAY_KEY_SECRET,
      webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET,
    });
  }
  const chain = new Blockchain({ difficulty, file: dataDir && path.join(dataDir, 'chain.json') });
  const db = new Store(dataDir && path.join(dataDir, 'db.json'));
  const key = secret || loadSecret(dataDir);

  // ---------- helpers ----------
  const id = () => crypto.randomBytes(8).toString('hex');
  const hashPassword = (pw, salt = crypto.randomBytes(16).toString('hex')) =>
    salt + ':' + crypto.scryptSync(pw, salt, 32).toString('hex');
  const checkPassword = (pw, stored) => {
    const [salt, h] = stored.split(':');
    const a = Buffer.from(h, 'hex');
    const b = crypto.scryptSync(pw, salt, 32);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  };
  const sign = (s) => crypto.createHmac('sha256', key).update(s).digest('base64url');
  const issueToken = (uid) => {
    const body = `${uid}.${Date.now() + 7 * 864e5}`;
    return `${body}.${sign(body)}`;
  };
  const userFromToken = (token) => {
    if (!token) return null;
    const [uid, exp, sig] = token.split('.');
    if (!sig || sign(`${uid}.${exp}`) !== sig || Number(exp) < Date.now()) return null;
    return db.users.find((u) => u.id === uid) || null;
  };
  const wallet = (u) => ({ address: u.address, publicKey: u.publicKey, privateKey: u.privateKey });
  const publicUser = (u) => ({
    id: u.id, name: u.name, email: u.email, role: u.role, district: u.district,
    subDistrict: u.subDistrict || '', place: u.place || '',
    farmName: u.farmName || '', address: u.address, balance: chain.balanceOf(u.address),
    yearsFarming: u.yearsFarming ?? null, crops: u.crops || [], interests: u.interests || [], bio: u.bio || '',
    veteran: u.role === 'farmer' && Number(u.yearsFarming) >= VETERAN_YEARS,
    isMentor: u.role === 'mentor' || (u.role === 'farmer' && Number(u.yearsFarming) >= VETERAN_YEARS),
  });
  const userName = (uid) => (db.users.find((u) => u.id === uid) || {}).name;

  // Text is stored NFC-normalised (Malayalam and other Indic input can arrive decomposed);
  // limits count characters (code points), not UTF-16 units.
  const str = (v, name, { max = 200, required = true, normalize = true } = {}) => {
    if (v === undefined || v === null || v === '') {
      if (required) throw new HttpError(400, `${name} is required`);
      return '';
    }
    if (typeof v !== 'string') throw new HttpError(400, `${name} must be text`);
    const t = (normalize ? v.normalize('NFC') : v).trim();
    if (required && !t) throw new HttpError(400, `${name} is required`);
    if ([...t].length > max) throw new HttpError(400, `${name} is too long (max ${max} characters)`);
    return t;
  };
  // Harvest dates: YYYY-MM-DD, a real calendar date, up to 5 years back or 2 years ahead (planned harvests).
  const harvestDate = (v) => {
    const s = str(v, 'Harvest date', { max: 10, required: false });
    if (!s) return '';
    const d = new Date(s + 'T00:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s) throw new HttpError(400, 'Harvest date must be a valid date');
    const years = (d - Date.now()) / (365.25 * 864e5);
    if (years < -5 || years > 2) throw new HttpError(400, 'Harvest date must be within the last 5 years or the next 2 years');
    return s;
  };
  const num = (v, name, { min = 0, integer = false } = {}) => {
    const n = Number(v);
    if (!Number.isFinite(n) || n < min || (integer && !Number.isInteger(n))) throw new HttpError(400, `${name} must be a ${integer ? 'whole ' : ''}number ≥ ${min}`);
    return Math.round(n * 100) / 100;
  };
  const need = (user, ...roles) => {
    if (!user) throw new HttpError(401, 'Please sign in');
    if (roles.length && !roles.includes(user.role)) throw new HttpError(403, `Only ${roles.join('/')} accounts can do this`);
  };

  // ---------- routes ----------
  const routes = [];
  const route = (method, pattern, handler) => {
    const keys = [];
    const re = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '$');
    routes.push({ method, re, keys, handler });
  };

  route('POST', '/api/register', ({ body }) => {
    const role = str(body.role, 'Role');
    if (!ROLES.includes(role)) throw new HttpError(400, 'Unknown role');
    if (role === 'officer' && body.officerCode !== officerCode) throw new HttpError(403, 'Invalid Krishibhavan officer code');
    if (role === 'developer' && body.developerCode !== developerCode) throw new HttpError(403, 'Invalid developer access code');
    const email = str(body.email, 'Email').toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new HttpError(400, 'Enter a valid email');
    if (db.users.some((u) => u.email === email)) throw new HttpError(409, 'An account with this email already exists');
    const password = str(body.password, 'Password', { normalize: false });
    if (password.length < 6) throw new HttpError(400, 'Password must be at least 6 characters');
    const w = createWallet();
    const user = {
      id: id(), name: str(body.name, 'Name', { max: 80 }), email, role,
      district: str(body.district, 'District', { max: 60 }),
      subDistrict: str(body.subDistrict, 'Sub-District', { max: 80, required: false }),
      place: str(body.place, 'Place', { max: 100, required: false }),
      farmName: ['farmer', 'vendor', 'mentor'].includes(role) ? str(body.farmName, 'Farm / Store name', { max: 80, required: false }) : '',
      password: hashPassword(password), createdAt: Date.now(), ...w,
    };
    community.applyProfile(user, body);
    db.users.push(user);
    db.save();
    if (role === 'consumer' && !razorpay) {
      chain.commit([signTransaction({ type: 'FAUCET', data: { to: user.address, amount: STARTER_CREDIT, reason: 'Welcome credit' } })]);
    }
    return { status: 201, body: { token: issueToken(user.id), user: publicUser(user) } };
  });

  route('POST', '/api/login', ({ body }) => {
    const email = str(body.email, 'Email').toLowerCase();
    const user = db.users.find((u) => u.email === email);
    if (!user || !checkPassword(String(body.password || ''), user.password)) throw new HttpError(401, 'Wrong email or password');
    let changed = false;
    const d = str(body.district, 'District', { max: 60, required: false });
    const sd = str(body.subDistrict, 'Sub-District', { max: 80, required: false });
    if (d && (!user.district || body.updateLocation)) { user.district = d; changed = true; }
    if (sd && (!user.subDistrict || body.updateLocation)) { user.subDistrict = sd; changed = true; }
    if (changed) db.save();
    return { body: { token: issueToken(user.id), user: publicUser(user) } };
  });

  route('GET', '/api/me', ({ user }) => { need(user); return { body: publicUser(user) }; });

  route('GET', '/api/health', () => ({ body: { ok: true, blocks: chain.chain.length } }));

  route('GET', '/api/meta', () => {
    const districts = [...new Set(db.users.map((u) => u.district).filter(Boolean))].sort();
    const subDistricts = [...new Set(db.users.map((u) => u.subDistrict).filter(Boolean))].sort();
    return { body: {
      categories: CATEGORIES, noticeTypes: NOTICE_TYPES, roles: ROLES, districts, subDistricts, interestFields: INTEREST_FIELDS,
      payments: razorpay ? { mode: 'razorpay', testMode: razorpay.testMode, keyId: razorpay.keyId } : { mode: 'wallet' },
    } };
  });

  // ----- marketplace -----
  const productView = (p) => {
    const farmer = db.users.find((u) => u.id === p.farmerId) || {};
    return {
      ...p, photos: p.photos || [], wholeUnits: wholeUnits(p.unit),
      ...(p.youtubeUrl && { youtubeUrl: p.youtubeUrl, youtubeId: p.youtubeId || parseYouTubeId(p.youtubeUrl) }),
      farmerName: farmer.name, farmName: farmer.farmName, farmerAddress: farmer.address,
      sellerRole: farmer.role || 'farmer',
      subDistrict: p.subDistrict || farmer.subDistrict || '',
      place: p.place || farmer.place || '',
      isSeedSeller: p.category === 'Seeds' || farmer.role === 'vendor',
    };
  };

  route('GET', '/api/products', ({ query }) => {
    const q = query.get('q') || '';
    const cat = query.get('category');
    const district = query.get('district');
    const subDistrict = query.get('subDistrict');
    const seedsCorner = query.get('seedsCorner') === '1';
    const farmerId = query.get('farmer');
    const list = db.products
      .filter((p) => (farmerId ? p.farmerId === farmerId : p.active && p.stock > 0))
      .filter((p) => !cat || p.category === cat)
      .filter((p) => !district || p.district.toLowerCase() === district.toLowerCase())
      .filter((p) => {
        if (!subDistrict && !seedsCorner) return true;
        const seller = db.users.find((u) => u.id === p.farmerId) || {};
        if (subDistrict && (p.subDistrict || seller.subDistrict || '').toLowerCase() !== subDistrict.toLowerCase()) return false;
        if (seedsCorner && p.category !== 'Seeds' && seller.role !== 'vendor') return false;
        return true;
      })
      .filter((p) => matches(q, p.name, p.description, p.district, p.subDistrict || '', userName(p.farmerId) || ''))
      .sort((a, b) => b.createdAt - a.createdAt)
      .map(productView);
    return { body: list };
  });

  route('GET', '/api/products/:id', ({ params }) => {
    const p = db.products.find((x) => x.id === params.id);
    if (!p) throw new HttpError(404, 'Product not found');
    return { body: productView(p) };
  });

  route('POST', '/api/products', ({ user, body }) => {
    need(user, 'farmer', 'vendor');
    const category = str(body.category, 'Category');
    if (!CATEGORIES.includes(category)) throw new HttpError(400, 'Unknown category');
    const photos = community.takePhotos(user, body.photos, 4);
    const ytRaw = str(body.youtubeUrl, 'YouTube URL', { max: 300, required: false });
    const youtubeId = ytRaw ? parseYouTubeId(ytRaw) : null;
    if (ytRaw && !youtubeId) throw new HttpError(400, 'Enter a valid YouTube link');
    const p = {
      id: id(), farmerId: user.id, name: str(body.name, 'Name', { max: 80 }), category,
      description: str(body.description, 'Description', { max: 600, required: false }),
      unit: str(body.unit, 'Unit', { max: 20 }), price: num(body.price, 'Price', { min: 0.01 }),
      stock: num(body.stock, 'Stock', { min: 0 }), harvestDate: harvestDate(body.harvestDate),
      organic: Boolean(body.organic), photos,
      ...(youtubeId && { youtubeUrl: `https://www.youtube.com/watch?v=${youtubeId}`, youtubeId }),
      district: user.district, subDistrict: user.subDistrict || '', place: user.place || '',
      active: true, createdAt: Date.now(),
    };
    const block = chain.commit([signTransaction({ type: 'PRODUCT_LISTED', data: {
      productId: p.id, name: p.name, category: p.category, unit: p.unit, price: p.price,
      harvestDate: p.harvestDate, organic: p.organic, district: p.district, farm: user.farmName || user.name,
    } }, wallet(user))]);
    p.listingTx = block.transactions[0].id;
    db.products.push(p);
    db.save();
    return { status: 201, body: productView(p) };
  });

  route('PATCH', '/api/products/:id', ({ user, body, params }) => {
    need(user, 'farmer', 'vendor');
    const p = db.products.find((x) => x.id === params.id && x.farmerId === user.id);
    if (!p) throw new HttpError(404, 'Product not found');
    if (body.price !== undefined) p.price = num(body.price, 'Price', { min: 0.01 });
    if (body.stock !== undefined) p.stock = num(body.stock, 'Stock', { min: 0 });
    if (body.active !== undefined) p.active = Boolean(body.active);
    if (body.youtubeUrl !== undefined) {
      const ytRaw = str(body.youtubeUrl, 'YouTube URL', { max: 300, required: false });
      const youtubeId = ytRaw ? parseYouTubeId(ytRaw) : null;
      if (ytRaw && !youtubeId) throw new HttpError(400, 'Enter a valid YouTube link');
      if (youtubeId) { p.youtubeUrl = `https://www.youtube.com/watch?v=${youtubeId}`; p.youtubeId = youtubeId; }
      else { delete p.youtubeUrl; delete p.youtubeId; }
    }
    const newHarvest = body.harvestDate === undefined ? p.harvestDate : harvestDate(body.harvestDate);
    if (body.price !== undefined) {
      chain.commit([signTransaction({ type: 'PRICE_UPDATED', data: { productId: p.id, price: p.price } }, wallet(user))]);
    }
    if (newHarvest !== (p.harvestDate || '')) {
      p.harvestDate = newHarvest;
      chain.commit([signTransaction({ type: 'HARVEST_DATE_UPDATED', data: { productId: p.id, harvestDate: p.harvestDate } }, wallet(user))]);
    }
    db.save();
    return { body: productView(p) };
  });

  // ----- orders (escrow on chain; paid by Razorpay or demo wallet) -----
  const orderView = (o) => ({ ...o, buyerName: userName(o.buyerId), farmerName: userName(o.farmerId) });
  const restock = (o) => {
    const p = db.products.find((x) => x.id === o.productId);
    if (p) p.stock = Math.round((p.stock + o.quantity) * 100) / 100;
  };
  const record = (o, tx) => {
    const block = chain.commit([tx]);
    o.txs.push({ type: tx.type, id: block.transactions[0].id, block: block.index });
  };

  // Unpaid Razorpay orders hold stock for PENDING_TTL, then are released.
  const sweepPending = () => {
    let changed = false;
    for (const o of db.orders) {
      if (o.status === 'PENDING_PAYMENT' && Date.now() - o.createdAt > PENDING_TTL) {
        o.status = 'EXPIRED'; restock(o); changed = true;
      }
    }
    if (changed) db.save();
  };

  // Idempotently mark a Razorpay order as paid and lock funds in on-chain escrow.
  const markPaid = (o, paymentId, method) => {
    if (o.status !== 'PENDING_PAYMENT' && o.status !== 'EXPIRED') return o;
    if (o.status === 'EXPIRED') {
      // Paid just after expiry: take the stock back if it is still there.
      const p = db.products.find((x) => x.id === o.productId);
      if (p) p.stock = Math.round((p.stock - o.quantity) * 100) / 100;
    }
    const farmer = db.users.find((u) => u.id === o.farmerId);
    const buyer = db.users.find((u) => u.id === o.buyerId);
    record(o, signTransaction({ type: 'ORDER_PAID', data: {
      orderId: o.id, productId: o.productId, quantity: o.quantity, price: o.price, total: o.total,
      buyer: buyer.address, seller: farmer.address, gateway: 'razorpay', paymentRef: sha256(paymentId).slice(0, 16),
    } }));
    Object.assign(o, { status: 'PLACED', paymentId, paymentMethod: method || null, paidAt: Date.now() });
    db.save();
    return o;
  };

  route('GET', '/api/orders', ({ user }) => {
    need(user, 'farmer', 'vendor', 'consumer');
    sweepPending();
    const list = ['farmer', 'vendor'].includes(user.role)
      ? db.orders.filter((o) => o.farmerId === user.id && !['PENDING_PAYMENT', 'EXPIRED', 'CANCELLED'].includes(o.status))
      : db.orders.filter((o) => o.buyerId === user.id && !['EXPIRED', 'CANCELLED'].includes(o.status));
    return { body: list.sort((a, b) => b.createdAt - a.createdAt).map(orderView) };
  });

  route('POST', '/api/orders', async ({ user, body }) => {
    need(user, 'consumer');
    sweepPending();
    const p = db.products.find((x) => x.id === body.productId && x.active);
    if (!p) throw new HttpError(404, 'Product not available');
    const qty = wholeUnits(p.unit) ? num(body.quantity, 'Quantity', { min: 1, integer: true }) : num(body.quantity, 'Quantity', { min: 0.01 });
    if (qty > p.stock) throw new HttpError(400, `Only ${p.stock} ${p.unit} in stock`);
    const total = Math.round(qty * p.price * 100) / 100;
    if (razorpay && total < 1) throw new HttpError(400, 'Minimum order value is ₹1');
    const farmer = db.users.find((u) => u.id === p.farmerId);
    const o = {
      id: id(), productId: p.id, productName: p.name, unit: p.unit, price: p.price, quantity: qty, total,
      buyerId: user.id, farmerId: farmer.id, deliveryAddress: str(body.deliveryAddress, 'Delivery address', { max: 300 }),
      phone: str(body.phone, 'Phone', { max: 20, required: false }),
      status: razorpay ? 'PENDING_PAYMENT' : 'PLACED', createdAt: Date.now(), txs: [],
    };

    if (razorpay) {
      const rz = await razorpay.createOrder({ amount: total, receipt: o.id, notes: { orderId: o.id, product: p.name.slice(0, 200) } });
      o.rzpOrderId = rz.id;
      p.stock = Math.round((p.stock - qty) * 100) / 100;
      db.orders.push(o);
      db.save();
      return { status: 201, body: { ...orderView(o), checkout: {
        key: razorpay.keyId, order_id: rz.id, amount: rz.amount, currency: 'INR',
        name: 'root', description: `${p.name} × ${qty} ${p.unit}`,
        prefill: { name: user.name, email: user.email, contact: o.phone },
      } } };
    }

    if (chain.balanceOf(user.address) < total) throw new HttpError(400, 'Insufficient wallet balance');
    record(o, signTransaction({ type: 'ORDER_PLACED', data: {
      orderId: o.id, productId: p.id, quantity: qty, price: p.price, total, seller: farmer.address,
    } }, wallet(user)));
    p.stock = Math.round((p.stock - qty) * 100) / 100;
    db.orders.push(o);
    db.save();
    return { status: 201, body: orderView(o) };
  });

  // Razorpay Checkout success callback.
  route('POST', '/api/orders/:id/pay', async ({ user, params, body }) => {
    need(user, 'consumer');
    if (!razorpay) throw new HttpError(400, 'Online payments are not enabled');
    const o = db.orders.find((x) => x.id === params.id && x.buyerId === user.id);
    if (!o) throw new HttpError(404, 'Order not found');
    const paymentId = str(body.razorpay_payment_id, 'Payment id', { max: 64 });
    const ok = body.razorpay_order_id === o.rzpOrderId && razorpay.verifyPaymentSignature({
      orderId: o.rzpOrderId, paymentId, signature: String(body.razorpay_signature || ''),
    });
    if (!ok) throw new HttpError(400, 'Payment verification failed');
    let method = null;
    try { method = (await razorpay.fetchPayment(paymentId)).method || null; } catch { /* non-essential */ }
    return { body: orderView(markPaid(o, paymentId, method)) };
  });

  route('POST', '/api/orders/:id/cancel', ({ user, params }) => {
    need(user, 'consumer');
    const o = db.orders.find((x) => x.id === params.id && x.buyerId === user.id);
    if (!o) throw new HttpError(404, 'Order not found');
    if (o.status !== 'PENDING_PAYMENT') throw new HttpError(409, 'Only unpaid orders can be cancelled');
    o.status = 'CANCELLED'; restock(o); db.save();
    return { body: orderView(o) };
  });

  // Razorpay webhook (payment.captured / order.paid) as a backstop if the browser callback is lost.
  route('POST', '/api/razorpay/webhook', ({ body, raw, headers }) => {
    if (!razorpay || !razorpay.verifyWebhook(raw, headers['x-razorpay-signature'])) throw new HttpError(400, 'Invalid signature');
    const pay = body?.payload?.payment?.entity;
    if (pay && ['payment.captured', 'order.paid'].includes(body.event)) {
      const o = db.orders.find((x) => x.rzpOrderId === pay.order_id);
      if (o) markPaid(o, pay.id, pay.method);
    }
    return { body: { ok: true } };
  });

  const transition = (action, { from, to, roles, txType }) => route('POST', `/api/orders/:id/${action}`, async ({ user, params, body }) => {
    need(user, ...roles);
    const isSeller = roles.includes('farmer');
    const o = db.orders.find((x) => x.id === params.id && x[isSeller ? 'farmerId' : 'buyerId'] === user.id);
    if (!o) throw new HttpError(404, 'Order not found');
    if (!from.includes(o.status)) throw new HttpError(409, `Order is ${o.status.toLowerCase().replace('_', ' ')}`);
    const data = { orderId: o.id };
    if (body.note) data.note = str(body.note, 'Note', { max: 200 });
    if (to === 'REJECTED' && o.paymentId) {
      o.status = 'REFUNDING';
      try {
        const r = await razorpay.refund(o.paymentId, o.total, { orderId: o.id });
        o.refundId = r.id;
      } catch (e) {
        o.status = 'PLACED';
        throw new HttpError(502, `Refund failed: ${e.message}`);
      }
    }
    record(o, signTransaction({ type: txType, data }, wallet(user)));
    o.status = to;
    o.updatedAt = Date.now();
    if (to === 'REJECTED') restock(o);
    db.save();
    return { body: orderView(o) };
  });
  transition('ship', { from: ['PLACED'], to: 'SHIPPED', roles: ['farmer', 'vendor'], txType: 'ORDER_SHIPPED' });
  transition('reject', { from: ['PLACED'], to: 'REJECTED', roles: ['farmer', 'vendor'], txType: 'ORDER_REJECTED' });
  transition('deliver', { from: ['SHIPPED'], to: 'DELIVERED', roles: ['consumer'], txType: 'ORDER_DELIVERED' });

  // ----- ledger explorer -----
  route('GET', '/api/chain', ({ query }) => {
    const limit = Math.min(Number(query.get('limit')) || 20, 100);
    const blocks = chain.chain.slice(-limit).reverse().map((b) => ({
      index: b.index, hash: b.hash, previousHash: b.previousHash, nonce: b.nonce, timestamp: b.timestamp,
      transactions: b.transactions.map(({ publicKey, ...tx }) => tx),
    }));
    return { body: { height: chain.chain.length, difficulty: chain.difficulty, blocks } };
  });
  route('GET', '/api/chain/verify', () => ({ body: chain.verify() }));
  route('GET', '/api/trace/:productId', ({ params }) => {
    const pid = params.productId;
    const orderIds = new Set(db.orders.filter((o) => o.productId === pid).map((o) => o.id));
    const txs = chain.transactionsWhere((tx) => tx.data && (tx.data.productId === pid || orderIds.has(tx.data.orderId)))
      .map(({ publicKey, ...tx }) => tx);
    return { body: txs };
  });

  // ----- Krishibhavan inbox & officer dashboard -----
  const noticeView = (n, u) => ({ ...n, officerName: userName(n.officerId), read: Boolean(u && (db.reads[u.id] || []).includes(n.id)) });

  route('GET', '/api/officer/stats', ({ user }) => {
    need(user, 'officer');
    const recipients = db.users.filter((u) => ['farmer', 'mentor', 'vendor'].includes(u.role));
    const unreadOutreach = db.notices.reduce((sum, n) => {
      const target = recipients.filter((u) => n.district === 'ALL' || u.district.toLowerCase() === n.district.toLowerCase());
      return sum + target.filter((u) => !(db.reads[u.id] || []).includes(n.id)).length;
    }, 0);
    return { body: {
      farmers: db.users.filter((u) => u.role === 'farmer').length,
      vendors: db.users.filter((u) => u.role === 'vendor').length,
      mentors: db.users.filter((u) => community.isMentorEligible(u)).length,
      totalUsers: db.users.length,
      activeListings: db.products.filter((p) => p.active && p.stock > 0).length,
      totalOrders: db.orders.length,
      notices: db.notices.length,
      alerts: db.notices.filter((n) => n.type === 'alert').length,
      unreadOutreach,
      workListings: db.workers.filter((w) => w.status === 'open').length,
    } };
  });

  route('GET', '/api/notices', ({ user, query }) => {
    need(user, 'farmer', 'officer', 'mentor', 'vendor');
    const type = query.get('type');
    let list = db.notices;
    if (user.role === 'officer') list = list.filter((n) => n.officerId === user.id);
    else list = list.filter((n) => n.district === 'ALL' || n.district.toLowerCase() === user.district.toLowerCase());
    if (type) list = list.filter((n) => n.type === type);
    list = [...list].sort((a, b) => (b.pinned - a.pinned) || (b.createdAt - a.createdAt)).map((n) => noticeView(n, user));
    return { body: { notices: list, unread: list.filter((n) => !n.read).length } };
  });

  route('POST', '/api/notices', ({ user, body }) => {
    need(user, 'officer');
    const type = str(body.type, 'Type');
    if (!NOTICE_TYPES.includes(type)) throw new HttpError(400, 'Unknown notice type');
    const photos = body.posterUrl ? community.takePhotos(user, [body.posterUrl], 1) : [];
    const n = {
      id: id(), officerId: user.id, office: `Krishibhavan, ${user.district}`, type,
      title: str(body.title, 'Title', { max: 120 }), body: str(body.body, 'Message', { max: 4000 }),
      district: body.allDistricts ? 'ALL' : user.district, deadline: str(body.deadline, 'Deadline', { max: 20, required: false }),
      link: str(body.link, 'Link', { max: 300, required: false }), pinned: Boolean(body.pinned),
      ...(photos[0] && { posterUrl: photos[0] }), createdAt: Date.now(),
    };
    if (n.link && !/^https?:\/\//i.test(n.link)) throw new HttpError(400, 'Link must start with http:// or https://');
    db.notices.push(n);
    if (body.publishToFeed) {
      db.posts.push({
        id: id(), authorId: user.id, type: 'official', pinned: n.pinned, noticeId: n.id,
        district: n.district, tags: ['Krishi Bhavan', type],
        text: `${n.title}\n\n${n.body}${n.deadline ? `\nApply by: ${n.deadline}` : ''}`,
        photos, likes: [], comments: [], createdAt: n.createdAt,
      });
    }
    db.save();
    return { status: 201, body: noticeView(n, user) };
  });

  route('POST', '/api/notices/:id/read', ({ user, params }) => {
    need(user, 'farmer', 'mentor', 'vendor');
    const r = (db.reads[user.id] = db.reads[user.id] || []);
    if (!r.includes(params.id)) { r.push(params.id); db.save(); }
    return { body: { ok: true } };
  });

  // Public stories feed (latest Krishi Bhavan updates shown in the Stories bar).
  route('GET', '/api/stories', ({ user, query }) => {
    const district = query.get('district') || (user && user.role !== 'officer' && user.role !== 'developer' ? user.district : '');
    const list = db.notices
      .filter((n) => !district || n.district === 'ALL' || n.district.toLowerCase() === district.toLowerCase())
      .sort((a, b) => (b.pinned - a.pinned) || (b.createdAt - a.createdAt))
      .slice(0, 12)
      .map((n) => noticeView(n, user));
    return { body: list };
  });

  // ----- knowledge hub -----
  const knowledgeWithSettings = (k) => {
    const override = db.settings.learnVideos?.[k.id];
    if (!override) return k;
    const ytId = parseYouTubeId(override);
    return { ...k, videoUrl: ytId ? `https://www.youtube-nocookie.com/embed/${ytId}` : k.videoUrl, youtubeUrl: ytId ? `https://www.youtube.com/watch?v=${ytId}` : undefined, youtubeId: ytId || undefined };
  };
  route('GET', '/api/knowledge', ({ query }) => {
    const q = (query.get('q') || '').toLowerCase();
    const type = query.get('type');
    return { body: knowledge
      .filter((k) => !type || k.type === type)
      .filter((k) => !q || [k.title, k.crop, k.summary, k.tags.join(' '), k.body.join(' ')].join(' ').toLowerCase().includes(q))
      .map(knowledgeWithSettings)
      .map(({ body, ...k }) => k) };
  });
  route('GET', '/api/knowledge/:id', ({ params }) => {
    const k = knowledge.find((x) => x.id === params.id);
    if (!k) throw new HttpError(404, 'Article not found');
    return { body: knowledgeWithSettings(k) };
  });

  // ----- UI settings & developer control panel -----
  const publicSettings = () => ({
    tagline: db.settings.tagline,
    bannerText: db.settings.bannerText,
    bannerActive: Boolean(db.settings.bannerActive),
    learnVideos: db.settings.learnVideos || {},
    featuredVideos: db.settings.featuredVideos || [],
  });

  const cleanFeaturedVideos = (rawList) => {
    if (!Array.isArray(rawList)) throw new HttpError(400, 'Featured videos must be a list');
    if (rawList.length > 24) throw new HttpError(400, 'Up to 24 featured videos allowed');
    return rawList.map((item, idx) => {
      if (!item || typeof item !== 'object') throw new HttpError(400, `Invalid video entry at #${idx + 1}`);
      const title = str(item.title, 'Video title', { max: 140 });
      const topic = str(item.topic || 'Agriculture', 'Topic', { max: 40, required: false }) || 'Agriculture';
      const channel = str(item.channel || '', 'Channel', { max: 60, required: false });
      const ytRaw = str(item.youtubeUrl || item.url || '', 'YouTube URL', { max: 300 });
      const ytId = parseYouTubeId(ytRaw);
      if (!ytId) throw new HttpError(400, `Invalid YouTube URL for "${title}"`);
      return {
        id: item.id && typeof item.id === 'string' ? item.id.slice(0, 40) : id(),
        topic, title, channel,
        youtubeUrl: `https://www.youtube.com/watch?v=${ytId}`,
        youtubeId: ytId,
      };
    });
  };

  route('GET', '/api/settings', () => ({ body: publicSettings() }));

  route('PUT', '/api/featured-videos', ({ user, body }) => {
    need(user, 'officer', 'developer');
    const next = cleanFeaturedVideos(body.videos);
    db.data.settings = { ...publicSettings(), featuredVideos: next };
    db.save();
    return { body: { featuredVideos: next } };
  });

  route('POST', '/api/featured-videos', ({ user, body }) => {
    need(user, 'officer', 'developer');
    const [entry] = cleanFeaturedVideos([body]);
    const list = [...(db.settings.featuredVideos || [])];
    list.unshift(entry);
    db.data.settings = { ...publicSettings(), featuredVideos: list.slice(0, 24) };
    db.save();
    return { status: 201, body: { video: entry, featuredVideos: db.data.settings.featuredVideos } };
  });

  route('DELETE', '/api/featured-videos/:id', ({ user, params }) => {
    need(user, 'officer', 'developer');
    const list = (db.settings.featuredVideos || []).filter((v) => v.id !== params.id);
    db.data.settings = { ...publicSettings(), featuredVideos: list };
    db.save();
    return { body: { featuredVideos: list } };
  });

  route('GET', '/api/developer/status', ({ user }) => {
    need(user, 'developer');
    const integrity = chain.verify();
    return { body: {
      ok: true,
      nodeVersion: process.version,
      uptimeSec: Math.round(process.uptime()),
      payments: razorpay ? { mode: 'razorpay', testMode: razorpay.testMode, keyConfigured: true } : { mode: 'wallet', testMode: true, keyConfigured: false },
      chain: { height: chain.chain.length, difficulty: chain.difficulty, valid: integrity.valid, reason: integrity.reason || null },
      counts: {
        users: db.users.length,
        farmers: db.users.filter((u) => u.role === 'farmer').length,
        vendors: db.users.filter((u) => u.role === 'vendor').length,
        mentors: db.users.filter((u) => community.isMentorEligible(u)).length,
        officers: db.users.filter((u) => u.role === 'officer').length,
        developers: db.users.filter((u) => u.role === 'developer').length,
        products: db.products.length,
        activeListings: db.products.filter((p) => p.active && p.stock > 0).length,
        orders: db.orders.length,
        posts: db.posts.length,
        notices: db.notices.length,
        topics: db.topics.length,
        seeds: db.seeds.length,
        workers: db.workers.length,
        videos: db.videos.length,
      },
      settings: publicSettings(),
      articles: knowledge.map((k) => ({ id: k.id, title: k.title, crop: k.crop, defaultVideoUrl: k.videoUrl || '' })),
    } };
  });

  route('PUT', '/api/developer/settings', ({ user, body }) => {
    need(user, 'developer');
    const next = { ...publicSettings() };
    if (body.tagline !== undefined) next.tagline = str(body.tagline, 'App tagline', { max: 120 });
    if (body.bannerText !== undefined) next.bannerText = str(body.bannerText, 'Announcement banner', { max: 240, required: false });
    if (body.bannerActive !== undefined) next.bannerActive = Boolean(body.bannerActive);
    if (body.learnVideos !== undefined) {
      if (!body.learnVideos || typeof body.learnVideos !== 'object' || Array.isArray(body.learnVideos)) {
        throw new HttpError(400, 'Learn Hub video map must be an object');
      }
      const cleaned = {};
      for (const [articleId, url] of Object.entries(body.learnVideos)) {
        if (!knowledge.some((k) => k.id === articleId)) continue;
        const val = str(url, `Video URL for ${articleId}`, { max: 300, required: false });
        if (!val) continue;
        const ytId = parseYouTubeId(val);
        if (!ytId) throw new HttpError(400, `Invalid YouTube URL for "${articleId}"`);
        cleaned[articleId] = `https://www.youtube.com/watch?v=${ytId}`;
      }
      next.learnVideos = cleaned;
    }
    if (body.featuredVideos !== undefined) next.featuredVideos = cleanFeaturedVideos(body.featuredVideos);
    db.data.settings = next;
    db.save();
    return { body: publicSettings() };
  });

  const community = registerCommunity({ route, db, HttpError, str, num, need, id, dataDir, harvestDate });
  registerVideos({
    route, db, HttpError, str, need, id,
    card: community.card,
    takePhotos: community.takePhotos,
    userById: (uid) => db.users.find((u) => u.id === uid),
    getPosts: (viewer, query) => community.listPostsView(viewer, query),
  });

  // ---------- server ----------
  async function readBody(req) {
    const chunks = [];
    let size = 0;
    for await (const c of req) {
      size += c.length;
      if (size > 100_000) throw new HttpError(413, 'Request too large');
      chunks.push(c);
    }
    const raw = Buffer.concat(chunks).toString('utf8');
    if (!raw) return { raw, json: {} };
    try { return { raw, json: JSON.parse(raw) }; } catch { throw new HttpError(400, 'Invalid JSON'); }
  }

  function serveStatic(req, res, pathname) {
    const file = path.normalize(path.join(PUBLIC_DIR, pathname === '/' ? 'index.html' : pathname));
    const found = file.startsWith(PUBLIC_DIR + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile();
    if (!found && path.extname(pathname)) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
    const target = found ? file : path.join(PUBLIC_DIR, 'index.html');
    const ext = path.extname(target);
    const stat = fs.statSync(target);
    const range = req.headers.range;
    if (range && ['.mp4', '.webm'].includes(ext)) {
      const [s, e] = range.replace(/bytes=/, '').split('-');
      const start = Number(s) || 0;
      const end = e ? Math.min(Number(e), stat.size - 1) : stat.size - 1;
      if (start < stat.size && start <= end) {
        res.writeHead(206, {
          'Content-Type': MIME[ext], 'Content-Range': `bytes ${start}-${end}/${stat.size}`,
          'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1, 'X-Content-Type-Options': 'nosniff',
        });
        return fs.createReadStream(target, { start, end }).pipe(res);
      }
    }
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': stat.size,
      'Accept-Ranges': 'bytes',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      // App code must revalidate so updates reach returning visitors and installed apps.
      'Cache-Control': ['.html', '.js', '.css', '.webmanifest'].includes(ext) ? 'no-cache' : 'public, max-age=3600',
    });
    fs.createReadStream(target).pipe(res);
  }

  const CORS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (req.method === 'OPTIONS' && url.pathname.startsWith('/api/')) {
      res.writeHead(204, CORS);
      return res.end();
    }
    if (url.pathname.startsWith('/uploads/')) return community.serveUpload(res, url.pathname, req);
    if (!url.pathname.startsWith('/api/')) return serveStatic(req, res, url.pathname);
    const send = (status, body) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...CORS });
      res.end(JSON.stringify(body));
    };
    try {
      if (req.method === 'POST' && url.pathname === '/api/uploads') {
        const auth = req.headers.authorization || '';
        const out = await community.handleUpload(req, userFromToken(auth.startsWith('Bearer ') ? auth.slice(7) : null));
        return send(out.status, out.body);
      }
      if (req.method === 'POST' && (url.pathname === '/api/upload' || url.pathname === '/api/videos/upload')) {
        const auth = req.headers.authorization || '';
        const out = await community.handleVideoUpload(req, userFromToken(auth.startsWith('Bearer ') ? auth.slice(7) : null));
        return send(out.status, out.body);
      }
      for (const r of routes) {
        if (r.method !== req.method) continue;
        const m = url.pathname.match(r.re);
        if (!m) continue;
        const params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])]));
        const auth = req.headers.authorization || '';
        const user = userFromToken(auth.startsWith('Bearer ') ? auth.slice(7) : null);
        const { raw = '', json = {} } = ['POST', 'PATCH', 'PUT'].includes(req.method) ? await readBody(req) : {};
        const out = await r.handler({ user, body: json || {}, raw, headers: req.headers, params, query: url.searchParams });
        return send(out.status || 200, out.body);
      }
      send(404, { error: 'Not found' });
    } catch (e) {
      if (!(e instanceof HttpError)) console.error(e);
      send(e.status || 500, { error: e instanceof HttpError ? e.message : 'Something went wrong' });
    }
  });

  return { server, chain, db };
}

function loadSecret(dataDir) {
  if (process.env.APP_SECRET) return process.env.APP_SECRET;
  if (!dataDir) return crypto.randomBytes(32).toString('hex');
  const f = path.join(dataDir, 'secret.key');
  if (!fs.existsSync(f)) {
    fs.mkdirSync(dataDir, { recursive: true });
    fs.writeFileSync(f, crypto.randomBytes(32).toString('hex'), { mode: 0o600 });
  }
  return fs.readFileSync(f, 'utf8');
}

module.exports = { createApp };
