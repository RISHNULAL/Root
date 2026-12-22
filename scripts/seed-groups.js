'use strict';
// Idempotently seed 3 realistic demo farmer groups into data/db.json (or DATA_DIR).
// Safe to re-run: skips groups that already exist by name.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Store } = require('../src/store');

const newId = () => crypto.randomBytes(6).toString('hex');

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  for (const raw of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
    if (key && process.env[key] === undefined) process.env[key] = val;
  }
}

function main() {
  const rootDir = path.join(__dirname, '..');
  loadEnvFile(path.join(rootDir, '.env'));
  const dataDir = process.env.DATA_DIR || path.join(rootDir, 'data');
  const dbPath = path.join(dataDir, 'db.json');
  const db = new Store(dbPath);

  const byEmail = (e) => db.users.find((u) => u.email === e)?.id || null;
  const byRole = (r) => db.users.filter((u) => u.role === r).map((u) => u.id);

  const ravi = byEmail('farmer@demo.in') || byRole('farmer')[0];
  const lakshmi = byEmail('farmer2@demo.in') || byRole('farmer')[1] || ravi;
  const thomas = byEmail('farmer3@demo.in') || byRole('farmer')[2] || ravi;
  const saraswathi = db.users.find((u) => /palakkad/i.test(u.district))?.id || lakshmi;
  const arjun = db.users.find((u) => /kozhikode/i.test(u.district))?.id || thomas;
  const rishnu = db.users.find((u) => /malappuram/i.test(u.district))?.id || null;
  const meera = byRole('mentor')[0] || ravi;
  const sreeja = byRole('officer')[0] || ravi;
  const vendor = byRole('vendor')[0] || ravi;

  if (!ravi) {
    console.log('No users found in db.json — run npm run seed first.');
    return;
  }

  const now = Date.now();
  const defs = [
    {
      name: 'Thrissur Paddy Growers',
      description: 'Local wetland paddy farmers sharing SRI spacing tips, Uma/Jyothi seed timing, and Krishi Bhavan water alerts.',
      cropFocus: 'Paddy',
      district: 'Thrissur',
      subDistrict: 'Chalakudy',
      createdBy: ravi,
      members: [ravi, meera, sreeja, vendor, lakshmi, rishnu].filter(Boolean),
      messages: [
        [ravi, 'Good morning everyone! Preparing bunds for the Mundakan season in Chalakudy — anyone using 25×25 cm SRI spacing this time?', -864e5 * 2],
        [meera, 'Yes Ravi, we saw nearly 18% stronger tillering last season with SRI and one cono-weeder pass on day 14.', -864e5 * 1.9],
        [sreeja, 'Reminder: subsidised Uma paddy seed kits are available at Chalakudy Krishi Bhavan through Friday. Bring your land tax receipt.', -864e5 * 1.2],
        [vendor, 'We also stocked fresh pseudomonas and Azolla culture if anyone needs organic seed treatment before sowing.', -3600e3 * 5],
      ],
    },
    {
      name: 'Organic Farming Kerala',
      description: 'Chemical-free vegetable, spice, and terrace farming tips, bio-input recipes, and PGS certification support across Kerala.',
      cropFocus: 'Organic',
      district: 'ALL',
      subDistrict: '',
      createdBy: lakshmi,
      members: [lakshmi, thomas, saraswathi, arjun, meera, rishnu].filter(Boolean),
      messages: [
        [lakshmi, 'Sharing our Kuttanad bio-slurry schedule: dilute 1:10 with water every 10 days for okra and long beans.', -864e5 * 3],
        [thomas, 'In Wayanad we switched pepper vines to Trichoderma-enriched neem cake. Almost zero quick-wilt issues this monsoon.', -864e5 * 2.1],
        [arjun, 'Has anyone tried yellow sticky traps on terrace brinjal plots? Whitefly dropped sharply within a week.', -3600e3 * 9],
        [saraswathi, 'ജൈവ വളം പ്രയോഗിച്ച പയർ നല്ല വിളവ് കിട്ടി — happy to share surplus seeds with nearby growers!', -3600e3 * 2],
      ],
    },
    {
      name: 'Drip Irrigation & Seeds Hub',
      description: 'Practical help on drip line setup, fertigation schedules, subsidy paperwork, and certified heirloom seed swaps.',
      cropFocus: 'Drip Irrigation',
      district: 'ALL',
      subDistrict: '',
      createdBy: vendor,
      members: [vendor, ravi, arjun, thomas, sreeja, rishnu].filter(Boolean),
      messages: [
        [vendor, 'Updated our fertigation chart for Nendran banana — happy to share pump-pressure calculations for half-acre plots.', -864e5 * 4],
        [arjun, 'Do we need a separate disc filter when pulling water from an open farm well?', -864e5 * 3.4],
        [sreeja, 'Yes! Under PMKSY micro-irrigation subsidy, a 120-mesh screen/disc filter is covered up to 55–75% for smallholders.', -864e5 * 1.5],
        [ravi, 'I can swap 3 kg of certified Jyothi seeds for good cowpea (Kanakamani) variety if anyone has extra.', -3600e3 * 4],
      ],
    },
  ];

  let added = 0;
  for (const def of defs) {
    if (db.groups.some((g) => g.name.toLowerCase() === def.name.toLowerCase())) {
      console.log(`Skipped (already exists): ${def.name}`);
      continue;
    }
    const gid = newId();
    const createdAt = now - 864e5 * 5;
    let lastAt = createdAt;
    db.groups.push({
      id: gid,
      name: def.name,
      description: def.description,
      cropFocus: def.cropFocus,
      district: def.district,
      subDistrict: def.subDistrict,
      createdBy: def.createdBy,
      createdAt,
      updatedAt: createdAt,
      isDemo: true,
    });
    const seen = new Set();
    for (const uid of def.members) {
      if (seen.has(uid)) continue;
      seen.add(uid);
      db.group_members.push({
        groupId: gid,
        userId: uid,
        role: uid === def.createdBy ? 'admin' : 'member',
        lastReadAt: 0,
        joinedAt: createdAt,
      });
    }
    for (const [senderId, text, offset] of def.messages) {
      const at = Math.round(now + offset);
      if (at > lastAt) lastAt = at;
      db.messages.push({ id: newId(), groupId: gid, senderId, from: senderId, text, at });
    }
    const g = db.groups.find((x) => x.id === gid);
    g.updatedAt = lastAt;
    added++;
    console.log(`Seeded group: ${def.name} (${seen.size} members, ${def.messages.length} messages)`);
  }

  db.save();
  console.log(`\nDone. Added ${added} demo group(s); total groups: ${db.groups.length}.`);
}

main();
