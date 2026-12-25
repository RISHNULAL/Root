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

const DEFAULT_DISTRICTS = {
  Thiruvananthapuram: ['Neyyattinkara', 'Kattakada', 'Nedumangad', 'Thiruvananthapuram', 'Chirayinkeezhu', 'Varkala'],
  Kollam: ['Kollam', 'Karunagappally', 'Kunnathur', 'Kottarakkara', 'Punalur', 'Pathanapuram'],
  Pathanamthitta: ['Adoor', 'Konni', 'Kozhencherry', 'Ranni', 'Mallappally', 'Thiruvalla'],
  Alappuzha: ['Ambalappuzha', 'Cherthala', 'Karthikappally', 'Chengannur', 'Mavelikkara', 'Kuttanad'],
  Kottayam: ['Kottayam', 'Changanassery', 'Kanjirappally', 'Meenachil (Pala)', 'Vaikom'],
  Idukki: ['Thodupuzha', 'Devikulam', 'Udumbanchola', 'Peerumade', 'Idukki'],
  Ernakulam: ['Kanayannur (Kochi)', 'Kochi', 'Aluva', 'Kunnathunad', 'Muvattupuzha', 'Kothamangalam', 'Paravur'],
  Thrissur: ['Thrissur', 'Chalakudy', 'Mukundapuram', 'Chavakkad', 'Kodungallur', 'Thalappilly', 'Kunnamkulam'],
  Palakkad: ['Palakkad', 'Alathur', 'Chittur', 'Ottappalam', 'Pattambi', 'Mannarkkad', 'Attappady'],
  Malappuram: ['Ernad (Manjeri)', 'Perinthalmanna', 'Nilambur', 'Ponnani', 'Tirur', 'Tirurangadi', 'Kondotty'],
  Kozhikode: ['Kozhikode', 'Vadakara', 'Koyilandy', 'Thamarassery'],
  Wayanad: ['Sulthan Bathery', 'Mananthavady', 'Vythiri (Kalpetta)'],
  Kannur: ['Kannur', 'Thalassery', 'Taliparamba', 'Iritty', 'Payyanur'],
  Kasaragod: ['Kasaragod', 'Hosdurg', 'Vellarikundu', 'Manjeshwaram'],
};

const buildDefaultLocalBodies = () => {
  const out = [];
  let i = 1;
  for (const [district, list] of Object.entries(DEFAULT_DISTRICTS)) {
    for (const name of list) {
      out.push({ id: `lb_${i++}`, district, name, type: 'Panchayath / Block' });
    }
  }
  return out;
};

const EMPTY = {
  users: [], products: [], orders: [], notices: [], reads: {},
  posts: [], uploads: [], threads: [], messages: [], seeds: [],
  bookmarks: {}, topics: [], workers: [], farmland_posts: [],
  conversations: [], conversation_members: [], groups: [], group_members: [],
  user_connections: [],
  order_items: [], order_status_history: [], payments: [], notifications: [],
  local_bodies: [],
  audit_logs: [],
  sessions: [],
  password_resets: [],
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
  get farmland_posts() { return (Array.isArray(this.data.farmland_posts) ? this.data.farmland_posts : (this.data.farmland_posts = [])); }
  get conversations() { return (Array.isArray(this.data.conversations) ? this.data.conversations : (this.data.conversations = [])); }
  get conversation_members() { return (Array.isArray(this.data.conversation_members) ? this.data.conversation_members : (this.data.conversation_members = [])); }
  get groups() { return (Array.isArray(this.data.groups) ? this.data.groups : (this.data.groups = [])); }
  get group_members() { return (Array.isArray(this.data.group_members) ? this.data.group_members : (this.data.group_members = [])); }
  get user_connections() { return (Array.isArray(this.data.user_connections) ? this.data.user_connections : (this.data.user_connections = [])); }
  get order_items() { return (Array.isArray(this.data.order_items) ? this.data.order_items : (this.data.order_items = [])); }
  get order_status_history() { return (Array.isArray(this.data.order_status_history) ? this.data.order_status_history : (this.data.order_status_history = [])); }
  get payments() { return (Array.isArray(this.data.payments) ? this.data.payments : (this.data.payments = [])); }
  get notifications() { return (Array.isArray(this.data.notifications) ? this.data.notifications : (this.data.notifications = [])); }
  get local_bodies() {
    if (!Array.isArray(this.data.local_bodies) || !this.data.local_bodies.length) {
      this.data.local_bodies = buildDefaultLocalBodies();
    }
    return this.data.local_bodies;
  }
  get audit_logs() {
    return (Array.isArray(this.data.audit_logs) ? this.data.audit_logs : (this.data.audit_logs = []));
  }
  get sessions() {
    return (Array.isArray(this.data.sessions) ? this.data.sessions : (this.data.sessions = []));
  }
  get password_resets() {
    return (Array.isArray(this.data.password_resets) ? this.data.password_resets : (this.data.password_resets = []));
  }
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

const DEFAULT_ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'suryaputhran2006@gmail.com';
const DEFAULT_ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'test123';

module.exports = { Store, DEFAULT_FEATURED_VIDEOS, DEFAULT_VIDEO_LIBRARY, DEFAULT_DISTRICTS, DEFAULT_ADMIN_EMAIL, DEFAULT_ADMIN_PASSWORD };
