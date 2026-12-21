'use strict';
// Tiny JSON-file database for off-chain data (accounts, listings, orders, notices).

const fs = require('fs');
const path = require('path');

const DEFAULT_FEATURED_VIDEOS = [
  { id: 'vid-sri', topic: 'Paddy', title: 'SRI Method in Paddy: Better Rice Growth with Wider Spacing', channel: 'AgriTechExplained', youtubeUrl: 'https://www.youtube.com/watch?v=PRcm0z1E1g8', youtubeId: 'PRcm0z1E1g8', tags: ['paddy', 'sri', 'rice'], language: 'en', views: 18400 },
  { id: 'vid-drip', topic: 'Drip Irrigation', title: 'How to Setup Drip Irrigation for Small & Medium Farms', channel: 'Farm With Fred', youtubeUrl: 'https://www.youtube.com/watch?v=Elimzt9l-fg', youtubeId: 'Elimzt9l-fg', tags: ['drip irrigation', 'fertigation', 'water'], language: 'en', views: 24500 },
  { id: 'vid-organic', topic: 'Organic', title: 'Award-Winning Organic Farming in Kerala', channel: 'thanal outreach', youtubeUrl: 'https://www.youtube.com/watch?v=CsaQV7Cn_to', youtubeId: 'CsaQV7Cn_to', tags: ['organic', 'kerala', 'vegetables'], language: 'en', views: 31200 },
  { id: 'vid-soil', topic: 'Soil Testing', title: 'Demonstration on Collection of Soil Sample', channel: 'COA Sonai', youtubeUrl: 'https://www.youtube.com/watch?v=9ygfcwKW1Jk', youtubeId: '9ygfcwKW1Jk', tags: ['soil testing', 'fertigation', 'soil'], language: 'en', views: 12900 },
  { id: 'vid-seed', topic: 'Paddy', title: 'Salt Water Treatment for Selecting Quality Paddy Seeds', channel: 'ATMA Tuensang', youtubeUrl: 'https://www.youtube.com/watch?v=DCM4T7CLk-w', youtubeId: 'DCM4T7CLk-w', tags: ['paddy', 'seeds', 'seed selection'], language: 'en', views: 15600 },
  { id: 'vid-shelter', topic: 'Polyhouse', title: 'Modern Polyhouse Farming Success Story — Kerala', channel: 'Fresh Leaves', youtubeUrl: 'https://www.youtube.com/watch?v=3jJePol_5aM', youtubeId: '3jJePol_5aM', tags: ['polyhouse', 'rain shelter', 'kerala', 'vegetables'], language: 'en', views: 27800 },
];

const DEFAULT_VIDEO_LIBRARY = DEFAULT_FEATURED_VIDEOS.map((v, i) => ({
  videoId: v.youtubeId,
  type: 'video',
  youtubeUrl: v.youtubeUrl,
  title: v.title,
  channelTitle: v.channel,
  thumbnail: `https://img.youtube.com/vi/${v.youtubeId}/hqdefault.jpg`,
  category: v.topic,
  tags: v.tags,
  language: v.language,
  source: 'seed',
  addedBy: 'system',
  views: v.views,
  createdAt: 1730000000000 + i * 60000,
}));

function loadFallbackVideos(dbFile) {
  const candidates = [];
  if (dbFile) candidates.push(path.join(path.dirname(dbFile), 'videos.json'));
  candidates.push(path.join(__dirname, '..', 'data', 'videos.json'));
  for (const p of candidates) {
    if (!fs.existsSync(p)) continue;
    try {
      const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
      const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.videos) ? parsed.videos : null;
      if (list && list.length) return structuredClone(list);
    } catch { /* fall through */ }
  }
  return structuredClone(DEFAULT_VIDEO_LIBRARY);
}

const EMPTY = {
  users: [], products: [], orders: [], notices: [], reads: {},
  posts: [], uploads: [], threads: [], messages: [], seeds: [],
  bookmarks: {}, topics: [], workers: [],
  videos: [],
  interactions: {},
  follows: {},
  settings: {
    tagline: 'Farmer & Krishi Bhavan Network',
    bannerText: '',
    bannerActive: false,
    learnVideos: {},
    featuredVideos: DEFAULT_FEATURED_VIDEOS,
  },
};

class Store {
  constructor(file) {
    this.file = file;
    this.data = structuredClone(EMPTY);
    if (file && fs.existsSync(file)) this.data = { ...this.data, ...JSON.parse(fs.readFileSync(file, 'utf8')) };
  }

  save() {
    if (!this.file) return;
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = this.file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2));
    fs.renameSync(tmp, this.file);
  }

  get users() { return this.data.users; }
  get products() { return this.data.products; }
  get orders() { return this.data.orders; }
  get notices() { return this.data.notices; }
  get reads() { return this.data.reads; }
  get posts() { return this.data.posts; }
  get uploads() { return this.data.uploads; }
  get threads() { return this.data.threads; }
  get messages() { return this.data.messages; }
  get seeds() { return this.data.seeds; }
  get bookmarks() { return this.data.bookmarks; }
  get topics() { return this.data.topics; }
  get workers() { return this.data.workers; }
  get videos() {
    if (!Array.isArray(this.data.videos) || !this.data.videos.length) {
      this.data.videos = loadFallbackVideos(this.file);
    }
    return this.data.videos;
  }
  get interactions() {
    if (!this.data.interactions || typeof this.data.interactions !== 'object' || Array.isArray(this.data.interactions)) {
      this.data.interactions = {};
    }
    return this.data.interactions;
  }
  get follows() {
    if (!this.data.follows || typeof this.data.follows !== 'object' || Array.isArray(this.data.follows)) {
      this.data.follows = {};
    }
    return this.data.follows;
  }
  get settings() {
    const s = this.data.settings || {};
    return (this.data.settings = {
      ...EMPTY.settings,
      ...s,
      featuredVideos: Array.isArray(s.featuredVideos) ? s.featuredVideos : structuredClone(DEFAULT_FEATURED_VIDEOS),
    });
  }
}

module.exports = { Store, DEFAULT_FEATURED_VIDEOS, DEFAULT_VIDEO_LIBRARY };
