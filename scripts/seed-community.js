'use strict';
// Add demo community content to a RUNNING server without wiping anything.
// Usage: node scripts/seed-community.js http://127.0.0.1:3000
// Needs the standard demo accounts (from `npm run seed`). Safe to re-run: it only adds what is missing.

const { addCommunityDemo, ensureHarvestDemo } = require('./demo-community');

const root = (process.argv[2] || 'http://127.0.0.1:3000').replace(/\/$/, '');
addCommunityDemo(root)
  .then((r) => console.log(r.skipped ? 'Community demo data already present.' : 'Community demo data added. New accounts (password demo1234): mentor@demo.in, farmer3@demo.in, beginner@demo.in'))
  .then(() => ensureHarvestDemo(root))
  .then((changes) => console.log(changes.length ? `Harvest dates updated:\n  ${changes.join('\n  ')}` : 'Harvest dates already up to date.'))
  .catch((e) => { console.error(e.message); process.exit(1); });
