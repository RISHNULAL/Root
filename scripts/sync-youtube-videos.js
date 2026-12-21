'use strict';
// Bulk YouTube Agriculture Video Sync using YouTube Data API v3 (Node 20+ native fetch).
// Usage: npm run sync-videos  (optional flags: --max=800 --dry-run)
// Requires YOUTUBE_API_KEY in .env or environment. Falls back gracefully to local library if unset.

const fs = require('fs');
const path = require('path');
const { Store } = require('../src/store');
const { upsertVideos, detectLanguage } = require('../src/videos');

const QUERIES = [
  { q: 'Kerala agriculture farming', category: 'Organic', tags: ['kerala', 'farming'] },
  { q: 'SRI paddy cultivation', category: 'Paddy', tags: ['paddy', 'sri', 'rice'] },
  { q: 'drip irrigation setup', category: 'Drip Irrigation', tags: ['drip irrigation', 'fertigation', 'water'] },
  { q: 'organic farming Malayalam', category: 'Organic', tags: ['organic', 'malayalam', 'kerala'] },
  { q: 'vegetable farming terrace garden', category: 'Vegetables', tags: ['vegetables', 'terrace garden'] },
  { q: 'coconut banana rubber farming Kerala', category: 'Coconut', tags: ['coconut', 'banana', 'kerala'] },
  { q: 'soil testing fertigation', category: 'Soil Testing', tags: ['soil testing', 'fertigation'] },
  { q: 'pest control IPM farming', category: 'Pest Control', tags: ['pest control', 'ipm'] },
  { q: 'polyhouse hydroponics greenhouse', category: 'Polyhouse', tags: ['polyhouse', 'greenhouse', 'hydroponics'] },
  { q: 'dairy poultry mushroom farming', category: 'Dairy', tags: ['dairy', 'poultry', 'mushroom'] },
  { q: 'agricultural machinery tractor harvester', category: 'Machinery', tags: ['machinery', 'tractor', 'harvester'] },
];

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

async function fetchStats(apiKey, ids) {
  const stats = new Map();
  for (let i = 0; i < ids.length; i += 50) {
    const chunk = ids.slice(i, i + 50);
    const url = `https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${encodeURIComponent(chunk.join(','))}&key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url);
    if (!res.ok) continue;
    const data = await res.json();
    for (const item of data.items || []) {
      stats.set(item.id, Number(item.statistics?.viewCount) || 0);
    }
  }
  return stats;
}

async function main() {
  const rootDir = path.join(__dirname, '..');
  loadEnvFile(path.join(rootDir, '.env'));

  const args = process.argv.slice(2);
  const maxArg = args.find((a) => a.startsWith('--max='));
  const targetMax = Math.min(1200, Math.max(50, Number(maxArg?.split('=')[1]) || 800));
  const dryRun = args.includes('--dry-run');

  const dataDir = process.env.DATA_DIR || path.join(rootDir, 'data');
  const db = new Store(path.join(dataDir, 'db.json'));
  const apiKey = (process.env.YOUTUBE_API_KEY || '').trim();

  if (!apiKey) {
    // Ensure default local fallback library is present so the app always has videos.
    const existing = db.videos.length;
    if (!dryRun) db.save();
    console.log(`YOUTUBE_API_KEY is not set. Keeping local fallback library (${existing} video(s)).`);
    console.log('To sync 500–1,000+ real YouTube agriculture videos, add this line to .env and re-run:');
    console.log('  YOUTUBE_API_KEY=your_youtube_data_api_v3_key');
    console.log('  npm run sync-videos');
    return;
  }

  const collected = [];
  const seen = new Set(db.videos.map((v) => v.videoId));
  const perQueryCap = Math.max(50, Math.ceil(targetMax / QUERIES.length));

  console.log(`Syncing up to ${targetMax} agriculture videos across ${QUERIES.length} categories...`);

  for (const { q, category, tags } of QUERIES) {
    if (collected.length >= targetMax) break;
    let pageToken = '';
    let got = 0;

    while (got < perQueryCap && collected.length < targetMax) {
      const batch = Math.min(50, perQueryCap - got);
      const params = new URLSearchParams({
        part: 'snippet',
        type: 'video',
        videoEmbeddable: 'true',
        safeSearch: 'strict',
        maxResults: String(batch),
        q,
        key: apiKey,
        ...(pageToken && { pageToken }),
      });
      const res = await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        console.warn(`  [${category}] skipped (${res.status}): ${err?.error?.message || 'API error'}`);
        break;
      }
      const data = await res.json();
      const items = data.items || [];
      if (!items.length) break;

      for (const item of items) {
        const videoId = item.id?.videoId;
        if (!videoId || seen.has(videoId)) continue;
        seen.add(videoId);
        const sn = item.snippet || {};
        collected.push({
          videoId,
          title: sn.title || q,
          channelTitle: sn.channelTitle || 'YouTube',
          thumbnail: sn.thumbnails?.high?.url || sn.thumbnails?.medium?.url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
          category,
          tags,
          language: detectLanguage(`${sn.title || ''} ${q}`),
          source: 'youtube-api',
          addedBy: 'youtube-sync',
          views: 0,
          createdAt: sn.publishedAt ? Date.parse(sn.publishedAt) || Date.now() : Date.now(),
        });
        got++;
        if (collected.length >= targetMax) break;
      }

      pageToken = data.nextPageToken || '';
      if (!pageToken) break;
    }
    console.log(`  [${category}] collected +${got} (running total: ${collected.length})`);
  }

  if (collected.length) {
    console.log('Fetching view counts in batches of 50...');
    const stats = await fetchStats(apiKey, collected.map((v) => v.videoId));
    for (const v of collected) v.views = stats.get(v.videoId) || 0;
  }

  if (dryRun) {
    console.log(`Dry run complete: would add ${collected.length} new videos.`);
    return;
  }

  const result = upsertVideos(db, collected, { source: 'youtube-api', addedBy: 'youtube-sync' });
  db.save();
  console.log(`Sync complete: added ${result.added}, updated ${result.updated}, library total ${result.total} videos.`);
}

main().catch((err) => {
  console.error('Sync failed:', err.message);
  process.exit(1);
});
