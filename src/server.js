'use strict';
const path = require('path');
const { createApp } = require('./app');
const { getSupabaseAuthConfig } = require('./supabase-admin-sync');

const port = Number(process.env.PORT) || 3000;
const sbAuth = getSupabaseAuthConfig();
if (sbAuth.active && process.env.NODE_ENV !== 'test') {
  console.log(`[AUTH] Mode: SUPABASE (${sbAuth.url})`);
} else {
  console.log('[AUTH] Mode: LOCAL FALLBACK (missing SUPABASE_URL / SUPABASE_ANON_KEY)');
}
const { server, cleanupCancelledOrders } = createApp({
  dataDir: process.env.DATA_DIR || path.join(__dirname, '..', 'data'),
  difficulty: Number(process.env.POW_DIFFICULTY) || 3,
  officerCode: process.env.OFFICER_CODE || 'KRISHI-DEMO',
  developerCode: process.env.DEV_CODE || 'ROOT-DEV',
});

// Clean up cancelled orders older than 1 hour on startup and every 5 minutes.
try { cleanupCancelledOrders(); } catch { /* ignore */ }
setInterval(() => {
  try {
    const res = cleanupCancelledOrders();
    if (res?.deletedCount) console.log(`Cleared ${res.deletedCount} expired cancelled order(s)`);
  } catch { /* ignore */ }
}, 5 * 60 * 1000).unref();

server.listen(port, () => console.log(`root running at http://localhost:${port}`));
