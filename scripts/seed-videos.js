'use strict';
// Seed the 13 curated YouTube agriculture videos & Shorts into data/videos.json
// and the active Store database (db.json inside DATA_DIR). Idempotent & deduplicated.

const fs = require('fs');
const path = require('path');
const { Store } = require('../src/store');
const { parseYouTubeId } = require('../src/community');
const { normalizeVideo, upsertVideos, fetchYouTubeOEmbed, detectLanguage } = require('../src/videos');

const SEED_URLS = [
  'https://www.youtube.com/watch?v=DpLEhu2fuHc',
  'https://youtu.be/JXGeXWowiuc',
  'https://youtu.be/L_RCG1vep6k',
  'https://youtube.com/shorts/OpW9UqVxGpM',
  'https://youtube.com/shorts/eSaC0Mxtq1s',
  'https://youtube.com/shorts/0A6CLu4l8mE',
  'https://youtube.com/shorts/3OKtjPpOZyU',
  'https://youtube.com/shorts/sfyrwMfNLyM',
  'https://youtube.com/shorts/MG06s2QV0Y4',
  'https://youtube.com/shorts/JW2QII-JZmc',
  'https://youtube.com/shorts/xtgNI8UI9lo',
  'https://youtube.com/shorts/VbOATSyK0RM',
  'https://youtube.com/shorts/OiM7EUQj8oM',
];

const CATEGORY_RULES = [
  [/paddy|rice|sri|നെല്ല്/i, 'Paddy', ['paddy', 'rice']],
  [/banana|nendran|plantain|വാഴ/i, 'Banana', ['banana', 'fruit']],
  [/coconut|തെങ്ങ്/i, 'Coconut', ['coconut', 'kerala']],
  [/spice|pepper|cardamom|turmeric|ginger|chilli|കുരുമുളക്/i, 'Spices', ['spices', 'kerala']],
  [/drip|irrigation|fertigation|water|ജലസേചനം/i, 'Drip Irrigation', ['drip irrigation', 'water']],
  [/soil|compost|fertiliz|manure|മണ്ണ്|വളം/i, 'Soil Testing', ['soil testing', 'fertigation']],
  [/pest|insect|disease|fungus|ipm|neem|കീട/i, 'Pest Control', ['pest control', 'organic']],
  [/polyhouse|greenhouse|hydroponic|rain ?shelter/i, 'Polyhouse', ['polyhouse', 'greenhouse']],
  [/dairy|cow|goat|poultry|hen|mushroom|പശു|കൂൺ/i, 'Dairy', ['dairy', 'livestock']],
  [/tractor|tiller|machine|harvester|tool|drone|sprayer|യന്ത്രം/i, 'Machinery', ['machinery', 'tools']],
  [/vegetable|tomato|brinjal|okra|cucumber|terrace|garden|പച്ചക്കറി/i, 'Vegetables', ['vegetables', 'farming']],
  [/organic|natural|bio|ജൈവ/i, 'Organic', ['organic', 'kerala']],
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

function inferCategory(title, type) {
  for (const [re, category, tags] of CATEGORY_RULES) {
    if (re.test(title)) {
      return { category, tags: [...tags, ...(type === 'short' ? ['shorts'] : [])] };
    }
  }
  return {
    category: 'Organic',
    tags: ['agriculture', 'farming', ...(type === 'short' ? ['shorts'] : [])],
  };
}

async function main() {
  const rootDir = path.join(__dirname, '..');
  loadEnvFile(path.join(rootDir, '.env'));

  const dataDir = process.env.DATA_DIR || path.join(rootDir, 'data');
  fs.mkdirSync(dataDir, { recursive: true });
  const videosJsonPath = path.join(dataDir, 'videos.json');
  const dbPath = path.join(dataDir, 'db.json');

  // Parse and deduplicate target URLs while preserving order.
  const targets = [];
  const seen = new Set();
  for (const rawUrl of SEED_URLS) {
    const videoId = parseYouTubeId(rawUrl);
    if (!videoId || seen.has(videoId)) continue;
    seen.add(videoId);
    const type = /\/shorts\//i.test(rawUrl) ? 'short' : 'video';
    targets.push({ rawUrl, videoId, type });
  }

  const baseTime = 1735689600000;
  const resolved = [];
  let oembedOk = 0;

  for (let i = 0; i < targets.length; i++) {
    const { videoId, type } = targets[i];
    const meta = await fetchYouTubeOEmbed(videoId, { timeoutMs: 8000 });
    const title = meta?.title || (type === 'short' ? `Agriculture Short (${videoId})` : `Agriculture Video (${videoId})`);
    const channelTitle = meta?.channelTitle || 'YouTube';
    const thumbnail = meta?.thumbnail || `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
    if (meta?.title) oembedOk++;

    const { category, tags } = inferCategory(`${title} ${channelTitle}`, type);
    const item = normalizeVideo({
      videoId,
      type,
      youtubeUrl: type === 'short'
        ? `https://www.youtube.com/shorts/${videoId}`
        : `https://www.youtube.com/watch?v=${videoId}`,
      title,
      channelTitle,
      thumbnail,
      category,
      tags,
      language: meta?.language || detectLanguage(title),
      source: 'seed',
      addedBy: 'system',
      views: 0,
      createdAt: baseTime + (targets.length - i) * 60000,
    }, { source: 'seed', addedBy: 'system' });

    if (item) resolved.push(item);
    console.log(`[${i + 1}/${targets.length}] ${item.type.padEnd(5)} ${item.videoId} | ${meta?.title ? 'oEmbed' : 'fallback'} | ${item.title}`);
  }

  // Write fallback data/videos.json first so Store loads these if db.videos is empty.
  const tmp = videosJsonPath + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(resolved, null, 2));
  fs.renameSync(tmp, videosJsonPath);

  const db = new Store(dbPath);
  const result = upsertVideos(db, resolved, { source: 'seed', addedBy: 'system' });
  db.save();

  console.log(`\nSaved ${resolved.length} videos to ${videosJsonPath} (${oembedOk}/${resolved.length} via oEmbed).`);
  console.log(`Database sync (${dbPath}): added ${result.added}, updated ${result.updated}, total ${result.total}.`);
}

main().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
