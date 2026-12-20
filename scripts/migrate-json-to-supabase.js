'use strict';
/**
 * Idempotent migration script: data/db.json + data/chain.json -> Supabase PostgreSQL
 * Usage: node --env-file-if-exists=.env scripts/migrate-json-to-supabase.js
 * Requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in environment.
 */
const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const dataDir = process.env.DATA_DIR || path.join(process.cwd(), 'data');
const dbPath = path.join(dataDir, 'db.json');
const chainPath = path.join(dataDir, 'chain.json');

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });

async function main() {
  const report = { startedAt: new Date().toISOString(), counts: {}, errors: [] };

  // 1. Backup original JSON files
  const backupDir = path.join(dataDir, 'backups', String(Date.now()));
  fs.mkdirSync(backupDir, { recursive: true });
  if (fs.existsSync(dbPath)) fs.copyFileSync(dbPath, path.join(backupDir, 'db.json'));
  if (fs.existsSync(chainPath)) fs.copyFileSync(chainPath, path.join(backupDir, 'chain.json'));
  report.backupDir = backupDir;

  const db = fs.existsSync(dbPath) ? JSON.parse(fs.readFileSync(dbPath, 'utf8')) : {};
  const rawChain = fs.existsSync(chainPath) ? JSON.parse(fs.readFileSync(chainPath, 'utf8')) : [];
  const chain = Array.isArray(rawChain) ? rawChain : (rawChain.chain || []);

  // 2. Migrate districts
  const districtNames = [...new Set((db.users || []).map((u) => u.district).filter(Boolean))];
  for (const name of districtNames) {
    await supabase.from('districts').upsert({ name, state: 'Kerala' }, { onConflict: 'name' });
  }
  const { data: districts } = await supabase.from('districts').select('id, name');
  const districtMap = Object.fromEntries((districts || []).map((d) => [d.name, d.id]));
  report.counts.districts = districtNames.length;

  // 3. Migrate users -> auth.users + profiles + user_roles
  const userIdMap = {};
  for (const u of db.users || []) {
    try {
      const { data: existing } = await supabase.from('profiles').select('id').eq('email', u.email).maybeSingle();
      let uid = existing?.id;
      if (!uid) {
        const { data: created, error } = await supabase.auth.admin.createUser({
          email: u.email,
          email_confirm: true,
          user_metadata: { name: u.name },
        });
        if (error) throw error;
        uid = created.user.id;
      }
      userIdMap[u.id] = uid;
      await supabase.from('profiles').upsert({
        id: uid,
        legacy_id: u.id,
        email: u.email,
        name: u.name,
        bio: u.bio || '',
        wallet_address: u.address || null,
        wallet_public_key: u.publicKey || null,
      });
      if (u.role) {
        await supabase.from('user_roles').upsert({ user_id: uid, role: u.role }, { onConflict: 'user_id,role' });
      }
    } catch (err) {
      report.errors.push({ entity: 'user', id: u.id, error: err.message });
    }
  }
  report.counts.users = Object.keys(userIdMap).length;

  // 4. Migrate listings
  let listingCount = 0;
  for (const p of db.products || []) {
    const sellerId = userIdMap[p.sellerId];
    if (!sellerId) continue;
    const { error } = await supabase.from('listings').upsert({
      legacy_id: p.id,
      seller_id: sellerId,
      title: p.name || p.title || 'Produce',
      category: p.category || 'produce',
      description: p.description || '',
      price_inr: Number(p.price || 0),
      unit: p.unit || 'kg',
      stock: Number(p.stock || 0),
      district_id: districtMap[p.district] || null,
      active: p.active !== false,
    }, { onConflict: 'legacy_id' });
    if (!error) listingCount++;
  }
  report.counts.listings = listingCount;

  // 5. Migrate blockchain ledger verbatim (preserving hashes & signatures)
  let blockCount = 0;
  let txCount = 0;
  for (const b of chain) {
    const { error: bErr } = await supabase.from('ledger_blocks').upsert({
      block_index: b.index,
      timestamp_ms: b.timestamp,
      previous_hash: b.previousHash,
      nonce: b.nonce,
      hash: b.hash,
    }, { onConflict: 'block_index' });
    if (!bErr) blockCount++;

    for (const tx of b.transactions || []) {
      const txId = tx.txId || `${b.index}-${tx.type}-${txCount}`;
      const { error: tErr } = await supabase.from('ledger_transactions').upsert({
        tx_id: txId,
        block_index: b.index,
        tx_type: tx.type,
        payload: tx.data || {},
        signature: tx.signature || '',
      }, { onConflict: 'tx_id' });
      if (!tErr) txCount++;
    }
  }
  report.counts.ledger_blocks = blockCount;
  report.counts.ledger_transactions = txCount;

  report.finishedAt = new Date().toISOString();
  console.log(JSON.stringify(report, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
