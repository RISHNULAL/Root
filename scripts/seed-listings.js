'use strict';
// Idempotently seed additional demo marketplace listings across
// Alappuzha, Kozhikode, Malappuram, and Thrissur so district filters feel alive.

const path = require('path');
const crypto = require('crypto');
const { Store } = require('../src/store');

const newId = () => crypto.randomBytes(6).toString('hex');

function main() {
  const dataDir = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
  const db = new Store(path.join(dataDir, 'db.json'));

  const pickSeller = (district, fallbackRole = 'farmer') => (
    db.users.find((u) => ['farmer', 'vendor'].includes(u.role) && new RegExp(district, 'i').test(u.district)) ||
    db.users.find((u) => u.role === fallbackRole) ||
    db.users[0]
  );

  const thrissur = pickSeller('Thrissur', 'farmer');
  const alappuzha = pickSeller('Alappuzha', 'farmer');
  const kozhikode = pickSeller('Kozhikode', 'farmer');
  const malappuram = pickSeller('Malappuram', 'farmer');
  const vendor = db.users.find((u) => u.role === 'vendor') || thrissur;

  if (!thrissur) {
    console.log('No sellers found — run npm run seed first.');
    return;
  }

  const EXTRA = [
    // Alappuzha
    { seller: alappuzha, name: 'Kuttanad Red Rice (Jyothi)', category: 'Grains', unit: 'kg', price: 64, stock: 240, organic: true, district: 'Alappuzha', subDistrict: 'Kuttanad', description: 'Fresh single-polished Jyothi matta rice grown below sea level in Kuttanad.' },
    { seller: alappuzha, name: 'Karthika Organic Coconut Oil', category: 'Other', unit: 'litre', price: 240, stock: 45, organic: true, district: 'Alappuzha', subDistrict: 'Cherthala', description: 'Wood-pressed pure virgin coconut oil from coastal Alappuzha groves.' },
    // Kozhikode
    { seller: kozhikode, name: 'Thamarassery Farm Ginger', category: 'Spices', unit: 'kg', price: 115, stock: 60, organic: true, district: 'Kozhikode', subDistrict: 'Thamarassery', description: 'Fresh aromatic hillside ginger harvested naturally without chemical polish.' },
    { seller: kozhikode, name: 'Koyilandy Nadan Tapioca', category: 'Vegetables', unit: 'kg', price: 38, stock: 110, organic: false, district: 'Kozhikode', subDistrict: 'Koyilandy', description: 'Soft cooking yellow cassava (Kappa), freshly dug each morning.' },
    { seller: kozhikode, name: 'Malabar Sweet Pineapple', category: 'Fruits', unit: 'kg', price: 72, stock: 85, organic: true, district: 'Kozhikode', subDistrict: 'Thamarassery', description: 'Juicy Vazhakulam-variety golden pineapple ripened on the vine.' },
    // Malappuram
    { seller: malappuram, name: 'Kondotty Fresh Nendran Bunch', category: 'Fruits', unit: 'kg', price: 68, stock: 95, organic: true, district: 'Malappuram', subDistrict: 'Kondotty', description: 'Farm-fresh Malabar Nendran bananas suitable for chips and steaming.' },
    { seller: malappuram, name: 'Nilambur Wild Forest Honey', category: 'Other', unit: 'piece', price: 390, stock: 22, organic: true, district: 'Malappuram', subDistrict: 'Nilambur', description: '500 g glass jar of raw multifloral honey harvested sustainably.' },
    { seller: malappuram, name: 'Kanakamani Cowpea Seeds', category: 'Seeds', unit: 'packet', price: 85, stock: 120, organic: true, district: 'Malappuram', subDistrict: 'Kondotty', description: '100 g packet of high-yield trailing cowpea (Payar) seed with 92% germination.' },
    // Thrissur
    { seller: vendor, name: 'Chalakudy Organic Vermicompost', category: 'Other', unit: 'kg', price: 18, stock: 500, organic: true, district: 'Thrissur', subDistrict: 'Chalakudy', description: 'Nutrient-rich earthworm compost screened for terrace beds and polyhouses.' },
    { seller: thrissur, name: 'Fresh Elephant Foot Yam (Chena)', category: 'Vegetables', unit: 'kg', price: 54, stock: 70, organic: true, district: 'Thrissur', subDistrict: 'Mukundapuram', description: 'Well-cured farm chena ideal for curries and long home storage.' },
  ];

  let added = 0;
  const now = Date.now();
  for (let i = 0; i < EXTRA.length; i++) {
    const it = EXTRA[i];
    if (db.products.some((p) => p.name.toLowerCase() === it.name.toLowerCase())) continue;
    db.products.push({
      id: newId(),
      farmerId: it.seller.id,
      name: it.name,
      category: it.category,
      description: it.description,
      unit: it.unit,
      price: it.price,
      stock: it.stock,
      harvestDate: '',
      organic: Boolean(it.organic),
      photos: [],
      district: it.district,
      subDistrict: it.subDistrict,
      place: it.seller.place || '',
      active: true,
      createdAt: now - i * 3600e3,
    });
    added++;
    console.log(`Added: ${it.name} (${it.district} / ${it.subDistrict})`);
  }

  db.save();
  console.log(`\nSeeded ${added} new listing(s). Total products: ${db.products.length}.`);
}

main();
