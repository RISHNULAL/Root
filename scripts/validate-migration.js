'use strict';
/**
 * Validates Supabase migration integrity (counts + blockchain hash chain).
 * Usage: node --env-file-if-exists=.env scripts/validate-migration.js
 */
const { createClient } = require('@supabase/supabase-js');

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });

async function main() {
  const { count: profiles } = await supabase.from('profiles').select('*', { count: 'exact', head: true });
  const { count: listings } = await supabase.from('listings').select('*', { count: 'exact', head: true });
  const { data: blocks, error } = await supabase
    .from('ledger_blocks')
    .select('block_index, previous_hash, hash')
    .order('block_index', { ascending: true });

  if (error) throw error;

  let chainValid = true;
  for (let i = 1; i < (blocks || []).length; i++) {
    if (blocks[i].previous_hash !== blocks[i - 1].hash) {
      chainValid = false;
      console.error(`Chain break at block ${blocks[i].block_index}`);
    }
  }

  console.log(JSON.stringify({
    profiles,
    listings,
    ledger_blocks: (blocks || []).length,
    chainValid,
  }, null, 2));

  if (!chainValid) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
