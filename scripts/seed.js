'use strict';
// Load demo accounts, listings, an order and Krishibhavan notices through the real API.
// Usage: npm run seed   (resets ./data unless KEEP_DATA=1)

const fs = require('fs');
const path = require('path');
const { createApp } = require('../src/app');
const { DEFAULT_ADMIN_EMAIL, DEFAULT_ADMIN_PASSWORD } = require('../src/store');
const { ensureAuthUser, isSupabaseSyncEnabled } = require('../src/supabase-admin-sync');
const { addCommunityDemo, ensureHarvestDemo } = require('./demo-community');

const dataDir = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
if (!process.env.KEEP_DATA) fs.rmSync(dataDir, { recursive: true, force: true });

const { server } = createApp({ dataDir, officerCode: 'KRISHI-DEMO', developerCode: 'ROOT-DEV' });

server.listen(0, async () => {
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const call = async (p, body, token, method = 'POST') => {
    const r = await fetch(base + p, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: JSON.stringify(body) });
    const j = await r.json();
    if (!r.ok) throw new Error(`${p}: ${j.error}`);
    return j;
  };
  const pw = 'demo1234';
  const reg = (b) => call('/register', { password: pw, ...b }).then((r) => r.token);

  const ravi = await reg({ role: 'farmer', name: 'Ravi Menon', farmName: 'Menon Organic Farm', district: 'Thrissur', subDistrict: 'Chalakudy', place: 'Athirappilly Rd', email: 'farmer@demo.in' });
  const lakshmi = await reg({ role: 'farmer', name: 'Lakshmi Nair', farmName: 'Kuttanad Paddy Co-op', district: 'Alappuzha', subDistrict: 'Kuttanad', place: 'Champakulam', email: 'farmer2@demo.in' });
  const anu = await reg({ role: 'consumer', name: 'Anu Thomas', district: 'Ernakulam', subDistrict: 'Aluva', place: 'Bank Junction', email: 'buyer@demo.in' });
  const officer = await reg({ role: 'officer', name: 'Sreeja K', district: 'Thrissur', subDistrict: 'Chalakudy', place: 'Krishi Bhavan Office', email: 'officer@demo.in', officerCode: 'KRISHI-DEMO' });
  const vendor = await reg({ role: 'vendor', name: 'GreenRoots Agro & Seeds', farmName: 'GreenRoots Seed Hub', district: 'Thrissur', subDistrict: 'Chalakudy', place: 'Market Road', yearsFarming: 10, crops: 'Paddy Seeds, Vegetable Hybrids, Tillers', bio: 'Authorised KAU seed seller and farm equipment rentals.', email: 'vendor@demo.in' });
  await reg({ role: 'developer', name: 'Root Admin', district: 'Ernakulam', subDistrict: 'Kochi', place: 'HQ', email: 'dev@demo.in', developerCode: 'ROOT-DEV' });
  try {
    await call('/register', { role: 'admin', name: 'Surya Admin', district: 'Ernakulam', panchayath: 'Kochi', subDistrict: 'Kochi', place: 'HQ', email: DEFAULT_ADMIN_EMAIL, password: DEFAULT_ADMIN_PASSWORD, developerCode: 'ROOT-DEV' });
  } catch (e) {
    if (!/already exists/i.test(String(e?.message || ''))) throw e;
  }
  if (isSupabaseSyncEnabled()) {
    const sbRes = await ensureAuthUser({
      email: DEFAULT_ADMIN_EMAIL,
      password: DEFAULT_ADMIN_PASSWORD,
      name: 'Surya Admin',
      role: 'admin',
      district: 'Ernakulam',
      panchayath: 'Kochi',
    });
    if (sbRes.ok) console.log(`Supabase Auth + profiles + user_roles synced for ${DEFAULT_ADMIN_EMAIL} (role=admin)`);
    else console.warn(`Supabase admin sync skipped/warning: ${sbRes.error || 'unavailable'}`);
  }

  const list = (t, p) => call('/products', p, t);
  const banana = await list(ravi, { name: 'Nendran banana', category: 'Fruits', unit: 'kg', price: 62, stock: 120, organic: true, harvestDate: '2026-12-08', description: 'Ripe Nendran bananas, naturally ripened without carbide.' });
  await list(ravi, { name: 'Tender coconut', category: 'Fruits', unit: 'piece', price: 40, stock: 200, harvestDate: '2026-12-10', description: 'Fresh tender coconuts, harvested this week.' });
  await list(ravi, { name: 'Black pepper', category: 'Spices', unit: 'kg', price: 640, stock: 25, organic: true, harvestDate: '2026-11-20', description: 'Sun-dried Malabar black pepper.' });
  await list(ravi, { name: 'Long beans (Payar)', category: 'Vegetables', unit: 'kg', price: 70, stock: 40, harvestDate: '2026-12-11' });
  await list(lakshmi, { name: 'Matta rice (Uma)', category: 'Grains', unit: 'kg', price: 58, stock: 500, harvestDate: '2026-10-30', description: 'Kuttanad red matta rice, single-polished.' });
  await list(lakshmi, { name: 'Cow milk', category: 'Dairy', unit: 'litre', price: 56, stock: 30, description: 'Fresh milk, delivered mornings in Alappuzha.' });
  await list(vendor, { name: 'Uma (MO-16) Certified Paddy Seed', category: 'Seeds', unit: 'kg', price: 52, stock: 300, organic: true, description: 'High-germination KAU certified wetland paddy seed treated for disease resistance.' });
  await list(vendor, { name: 'Arka Rakshak F1 Tomato Seed', category: 'Seeds', unit: 'packet', price: 140, stock: 80, description: '10 g pack. Triple-disease resistant F1 hybrid tomato seed.' });
  await list(vendor, { name: 'Power Tiller (with operator)', category: 'Agri-Rentals', unit: 'day', price: 1800, stock: 4, description: '9 HP diesel power tiller for wetland & dryland bed preparation.' });
  await list(vendor, { name: 'Agri Drone Spraying Service', category: 'Agri-Rentals', unit: 'acre', price: 650, stock: 12, description: 'Precision foliar nutrient & bio-agent spraying for paddy and banana.' });

  const paymentsMode = (await (await fetch(base + '/meta')).json()).payments.mode;
  if (paymentsMode === 'wallet') {
  const order = await call('/orders', { productId: banana.id, quantity: 3, deliveryAddress: 'MG Road, Kochi' }, anu);
  await call(`/orders/${order.id}/ship`, {}, ravi);
  await call(`/orders/${order.id}/deliver`, {}, anu);
  const rice = (await (await fetch(base + '/products?q=matta')).json())[0];
  await call('/orders', { productId: rice.id, quantity: 5, deliveryAddress: 'MG Road, Kochi' }, anu);
  } // with Razorpay keys set, demo orders are skipped: place them through the app with test payments.

  await call('/notices', { type: 'scheme', title: 'PM-KISAN: e-KYC and land record seeding', title_ml: 'പി.എം-കിസാൻ: ഇ-കെവൈസി & ഭൂരേഖ പുതുക്കൽ', body: 'Farmers enrolled in PM-KISAN must complete e-KYC and Aadhaar-bank seeding to keep receiving instalments. Visit the Krishibhavan with your land tax receipt and bank passbook.', body_ml: 'പി.എം-കിസാൻ സഹായം തുടർന്നും ലഭിക്കാൻ ഇ-കെവൈസിയും ആധാർ-ബാങ്ക് ലിങ്കും പൂർത്തിയാക്കണം. കരം അടച്ച രസീതും ബാങ്ക് പാസ്ബുക്കും കൊണ്ടുവന്ന് കൃഷിഭവനിൽ ബന്ധപ്പെടുക.', deadline: '2026-12-31', pinned: true, allDistricts: true, publishToFeed: true }, officer);
  await call('/notices', { type: 'alert', title: 'Heavy rain warning: protect vegetable nurseries', title_ml: 'കനത്ത മഴ മുന്നറിയിപ്പ്: പച്ചക്കറി തൈകൾ സംരക്ഷിക്കുക', body: 'Heavy rainfall is forecast for the next 3 days. Ensure field drainage, stake banana plants and move nursery trays under cover.', body_ml: 'അടുത്ത 3 ദിവസം ശക്തമായ മഴയ്ക്ക് സാധ്യതയുണ്ട്. വെള്ളം ഒഴുകിപ്പോകാൻ സൗകര്യമൊരുക്കുകയും വാഴയ്ക്ക് താങ്ങ് കൊടുക്കുകയും തൈകൾ മഴ നനയാതെ മാറ്റുകയും ചെയ്യുക.', publishToFeed: true }, officer);
  await call('/notices', { type: 'update', title: 'Free soil testing camp on Saturday', title_ml: 'ശനിയാഴ്ച സൗജന്യ മണ്ണ് പരിശോധന ക്യാമ്പ്', body: 'A soil testing camp will be held at the Krishibhavan from 10 am. Bring about 500 g of soil per plot, collected as described in the Knowledge Hub.', body_ml: 'രാവിലെ 10 മണി മുതൽ കൃഷിഭവനിൽ മണ്ണ് പരിശോധന ക്യാമ്പ് നടക്കും. ഒരു പറമ്പിൽ നിന്ന് ഏകദേശം 500 ഗ്രാം മണ്ണ് കൊണ്ടുവരിക.' }, officer);
  await call('/notices', { type: 'scheme', title: 'Subsidy for drip irrigation units', title_ml: 'തുള്ളിനന യൂണിറ്റിന് സബ്സിഡി', body: 'Applications are open for micro-irrigation subsidy. Contact the Agricultural Officer with your land documents.', body_ml: 'തുള്ളിനന സബ്സിഡിക്ക് ഇപ്പോൾ അപേക്ഷിക്കാം. ഭൂരേഖകളുമായി കൃഷി ഓഫീസറെ സമീപിക്കുക.', deadline: '2027-01-15' }, officer);

  await addCommunityDemo(`http://127.0.0.1:${server.address().port}`);
  await ensureHarvestDemo(`http://127.0.0.1:${server.address().port}`);

  console.log('Demo data loaded. Accounts (password demo1234):');
  console.log('  farmer@demo.in   (farmer, Thrissur / Chalakudy)\n  farmer2@demo.in  (farmer, Alappuzha / Kuttanad)\n  buyer@demo.in    (consumer, Ernakulam)\n  vendor@demo.in   (seed & agri vendor, Thrissur)\n  officer@demo.in  (Krishibhavan officer, Thrissur)\n  dev@demo.in      (developer/admin, code ROOT-DEV)\n  ' + DEFAULT_ADMIN_EMAIL + ' (Developer/Admin, password: ' + DEFAULT_ADMIN_PASSWORD + ')\n  mentor@demo.in   (veteran farmer & mentor, Wayanad)\n  expert@demo.in   (agronomy expert, Thrissur)\n  farmer3@demo.in  (veteran farmer, Palakkad)\n  beginner@demo.in (new farmer, Kozhikode)');
  server.close();
});
