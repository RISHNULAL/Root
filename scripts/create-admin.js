'use strict';
/**
 * Creates a hardened Admin user in Supabase Auth + profiles + user_roles.
 * Usage: node --env-file-if-exists=.env scripts/create-admin.js
 */
const crypto = require('crypto');
const { createClient } = require('@supabase/supabase-js');

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });

async function main() {
  const suffix = crypto.randomBytes(6).toString('hex');
  const email = process.env.ADMIN_EMAIL || `root-ops-${suffix}@agri-admin.local`;
  const password = process.env.ADMIN_PASSWORD || `${crypto.randomBytes(18).toString('base64url')}!A9#`;

  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name: 'Root System Admin' },
  });
  if (error) throw error;

  const uid = data.user.id;
  await supabase.from('profiles').upsert({
    id: uid,
    email,
    name: 'Root System Admin',
  });
  await supabase.from('user_roles').upsert({ user_id: uid, role: 'admin' }, { onConflict: 'user_id,role' });

  console.log('Admin created successfully (save these credentials securely):');
  console.log(`  Email:    ${email}`);
  console.log(`  Password: ${password}`);
  console.log(`  User ID:  ${uid}`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
