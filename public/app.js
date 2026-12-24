'use strict';
// root: mobile-first single-page PWA (no framework).

const $ = (s, el = document) => el.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const when = (t) => new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const short = (h, n = 10) => (h ? `${h.slice(0, n)}…` : '');
const CAT_EMOJI = { Fruits: '🍎', Vegetables: '🥬', Grains: '🌾', Seeds: '🌱', 'Agri-Rentals': '🚜', Spices: '🌶️', Dairy: '🥛', Other: '🧺' };
const NAME_EMOJI = [
  [/tractor|tiller|harvester|drone|pump|sprayer|tool/, '🚜'],
  [/seed|cuttings|seedling/, '🌱'],
  [/coconut/, '🥥'], [/banana|nendran|plantain/, '🍌'], [/mango/, '🥭'], [/pineapple/, '🍍'], [/water ?melon/, '🍉'],
  [/melon/, '🍈'], [/grape/, '🍇'], [/orange/, '🍊'], [/lemon|lime/, '🍋'], [/strawberr/, '🍓'], [/cherr/, '🍒'],
  [/peach/, '🍑'], [/pear\b/, '🍐'], [/kiwi/, '🥝'], [/avocado/, '🥑'], [/apple/, '🍎'], [/tomato/, '🍅'],
  [/sweet potato/, '🍠'], [/potato/, '🥔'], [/carrot/, '🥕'], [/corn|maize/, '🌽'], [/chill?i/, '🌶️'],
  [/cucumber/, '🥒'], [/brinjal|eggplant|aubergine/, '🍆'], [/onion/, '🧅'], [/garlic/, '🧄'], [/mushroom/, '🍄'],
  [/broccoli/, '🥦'], [/milk/, '🥛'], [/cheese|paneer/, '🧀'], [/\beggs?\b/, '🥚'], [/honey/, '🍯'],
  [/peanut|groundnut/, '🥜'], [/\btea\b/, '🍵'], [/coffee/, '☕'], [/rice|paddy|matta|navara/, '🌾'],
];
const productEmoji = (p) => {
  const n = String(p.name || '').toLowerCase();
  const hit = NAME_EMOJI.find(([re]) => re.test(n));
  return hit ? hit[1] : CAT_EMOJI[p.category] || '🧺';
};
const ICONS = {
  feed: '<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M8 9h8"/><path d="M8 13h8"/><path d="M8 17h5"/>',
  forum: '<path d="M4 6.5h12a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H8l-4 3v-3H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1z"/><path d="M17 9.5h3a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-1v2.5l-3-2.5h-4"/>',
  bookmark: '<path d="M6.5 4.5h11a1 1 0 0 1 1 1v15l-6.5-4-6.5 4v-15a1 1 0 0 1 1-1z"/>',
  share: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4.1"/><path d="m8.2 13.2 7.6 4.1"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3z"/>',
  play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>',
  pause: '<rect x="7" y="5" width="3.5" height="14" rx="1" fill="currentColor" stroke="none"/><rect x="13.5" y="5" width="3.5" height="14" rx="1" fill="currentColor" stroke="none"/>',
  volumeOn: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.2a9.5 9.5 0 0 1 0 13.6"/>',
  volumeOff: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16.5 9.5 5 5"/><path d="m21.5 9.5-5 5"/>',
  work: '<rect x="3.5" y="7" width="17" height="13" rx="2"/><path d="M8.5 7V5a1.5 1.5 0 0 1 1.5-1.5h4A1.5 1.5 0 0 1 15.5 5v2"/><path d="M3.5 12.5h17"/>',
  market: '<path d="M4 9.5V19a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19V9.5"/><path d="M3 9.5 4.8 4.5h14.4L21 9.5a2.4 2.4 0 0 1-4.5 1.1 2.4 2.4 0 0 1-4.5 0 2.4 2.4 0 0 1-4.5 0A2.4 2.4 0 0 1 3 9.5z"/><path d="M9.5 20.5v-5.5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v5.5"/>',
  cart: '<circle cx="9.5" cy="19.5" r="1.4"/><circle cx="17.5" cy="19.5" r="1.4"/><path d="M3 4.5h2.5l2 10.5h11l2-7H6.2"/>',
  farm: '<path d="M12 21v-9"/><path d="M12 12C12 8 9.5 5.5 4.5 5.5 4.5 9.5 7 12 12 12z"/><path d="M12 14.5c0-3.5 2.4-6 7.5-6 0 3.9-2.6 6-7.5 6z"/>',
  orders: '<path d="M20.5 7.5 12 3 3.5 7.5 12 12z"/><path d="M3.5 7.5v9L12 21l8.5-4.5v-9"/><path d="M12 12v9"/><path d="m7.8 5.3 8.5 4.5"/>',
  inbox: '<path d="M3 13.5 5.8 5h12.4l2.8 8.5"/><path d="M3 13.5V19h18v-5.5h-5.2l-1.6 2.5H9.8l-1.6-2.5z"/>',
  knowledge: '<path d="M12 6.8C10 5.2 7 4.6 3.5 5v13.5c3.5-.4 6.5.2 8.5 1.8 2-1.6 5-2.2 8.5-1.8V5C17 4.6 14 5.2 12 6.8z"/><path d="M12 6.8v13.5"/>',
  account: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.6-3.6 3.6-6 7.5-6s6.9 2.4 7.5 6"/>',
  ledger: '<path d="M10 13.5a4 4 0 0 0 5.7.3l3-3a4 4 0 0 0-5.7-5.6l-1.2 1.2"/><path d="M14 10.5a4 4 0 0 0-5.7-.3l-3 3a4 4 0 0 0 5.7 5.6l1.2-1.2"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  shield: '<path d="M12 3 19.5 6v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
  leaf: '<path d="M5 19.5C5 11 10 5 20 4.5 19.5 14 14 19 6 19"/><path d="M5 19.5 13 11.5"/>',
  key: '<circle cx="8" cy="15.5" r="4"/><path d="m11 12.5 8.5-8.5"/><path d="m16.5 7 2.5 2.5"/><path d="m14.5 9 1.8 1.8"/>',
  install: '<path d="M12 4v11"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/><path d="M5 20h14"/>',
  logout: '<path d="M9.5 4H6.5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3"/><path d="m15.5 16.5 4.5-4.5-4.5-4.5"/><path d="M20 12H10"/>',
  chevron: '<path d="m9.5 6 6 6-6 6"/>',
  back: '<path d="m14.5 6-6 6 6 6"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  edit: '<path d="M4.5 19.5h4l10.3-10.3a2.1 2.1 0 0 0-3-3L5.5 16.5z"/><path d="m14 7.5 3 3"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  x: '<path d="M6.5 6.5 17.5 17.5"/><path d="M17.5 6.5 6.5 17.5"/>',
  pin: '<path d="M12 21s6.5-5.7 6.5-11a6.5 6.5 0 0 0-13 0c0 5.3 6.5 11 6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  phone: '<path d="M6 3.5h3l1.8 4.6-2.3 1.4a11 11 0 0 0 6 6l1.4-2.3 4.6 1.8v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4 5.7a2 2 0 0 1 2-2.2z"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  pinned: '<path d="M9 3.5h6l-1 6.5 3 3H7l3-3z"/><path d="M12 13v7.5"/>',
  external: '<path d="M14 4h6v6"/><path d="m20 4-8.5 8.5"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  scheme: '<path d="M3.5 12.5V4h8.5l8.5 8.5-8 8z"/><circle cx="8" cy="8.5" r="1.4"/>',
  alert: '<path d="M10.3 4.5 2.8 17.5A2 2 0 0 0 4.5 20.5h15a2 2 0 0 0 1.7-3L13.7 4.5a2 2 0 0 0-3.4 0z"/><path d="M12 9.5v4"/><path d="M12 17h.01"/>',
  update: '<path d="M4 10v4h3l8.5 4.5v-13L7 10z"/><path d="M18.5 9a4 4 0 0 1 0 6"/>',
  sliders: '<path d="M4 6.5h9"/><path d="M17 6.5h3"/><path d="M4 12h3"/><path d="M11 12h9"/><path d="M4 17.5h11"/><path d="M19 17.5h1"/><circle cx="15" cy="6.5" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17.5" r="2"/>',
  office: '<path d="M3 20.5h18"/><path d="M5 20.5V10"/><path d="M9.7 20.5V10"/><path d="M14.3 20.5V10"/><path d="M19 20.5V10"/><path d="M2.5 10 12 4l9.5 6z"/>',
  truck: '<path d="M2.5 6.5h11v10h-11z"/><path d="M13.5 10h4l3 3.2v3.3h-7"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17.5" cy="17.5" r="1.8"/>',
  lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  flask: '<path d="M9 3.5h6"/><path d="M10 3.5v6L4.6 18.4A1.8 1.8 0 0 0 6.2 21h11.6a1.8 1.8 0 0 0 1.6-2.6L14 9.5v-6"/><path d="M7 15h10"/>',
  hide: '<path d="M10.6 5.6A9.8 9.8 0 0 1 12 5.5c5 0 8.5 4.5 9.5 6.5a15 15 0 0 1-2.6 3.4"/><path d="M6.5 7.6C4.5 8.9 3.2 10.7 2.5 12c1 2 4.5 6.5 9.5 6.5a9.6 9.6 0 0 0 4.4-1.1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="m3 3 18 18"/>',
  show: '<path d="M2.5 12c1-2 4.5-6.5 9.5-6.5s8.5 4.5 9.5 6.5c-1 2-4.5 6.5-9.5 6.5S3.5 14 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-3.4 3.1-5.5 6.5-5.5s6 2.1 6.5 5.5"/><path d="M15.5 4.8a3.5 3.5 0 0 1 0 6.4"/><path d="M18 14.9c2 .7 3.2 2.5 3.5 5.1"/>',
  heart: '<path d="M12 20.3s-7.8-4.6-8.9-9.9C2.4 7 4.6 4.3 7.6 4.3c1.9 0 3.4 1 4.4 2.6 1-1.6 2.5-2.6 4.4-2.6 3 0 5.2 2.7 4.5 6.1-1.1 5.3-8.9 9.9-8.9 9.9z"/>',
  comment: '<path d="M20.5 11.6a8.4 8.4 0 0 1-12.3 7.4L3.5 20.5l1.6-4.4a8.4 8.4 0 1 1 15.4-4.5z"/>',
  send: '<path d="M21 3 10.5 13.5"/><path d="M21 3 14.5 21l-4-7.5L3 9.5z"/>',
  image: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><circle cx="9" cy="9" r="1.8"/><path d="m20.5 15.5-4.5-4.5L5.5 20.5"/>',
  award: '<circle cx="12" cy="9" r="5.5"/><path d="m8.6 13.3-1.6 7.2 5-2.6 5 2.6-1.6-7.2"/>',
  swap: '<path d="M4 8h14"/><path d="m14.5 4.5 3.5 3.5-3.5 3.5"/><path d="M20 16H6"/><path d="m9.5 12.5-3.5 3.5 3.5 3.5"/>',
  gift: '<rect x="3.5" y="8.5" width="17" height="4" rx="1"/><path d="M5 12.5v8h14v-8"/><path d="M12 8.5v12"/><path d="M12 8.5S10.5 3.5 7.8 4.2C6 4.7 6.4 7.6 8.5 8.5"/><path d="M12 8.5s1.5-5 4.2-4.3c1.8.5 1.4 3.4-.7 4.3"/>',
  trash: '<path d="M4.5 6.5h15"/><path d="M9.5 6.5V4.5h5v2"/><path d="M6.5 6.5l1 13.5h9l1-13.5"/><path d="M10 10.5v6"/><path d="M14 10.5v6"/>',
  message: '<path d="M4.5 5.5h15a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H11l-4.5 3.5v-3.5h-2a1 1 0 0 1-1-1v-10a1 1 0 0 1 1-1z"/><path d="M8 10h8"/><path d="M8 13.5h5"/>',
  mentor: '<path d="M2.5 9.5 12 5l9.5 4.5L12 14z"/><path d="M6.5 11.5v4.3c1.5 1.4 3.4 2.2 5.5 2.2s4-.8 5.5-2.2v-4.3"/><path d="M21.5 9.5v5"/>',
  seed: '<path d="M12 21.5c-4.2 0-7-3-7-7.2C5 8.8 12 2.5 12 2.5s7 6.3 7 11.8c0 4.2-2.8 7.2-7 7.2z"/><path d="M12 21.5V11"/><path d="m12 15 3-3"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17"/><path d="M8 3v4"/><path d="M16 3v4"/>',
  wallet: '<path d="M19 7.5V6a2 2 0 0 0-2-2H5.5a2 2 0 0 0 0 4H19a1.5 1.5 0 0 1 1.5 1.5V18a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V6"/><path d="M16.5 14h.01"/>',
  bell: '<path d="M6.5 10a5.5 5.5 0 0 1 11 0c0 5 2 6.5 2 6.5H4.5s2-1.5 2-6.5"/><path d="M10 19.5a2.2 2.2 0 0 0 4 0"/>',
  create: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8"/><path d="M8 12h8"/>',
  code: '<path d="m8.5 8-4.5 4 4.5 4"/><path d="m15.5 8 4.5 4-4.5 4"/><path d="m13.2 5.5-2.4 13"/>',
  switch: '<path d="M7 7h11l-3-3"/><path d="M17 17H6l3 3"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/>',
  crosshair: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.2"/><path d="M12 2v3"/><path d="M12 19v3"/><path d="M2 12h3"/><path d="M19 12h3"/>',
};

const ML_RE = /[\u0D00-\u0D7F]/;
const ml = (s) => (ML_RE.test(String(s ?? '')) ? ' lang="ml"' : '');
const segmenter = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
const initial = (name) => {
  const t = String(name || '?').trim();
  const g = segmenter ? segmenter.segment(t)[Symbol.iterator]().next().value?.segment : Array.from(t)[0];
  return (g || '?').toLocaleUpperCase();
};
const ago = (t) => {
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 60) return 'now';
  const [n, u] = s < 3600 ? [s / 60, 'm'] : s < 86400 ? [s / 3600, 'h'] : s < 604800 ? [s / 86400, 'd'] : [0, ''];
  return u ? `${Math.floor(n)}${u}` : new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};
const harvest = (d, { short = false } = {}) => {
  const t = new Date(`${d}T00:00:00`);
  if (!d || Number.isNaN(t.getTime())) return null;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const showYear = short ? Math.abs(t - today) > 300 * 864e5 : t.getFullYear() !== today.getFullYear();
  const label = t.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', ...(showYear && { year: 'numeric' }) });
  return t > today ? { due: true, text: `Harvest due ${label}` } : { due: false, text: `Harvested ${label}` };
};
const harvestTag = (d) => { const h = harvest(d); return h ? `<span class="tag ${h.due ? 'amber' : 'blue'} harvest">${icon('calendar')}${h.text}</span>` : ''; };
const harvestInput = (value = '') => {
  const iso = (days) => new Date(Date.now() + days * 864e5).toISOString().slice(0, 10);
  return `<div><label for="harvest">Harvest date <span class="muted">(optional)</span></label>
    <input id="harvest" name="harvestDate" type="date" value="${esc(value)}" min="${iso(-365 * 5 + 1)}" max="${iso(365 * 2 - 1)}"></div>`;
};
const icon = (name, cls = '') => `<svg class="i${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name]}</svg>`;
const NOTICE_LABEL = { scheme: ['Scheme', 'amber'], alert: ['Alert', 'red'], update: ['Update', 'blue'] };
const STATUS = {
  PENDING_PAYMENT: ['Awaiting payment', 'amber', 0], PLACED: ['Paid · to ship', 'blue', 1],
  SHIPPED: ['Shipped', 'blue', 2], DELIVERED: ['Delivered', '', 3], REJECTED: ['Rejected · refunded', 'red', 0],
  REFUNDING: ['Refunding', 'amber', 0],
};
const WORK_SKILLS = ['Harvesting', 'Planting', 'Land Prep', 'Spraying & Drone', 'Irrigation', 'General Farm Labor'];

const state = {
  token: localStorage.getItem('token') || sessionStorage.getItem('token'), user: null, unread: 0, installEvent: null, community: { unread: 0, pending: 0, attention: 0 }, cleanups: [],
  feedQuery: '', onFeedSearch: null,
  meta: { categories: [], noticeTypes: [], districts: [], subDistricts: [], payments: { mode: 'wallet' } },
  settings: { tagline: 'Farmer & Krishi Bhavan Network', bannerText: '', bannerActive: false, learnVideos: {}, featuredVideos: [] },
};
function applySettings() {
  const tag = $('#brand-tagline');
  if (tag && state.settings.tagline) tag.textContent = state.settings.tagline;
  const banner = $('#app-banner');
  if (banner) {
    const show = Boolean(state.settings.bannerActive && state.settings.bannerText);
    banner.hidden = !show;
    if (show) banner.innerHTML = `${icon('update')}<span>${esc(state.settings.bannerText)}</span>`;
  }
}
const online = () => state.meta.payments.mode === 'razorpay';
const money = (n) => '₹ ' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });

// ---------------- infrastructure ----------------
async function api(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch('/api' + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error(navigator.onLine ? 'Could not reach the server' : 'You are offline');
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && state.token && !['/login', '/auth/login', '/auth/switch', '/auth/sync-accounts'].includes(path)) {
    logout(false, { forget: false });
  }
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

function toast(msg, error = false) {
  const t = $('#toast');
  t.textContent = msg;
  t.className = 'show' + (error ? ' error' : '');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.className = ''), 3500);
}

function formData(form) {
  const out = {};
  for (const el of form.elements) {
    if (!el.name || (el.type === 'radio' && !el.checked)) continue;
    out[el.name] = el.type === 'checkbox' ? el.checked : el.value;
  }
  return out;
}

function onSubmit(form, fn) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('[type=submit]');
    if (btn) btn.disabled = true;
    try { await fn(formData(form)); } catch (err) { toast(err.message, true); } finally { if (btn) btn.disabled = false; }
  });
}

// Global single-active video controller: guarantees only one video & audio track plays at a time.
let activeVideoCard = null;
let activeVideoDeactivate = null;
let isGlobalMuted = true;

const videoController = {
  getActive: () => activeVideoCard,
  isMuted: () => isGlobalMuted,
  setMuted(muted) { isGlobalMuted = Boolean(muted); },
  pauseAllMedia(exceptRoot = null) {
    document.querySelectorAll('video').forEach((v) => {
      if (v.id === 'root-loader-video') return;
      if (exceptRoot && exceptRoot.contains(v)) return;
      try { v.pause(); v.muted = true; } catch { /* ignore */ }
    });
    document.querySelectorAll('iframe').forEach((f) => {
      if (exceptRoot && exceptRoot.contains(f)) return;
      if (!/youtube/i.test(f.src || '')) return;
      try {
        f.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }), '*');
        f.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: 'mute', args: [] }), '*');
      } catch { /* ignore */ }
    });
  },
  deactivateCurrent() {
    const prevFn = activeVideoDeactivate;
    activeVideoCard = null;
    activeVideoDeactivate = null;
    if (typeof prevFn === 'function') {
      try { prevFn(); } catch { /* ignore */ }
    }
    this.pauseAllMedia();
  },
  setActive(card, onDeactivate) {
    if (activeVideoCard && activeVideoCard !== card) {
      const prevFn = activeVideoDeactivate;
      activeVideoCard = null;
      activeVideoDeactivate = null;
      if (typeof prevFn === 'function') {
        try { prevFn(); } catch { /* ignore */ }
      }
    }
    this.pauseAllMedia(card);
    activeVideoCard = card || null;
    activeVideoDeactivate = card ? onDeactivate : null;
  },
};
window.videoController = videoController;

document.addEventListener('visibilitychange', () => {
  if (document.hidden) videoController.deactivateCurrent();
});

// If user manually starts any HTML5 <video>, pause & mute every other active video/iframe.
document.addEventListener('play', (e) => {
  const el = e.target;
  if (!(el instanceof HTMLVideoElement) || el.id === 'root-loader-video') return;
  const hostCard = el.closest('[data-autoplay-card]');
  if (hostCard && hostCard === activeVideoCard) return;
  videoController.pauseAllMedia(el);
  if (!hostCard && activeVideoCard) videoController.deactivateCurrent();
}, true);

function openModal(html, { close = true } = {}) {
  videoController.deactivateCurrent();
  $('#modal-body').innerHTML = html + (close ? '<div class="sheet-close"><button class="btn secondary small" data-close>Close</button></div>' : '');
  $('#modal-body').scrollTop = 0;
  sheet.reset();
  if (!$('#modal').open) $('#modal').showModal();
}
const closeModal = () => { sheet.reset(); if ($('#modal').open) $('#modal').close(); };

const sheet = (() => {
  const m = $('#modal'), body = $('#modal-body');
  const isSheet = () => matchMedia('(max-width: 767px)').matches;
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let g = null, closing = false, timer;
  const set = (y, animate) => {
    m.style.transition = animate ? 'transform .28s cubic-bezier(.2,.8,.2,1)' : 'none';
    m.style.transform = y ? `translateY(${y}px)` : '';
  };
  const reset = () => { g = null; closing = false; clearTimeout(timer); m.style.transition = ''; m.style.transform = ''; };
  const dismiss = () => {
    if (!m.open || closing) return;
    if (!isSheet() || reduced()) return closeModal();
    closing = true;
    set(m.offsetHeight + 24, true);
    timer = setTimeout(closeModal, 280);
  };
  const start = (x, y, target) => {
    if (!isSheet() || closing) return;
    const head = Boolean(target.closest('.sheet-head'));
    if (!head && (body.scrollTop > 0 || target.closest('input, textarea, select, [contenteditable]'))) return;
    g = { x, y, dy: 0, head, armed: false, samples: [[performance.now(), y]] };
  };
  const move = (x, y) => {
    if (!g) return false;
    if (!g.armed) {
      const dx = x - g.x, dy = y - g.y;
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return false;
      if (Math.abs(dx) > Math.abs(dy) || (!g.head && (dy <= 0 || body.scrollTop > 0))) { g = null; return false; }
      g.armed = true;
      if (!g.head) g.y = y;
    }
    g.dy = y - g.y;
    const now = performance.now();
    g.samples.push([now, y]);
    while (g.samples.length > 2 && now - g.samples[0][0] > 100) g.samples.shift();
    set(g.dy > 0 ? g.dy : -Math.min(24, Math.sqrt(-g.dy) * 2), false);
    return true;
  };
  const end = (cancelled) => {
    if (!g) return;
    const { dy, samples, armed } = g;
    g = null;
    if (!armed) return;
    const [t0, y0] = samples[0], [t1, y1] = samples[samples.length - 1];
    const v = t1 > t0 ? (y1 - y0) / (t1 - t0) : 0;
    if (!cancelled && (dy > Math.min(140, m.offsetHeight * 0.3) || (v > 0.5 && dy > 16))) dismiss();
    else set(0, true);
  };
  m.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) start(e.touches[0].clientX, e.touches[0].clientY, e.target);
    else end(true);
  }, { passive: true });
  m.addEventListener('touchmove', (e) => {
    if (g && move(e.touches[0].clientX, e.touches[0].clientY) && e.cancelable) e.preventDefault();
  }, { passive: false });
  m.addEventListener('touchend', () => end(false));
  m.addEventListener('touchcancel', () => end(true));
  m.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || !e.target.closest('.sheet-head')) return;
    start(e.clientX, e.clientY, e.target);
    if (g) m.setPointerCapture(e.pointerId);
  });
  m.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') move(e.clientX, e.clientY); });
  m.addEventListener('pointerup', (e) => { if (e.pointerType !== 'touch') end(false); });
  m.addEventListener('click', (e) => {
    const c = e.target.closest('[data-close]');
    if (c) return c.matches('a[href]') ? closeModal() : dismiss();
    if (e.target !== m) return;
    const r = m.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dismiss();
  });
  m.addEventListener('cancel', (e) => { e.preventDefault(); dismiss(); });
  m.addEventListener('close', reset);
  return { reset, dismiss };
})();

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement('script');
    s.src = src; s.onload = resolve; s.onerror = () => reject(new Error('Could not load the payment window. Check your connection.'));
    document.head.appendChild(s);
  });
}

// ---------------- multi-account saved sessions (localStorage) ----------------
const SAVED_ACCOUNTS_KEY = 'root_saved_accounts';

function getSavedAccounts() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVED_ACCOUNTS_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    // Normalize both new { userId, accessToken, refreshToken } and legacy { id, token } entries.
    return raw
      .filter((a) => a && typeof a === 'object' && a.email && (a.accessToken || a.token))
      .map((a) => ({
        userId: a.userId || a.id || '',
        email: String(a.email || '').trim().toLowerCase(),
        accessToken: a.accessToken || a.token || '',
        refreshToken: a.refreshToken || '',
        name: a.name || String(a.email || '').split('@')[0],
        role: a.role || 'user',
        avatar: a.avatar || a.avatarUrl || '',
        district: a.district || '',
        panchayath: a.panchayath || a.subDistrict || '',
        is_mentor: Boolean(a.is_mentor),
        mentor_scope: a.mentor_scope || null,
        mentor_specialty: a.mentor_specialty || '',
        expired: Boolean(a.expired),
        lastUsedAt: Number(a.lastUsedAt) || Date.now(),
      }));
  } catch {
    return [];
  }
}

function saveSavedAccounts(list) {
  try {
    const clean = (Array.isArray(list) ? list : []).map((a) => ({
      userId: a.userId || a.id || '',
      email: String(a.email || '').trim().toLowerCase(),
      accessToken: a.accessToken || a.token || '',
      refreshToken: a.refreshToken || '',
      name: a.name || String(a.email || '').split('@')[0],
      role: a.role || 'user',
      avatar: a.avatar || a.avatarUrl || '',
      district: a.district || '',
      panchayath: a.panchayath || a.subDistrict || '',
      is_mentor: Boolean(a.is_mentor),
      mentor_scope: a.mentor_scope || null,
      mentor_specialty: a.mentor_specialty || '',
      expired: Boolean(a.expired),
      lastUsedAt: Number(a.lastUsedAt) || Date.now(),
    })).filter((a) => a.email && (a.accessToken || a.refreshToken));
    localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(clean));
  } catch { /* storage unavailable */ }
}

function upsertSavedAccount(user, accessToken, refreshToken = '') {
  if (!user?.email || !accessToken) return;
  const emailKey = String(user.email).trim().toLowerCase();
  const prev = getSavedAccounts().find((a) => a.email.toLowerCase() === emailKey || (user.id && a.userId === user.id));
  const list = getSavedAccounts().filter((a) => a.email.toLowerCase() !== emailKey && (!(user.id || user.userId) || a.userId !== (user.id || user.userId)));
  list.unshift({
    userId: user.id || user.userId || prev?.userId || '',
    email: emailKey,
    accessToken,
    refreshToken: refreshToken || prev?.refreshToken || '',
    name: user.name || prev?.name || emailKey.split('@')[0],
    role: user.role || prev?.role || 'user',
    avatar: user.avatar || user.avatarUrl || prev?.avatar || '',
    district: user.district || prev?.district || '',
    panchayath: user.panchayath || user.subDistrict || prev?.panchayath || '',
    is_mentor: Boolean(user.is_mentor),
    mentor_scope: user.mentor_scope || null,
    mentor_specialty: user.mentor_specialty || '',
    expired: false,
    lastUsedAt: Date.now(),
  });
  saveSavedAccounts(list.slice(0, 12));
}

function removeSavedAccount(idOrEmail) {
  const key = String(idOrEmail || '').trim().toLowerCase();
  if (!key) return;
  saveSavedAccounts(getSavedAccounts().filter((a) => a.email.toLowerCase() !== key && String(a.userId || '').toLowerCase() !== key));
}

function isSameAccount(a, b) {
  if (!a || !b) return false;
  const aid = a.userId || a.id;
  const bid = b.userId || b.id;
  if (aid && bid && aid === bid) return true;
  return Boolean(a.email && b.email && a.email.toLowerCase() === b.email.toLowerCase());
}

function roleShortBadge(acc) {
  if (!acc) return '';
  if (acc.role === 'admin' || acc.role === 'developer') return '<span class="tag badge-official acct-badge">Admin</span>';
  if (acc.role === 'officer') return '<span class="tag badge-official acct-badge">Officer</span>';
  if (acc.is_mentor || acc.role === 'mentor') return '<span class="tag badge-expert acct-badge">Mentor</span>';
  return '<span class="tag grey acct-badge">Member</span>';
}

async function refreshUser() {
  if (!state.token) { state.user = null; return; }
  try {
    state.user = await api('/auth/me');
    const store = localStorage.getItem('token') ? localStorage : sessionStorage;
    store.setItem('user', JSON.stringify(state.user));
    if (localStorage.getItem('token') === state.token) {
      upsertSavedAccount(state.user, state.token, localStorage.getItem('refreshToken') || '');
    }
    state.unread = ['user', 'farmer', 'mentor', 'vendor'].includes(state.user.role) ? (await api('/notices')).unread : 0;
    await refreshCommunity();
  } catch {
    try { state.user = state.token ? JSON.parse(localStorage.getItem('user')) : null; } catch { state.user = null; }
  }
}

async function refreshCommunity() {
  if (!['user', 'farmer', 'mentor', 'officer'].includes(state.user?.role)) { state.community = { unread: 0, pending: 0, attention: 0 }; return; }
  try { state.community = await api('/community/summary'); } catch { /* keep last */ }
}

async function logout(redirect = true, { forget = true, autoSwitch = false } = {}) {
  const cur = state.user;
  if (forget && cur) removeSavedAccount(cur.email || cur.id);
  const nextAcc = autoSwitch ? getSavedAccounts().find((a) => !a.expired) || getSavedAccounts()[0] : null;
  if (nextAcc) {
    const ok = await switchToSavedAccount(nextAcc, { silentOnFail: true });
    if (ok) return;
  }
  localStorage.removeItem('token');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');
  sessionStorage.removeItem('token');
  sessionStorage.removeItem('user');
  state.token = null; state.user = null; state.unread = 0;
  state.community = { unread: 0, pending: 0, attention: 0 };
  if (redirect) location.hash = '#/feeds';
  renderChrome();
  renderRightRail((location.hash.replace(/^#\/?/, '').split('/')[0] || 'feeds') === 'feeds');
}

// ---------------- chrome (sidebar on desktop + topbar & bottom tabs on mobile) ----------------
function mobileNavItems() {
  const u = state.user;
  const items = [
    ['feeds', 'feed', 'Home'],
    ['market', 'market', 'Market'],
    ['community', 'forum', 'Community', state.community.attention || 0],
  ];
  if (isAdminUser(u)) items.push(['admin', 'code', 'Admin']);
  else if (isOfficerUser(u)) items.push(['inbox', 'office', 'Portal']);
  else if (u) items.push(['hub', 'work', 'My Hub']);
  else items.push(['knowledge', 'knowledge', 'Learn']);
  items.push(u ? ['account', 'account', 'Profile'] : ['login', 'account', 'Sign in']);
  return items;
}

function desktopNavItems() {
  const u = state.user;
  const items = [
    ['feeds', 'feed', 'Home'],
    ['market', 'market', 'Marketplace'],
    ['community', 'forum', 'Community', state.community.attention || 0],
    ['knowledge', 'knowledge', 'Learn Hub'],
    ['__create', 'create', 'Create Post', 0, 'nav-create'],
  ];
  if (isOfficerUser(u)) items.push(['inbox', 'office', 'Krishi Bhavan Dashboard', state.unread]);
  else if (u) items.push(['inbox', 'bell', 'Notifications', state.unread]);
  if (u && !isAdminUser(u) && !isOfficerUser(u)) {
    items.push(['hub', 'work', 'Seller & Work Hub']);
    items.push(['orders', 'orders', 'My Orders']);
  }
  if (isAdminUser(u)) items.push(['admin', 'code', 'Admin Control Panel']);
  items.push([u ? 'account' : 'login', 'account', u ? 'Profile' : 'Sign in / Join']);
  return items;
}

const isAdminUser = (u = state.user) => Boolean(u && u.role === 'admin');
const isOfficerUser = (u = state.user) => Boolean(u && u.role === 'officer');

function savedAvatarHtml(acc) {
  if (acc.avatar && /^(\/|https?:\/\/)/i.test(acc.avatar)) {
    return `<span class="avatar acct-av"><img src="${esc(acc.avatar)}" alt="${esc(acc.name)}"></span>`;
  }
  return `<span class="avatar acct-av" aria-hidden="true"${ml(acc.name)}>${esc(initial(acc.name || acc.email))}</span>`;
}

async function switchToSavedAccount(acc, { setErr, setBusy, silentOnFail = false } = {}) {
  setBusy?.(true);
  setErr?.('');
  try {
    const res = await fetch('/api/auth/switch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        accessToken: acc.accessToken || acc.token,
        refreshToken: acc.refreshToken || '',
        email: acc.email,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      setBusy?.(false);
      // Only mark expired when the backend explicitly rejects both access and refresh tokens (401/403).
      if (res.status === 401 || res.status === 403) {
        saveSavedAccounts(getSavedAccounts().map((a) => (
          a.email.toLowerCase() === acc.email.toLowerCase() ? { ...a, expired: true } : a
        )));
        if (!silentOnFail) {
          // Keep the currently active account signed in; open Add account pre-filled with the failed account.
          openAuthModal({
            fromSwitcher: true,
            prefillEmail: acc.email,
            notice: res.status === 403
              ? (data.error || `Access suspended for ${acc.email}.`)
              : `Session expired for ${acc.email}. Please sign in again.`,
          });
        }
        return false;
      }
      setErr?.(data.error || 'Could not switch accounts right now. Your current account stays signed in.');
      return false;
    }
    const nextAccess = data.accessToken || data.token || acc.accessToken;
    const nextRefresh = data.refreshToken || acc.refreshToken || '';
    state.token = nextAccess;
    state.user = data.user;
    localStorage.setItem('token', nextAccess);
    if (nextRefresh) localStorage.setItem('refreshToken', nextRefresh);
    localStorage.setItem('user', JSON.stringify(data.user));
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    upsertSavedAccount(data.user, nextAccess, nextRefresh);
    await refreshUser();
    try { state.meta = await api('/meta'); } catch {}
    closeModal();
    renderChrome();
    route();
    toast(`Switched to ${data.user.name}`);
    return true;
  } catch {
    setBusy?.(false);
    setErr?.('Could not reach the server. Check your connection and try again.');
    return false;
  }
}

function renderSavedAccountsRows(list) {
  if (!list.length) {
    return '<div class="empty small" style="padding:1rem .5rem">No saved accounts yet on this device.</div>';
  }
  return list.map((acc) => {
    const active = isSameAccount(acc, state.user);
    const loc = [acc.panchayath, acc.district].filter(Boolean).join(', ');
    const sub = acc.expired
      ? 'Session expired — tap to sign in'
      : [acc.email, loc].filter(Boolean).join(' · ');
    return `<div class="acct-row ${active ? 'active' : ''} ${acc.expired ? 'expired' : ''}" role="listitem" data-sw-row="${esc(acc.email)}">
      <button type="button" class="acct-row-main" data-sw-pick="${esc(acc.email)}" ${active ? 'aria-current="true"' : ''}>
        ${savedAvatarHtml(acc)}
        <span class="acct-row-info">
          <span class="acct-row-title"><b${ml(acc.name)}>${esc(acc.name)}</b>${roleShortBadge(acc)}</span>
          <span class="acct-row-sub ${acc.expired ? 'acct-exp' : ''}">${esc(sub)}</span>
        </span>
        ${active ? `<span class="acct-check" aria-label="Active account">${icon('check')}</span>` : ''}
      </button>
      <button type="button" class="acct-remove" data-sw-del="${esc(acc.email)}" title="Remove ${esc(acc.email)} from this device" aria-label="Remove ${esc(acc.email)}">×</button>
    </div>`;
  }).join('');
}

function openSwitchAccountsModal() {
  if (state.user && state.token) {
    upsertSavedAccount(state.user, state.token, localStorage.getItem('refreshToken') || '');
  }
  const initialSaved = getSavedAccounts();

  openModal(`<div class="acct-modal-wrap" id="sw-wrap">
      <div class="acct-switch-head">
        <h2>Switch Accounts</h2>
        <button type="button" class="acct-close-x" id="sw-x" aria-label="Close">×</button>
      </div>
      <div id="sw-err" class="cm-err" role="alert" hidden></div>
      <div class="acct-switch-list" id="acct-switch-list" role="list">
        ${renderSavedAccountsRows(initialSaved)}
      </div>
      <button type="button" class="btn block acct-add-primary" id="sw-add-acct">
        ${icon('plus')}<span>Add account</span>
      </button>
      <div class="acct-switch-foot">
        ${state.user ? `<button type="button" class="acct-signout-link" id="sw-logout">Sign out of ${esc(state.user.email)}</button>` : ''}
      </div>
    </div>`, { close: false });

  const errEl = $('#sw-err');
  const listEl = $('#acct-switch-list');
  const setErr = (m) => { if (errEl) { errEl.textContent = m; errEl.hidden = !m; } };
  const setBusy = (on) => { listEl?.querySelectorAll('button').forEach((b) => { b.disabled = on; }); };

  // Sync live profiles, roles, badges & token validity from the database in the background.
  if (initialSaved.length) {
    fetch('/api/auth/sync-accounts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accounts: initialSaved }),
    }).then((r) => (r.ok ? r.json() : null)).then((data) => {
      if (!Array.isArray(data?.accounts)) return;
      const synced = data.accounts.map((a) => ({ ...a, lastUsedAt: Date.now() }));
      saveSavedAccounts(synced);
      const curSynced = synced.find((a) => isSameAccount(a, state.user));
      if (curSynced && !curSynced.expired) {
        if (curSynced.accessToken && curSynced.accessToken !== state.token) {
          state.token = curSynced.accessToken;
          localStorage.setItem('token', curSynced.accessToken);
        }
        if (curSynced.refreshToken) localStorage.setItem('refreshToken', curSynced.refreshToken);
      }
      if ($('#acct-switch-list')) $('#acct-switch-list').innerHTML = renderSavedAccountsRows(getSavedAccounts());
    }).catch(() => { /* keep local cached list */ });
  }

  $('#sw-x')?.addEventListener('click', closeModal);
  $('#sw-add-acct')?.addEventListener('click', () => openAuthModal({ fromSwitcher: true }));
  $('#sw-logout')?.addEventListener('click', async () => {
    closeModal();
    await logout(true, { forget: true, autoSwitch: true });
    if (!state.user) openAuthModal({ authTab: 'login' });
  });

  listEl?.addEventListener('click', async (e) => {
    const del = e.target.closest('[data-sw-del]');
    if (del) {
      e.stopPropagation();
      const email = del.dataset.swDel;
      const removingActive = state.user && state.user.email.toLowerCase() === email.toLowerCase();
      removeSavedAccount(email);
      toast(`Removed ${email} from this device`);
      if (removingActive) {
        closeModal();
        await logout(true, { forget: false, autoSwitch: true });
        if (!state.user) openAuthModal({ authTab: 'login' });
        return;
      }
      listEl.innerHTML = renderSavedAccountsRows(getSavedAccounts());
      return;
    }
    const pick = e.target.closest('[data-sw-pick]');
    if (!pick) return;
    const email = pick.dataset.swPick;
    const acc = getSavedAccounts().find((a) => a.email.toLowerCase() === email.toLowerCase());
    if (!acc) return;
    if (acc.expired) {
      openAuthModal({ fromSwitcher: true, prefillEmail: acc.email, notice: `Session expired for ${acc.email}. Please sign in again.` });
      return;
    }
    if (isSameAccount(acc, state.user)) { closeModal(); return; }
    switchToSavedAccount(acc, { setErr, setBusy });
  });
}

function openAuthModal({ fromSwitcher = false, prefillEmail = '', notice = '', authTab = 'login' } = {}) {
  const saved = getSavedAccounts();
  openModal(`<div id="am-wrap"><div class="acct-switch-head">
      ${fromSwitcher || saved.length ? `<button type="button" class="acct-back" id="am-back">← Switch Accounts</button>` : '<span></span>'}
      <h2>${saved.length ? 'Add account' : 'Sign in / Create Account'}</h2>
      <button type="button" class="acct-close-x" id="am-x" aria-label="Close">×</button>
    </div>
    <div class="seg compose-mode-tabs" id="am-tabs" role="tablist">
      <button type="button" data-am="login" class="${authTab === 'login' ? 'active' : ''}">Sign In</button>
      <button type="button" data-am="register" class="${authTab === 'register' ? 'active' : ''}">Create Account</button>
    </div>
    <div id="am-err" class="cm-err section" role="alert" ${notice ? '' : 'hidden'}>${esc(notice || '')}</div>

    <form class="form section" id="am-login" novalidate ${authTab === 'register' ? 'hidden' : ''}>
      <div><label for="am-email">Email</label><input id="am-email" name="email" type="email" required autocomplete="email" placeholder="you@example.com" value="${esc(prefillEmail)}"></div>
      <div><label for="am-pw">Password</label><input id="am-pw" name="password" type="password" required autocomplete="current-password" placeholder="Enter your password"></div>
      <button class="btn block" type="submit">Sign In</button>
      <details class="auth-demo">
        <summary>Demo Accounts (local testing)</summary>
        <div class="role-grid" style="margin-top:.5rem">
          <button type="button" class="role-opt" data-demo-email="farmer@demo.in"><span class="mi">${icon('account')}</span><span class="main"><b>Public User</b><span>Buy, sell, post &amp; chat in Community</span></span>${icon('chevron')}</button>
          <button type="button" class="role-opt" data-demo-email="officer@demo.in"><span class="mi">${icon('office')}</span><span class="main"><b>Krishi Bhavan Officer</b><span>Scoped Panchayath dashboard &amp; mentors</span></span>${icon('chevron')}</button>
          <button type="button" class="role-opt" data-demo-email="suryaputhran2006@gmail.com" data-demo-pw="test123"><span class="mi">${icon('code')}</span><span class="main"><b>Developer / Admin</b><span>suryaputhran2006@gmail.com · Full control</span></span>${icon('chevron')}</button>
        </div>
      </details>
    </form>

    <form class="form section" id="am-register" novalidate ${authTab === 'register' ? '' : 'hidden'}>
      <div><label for="am-rname">Full Name</label><input id="am-rname" name="name" required maxlength="80" placeholder="e.g. Ravi Menon"></div>
      <div><label for="am-remail">Email</label><input id="am-remail" name="email" type="email" required placeholder="you@example.com"></div>
      <div><label for="am-rpw">Password</label><input id="am-rpw" name="password" type="password" minlength="6" required placeholder="Min. 6 characters"></div>
      <div class="two">
        <div><label for="am-dist">District</label><select id="am-dist" name="district" required></select></div>
        <div><label for="am-panch">Sub-District / Panchayath</label><select id="am-panch" name="panchayath" disabled><option value="">Select district first</option></select></div>
      </div>
      <button class="btn block" type="submit">Create Account</button>
    </form>
  </div>`, { close: false });

  const errEl = $('#am-err');
  const setErr = (m) => { errEl.textContent = m; errEl.hidden = !m; };
  window.bindDistrictPair?.($('#am-dist'), $('#am-panch'), { extraDistricts: state.meta.districts || [] });
  $('#am-x')?.addEventListener('click', closeModal);
  $('#am-back')?.addEventListener('click', () => openSwitchAccountsModal());
  if (prefillEmail) setTimeout(() => $('#am-pw')?.focus(), 40);

  $('#am-tabs')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-am]'); if (!b) return;
    const isReg = b.dataset.am === 'register';
    [...$('#am-tabs').children].forEach((x) => x.classList.toggle('active', x === b));
    $('#am-login').hidden = isReg;
    $('#am-register').hidden = !isReg;
    setErr('');
  });

  $('#am-login')?.addEventListener('submit', async (e) => {
    e.preventDefault(); setErr('');
    const f = e.target;
    try {
      const res = await api('/login', { method: 'POST', body: { email: f.email.value.trim(), password: f.password.value } });
      closeModal(); await authDone(res);
    } catch (err) { setErr(err.message); }
  });

  $('#am-register')?.addEventListener('submit', async (e) => {
    e.preventDefault(); setErr('');
    const f = e.target;
    if (!f.name.value.trim() || !f.email.value.trim() || f.password.value.length < 6 || !f.district.value) {
      return setErr('Fill in your name, email, password (6+ chars), and District.');
    }
    try {
      const res = await api('/register', {
        method: 'POST',
        body: { role: 'user', name: f.name.value.trim(), email: f.email.value.trim(), password: f.password.value, district: f.district.value, panchayath: f.panchayath.value },
      });
      closeModal(); await authDone(res);
    } catch (err) { setErr(err.message); }
  });

  $('#am-wrap')?.addEventListener('click', async (e) => {
    const opt = e.target.closest('[data-demo-email]');
    if (opt) {
      opt.disabled = true; setErr('');
      try {
        const res = await api('/login', { method: 'POST', body: { email: opt.dataset.demoEmail, password: opt.dataset.demoPw || 'demo1234' } });
        closeModal(); await authDone(res);
      } catch (err) { opt.disabled = false; setErr(err.message); }
    }
  });
}

// Compatibility alias for any older caller (e.g. community.js).
const openSwitchRoleModal = () => (state.user || getSavedAccounts().length ? openSwitchAccountsModal() : openAuthModal());

async function renderRightRail(isFeed) {
  const rail = $('#right-rail');
  const ws = $('#workspace');
  if (!rail || !ws) return;
  ws.classList.toggle('feed-mode', isFeed);
  document.body.classList.toggle('has-right-rail', isFeed);
  if (!isFeed) { rail.hidden = true; rail.innerHTML = ''; return; }
  rail.hidden = false;
  const u = state.user;
  const userCard = u
    ? `<div class="rail-card">
        <div class="rail-user">
          ${avatar(u)}
          <div class="rail-user-main">
            <b${ml(u.name)}>${esc(u.name)}</b>
            <span>${esc(ROLE_LABEL[u.role] || u.role)} · ${esc([u.subDistrict, u.district].filter(Boolean).join(', '))}</span>
          </div>
          <button type="button" class="rail-switch" id="rail-switch">Switch</button>
        </div>
      </div>`
    : `<div class="rail-card">
        <div class="rail-user">
          <span class="mi">${icon('leaf')}</span>
          <div class="rail-user-main"><b>Join root</b><span>Kerala Farmer &amp; Krishi Bhavan Network</span></div>
        </div>
        <div class="row" style="margin-top:.75rem;gap:.5rem">
          <a class="btn small" style="flex:1" href="#/login">Sign in</a>
          <button type="button" class="btn secondary small" id="rail-switch">Create account</button>
        </div>
      </div>`;
  rail.innerHTML = `${userCard}
    <div class="rail-card"><div class="rail-head"><span>Nearby Farmers &amp; Mentors</span><a href="#/community/directory">See all</a></div><div id="rail-people" class="rail-list"><span class="muted small">Loading…</span></div></div>
    <div class="rail-foot">
      <a href="#/ledger">Blockchain Ledger</a> · <a href="#/knowledge">Learn Hub</a> · <a href="#/hub/work">Work &amp; Labor</a><br>
      © 2026 root · ${esc(state.settings.tagline || 'Farmer & Krishi Bhavan Network')}
    </div>`;
  $('#rail-switch')?.addEventListener('click', () => (u ? openSwitchAccountsModal() : openAuthModal({ authTab: 'register' })));
  try {
    const [mentors, dir] = await Promise.all([api('/mentors'), api('/directory' + (u?.district ? `?district=${encodeURIComponent(u.district)}` : ''))]);
    const list = [];
    const seen = new Set(u ? [u.id] : []);
    for (const p of [...mentors, ...dir]) {
      if (!p?.id || seen.has(p.id) || ['consumer', 'developer', 'admin'].includes(p.role)) continue;
      seen.add(p.id);
      list.push(p);
      if (list.length >= 5) break;
    }
    const host = $('#rail-people');
    if (!host) return;
    host.innerHTML = list.length ? list.map((p) => `
      <a class="rail-person" href="${['user', 'farmer', 'mentor', 'vendor'].includes(p.role) ? `#/farmer/${esc(p.id)}` : '#/community/directory'}">
        ${avatar(p, 'sm')}
        <span class="main"><b${ml(p.name)}>${esc(p.name)}</b><span>${esc(ROLE_LABEL[p.role] || p.role)} · ${esc(p.panchayath || p.subDistrict || p.district)}</span></span>
        ${p.is_mentor || p.isMentor || p.open ? '<span class="tag badge-expert">Mentor</span>' : ''}
      </a>`).join('') : '<span class="muted small">No suggestions yet.</span>';
  } catch {
    const host = $('#rail-people');
    if (host) host.innerHTML = '<span class="muted small">Connect to see nearby farmers.</span>';
  }
}

function renderChrome() {
  const seg = location.hash.replace(/^#\/?/, '').split(/[/?]/)[0] || 'feeds';
  const cur = { messages: 'community', farmer: 'community', farm: 'hub', work: 'hub', officer: 'inbox', register: 'login', learn: 'knowledge' }[seg] || seg;
  applySettings();

  $('#tabbar').innerHTML = mobileNavItems().map(([k, ico, label, badge]) => {
    const on = cur === k;
    return `<a href="#/${k}" class="${on ? 'active' : ''}" ${on ? 'aria-current="page"' : ''}>
      <span class="ico">${icon(ico)}</span><span class="label">${label}</span>
      ${badge ? `<span class="dot" aria-label="${badge} unread">${badge}</span>` : ''}</a>`;
  }).join('');

  const u = state.user;
  const nb = $('#notif-btn'), nd = $('#notif-dot');
  if (nb && nd) {
    nb.href = ['user', 'farmer', 'mentor', 'vendor', 'officer'].includes(u?.role) ? '#/inbox' : '#/feeds';
    const count = (state.unread || 0) + (state.community.attention || 0);
    nd.hidden = !count;
    if (count) nd.textContent = count > 9 ? '9+' : String(count);
  }

  $('#sidebar-nav').innerHTML = desktopNavItems().map(([k, ico, label, badge, cls]) => {
    if (k === '__create') {
      return `<button type="button" class="${cls || ''}" id="side-create" title="${label}">${icon(ico)}<span>${label}</span></button>`;
    }
    const on = cur === k;
    return `<a href="#/${k}" class="${on ? 'active' : ''}" ${on ? 'aria-current="page"' : ''} title="${label}">
      ${icon(ico)}<span>${label}</span>${badge ? `<span class="count">${badge}</span>` : ''}</a>`;
  }).join('');
  $('#side-create')?.addEventListener('click', () => composeSheet(() => {
    if (['feeds', 'account', 'farmer'].includes(cur)) route();
  }));

  const sf = $('#sidebar-footer');
  if (u) {
    const roleName = ROLE_LABEL[u.role] || u.role;
    sf.innerHTML = `<a class="user-pill" href="#/account" title="${esc(u.name)}">${avatar(u, 'sm')}
      <span class="user-pill-info"><span class="user-pill-name"${ml(u.name)}>${esc(u.name)}</span>
        <span class="user-pill-meta">${esc(roleName)} · ${esc(u.district)}</span></span>${icon('chevron')}</a>
      <button type="button" class="btn secondary small block" id="side-switch">${icon('account')}<span>Account / Sign In</span></button>
      ${state.installEvent ? `<button class="btn secondary small block" id="side-install">${icon('install')}Install App</button>` : ''}`;
    $('#side-switch')?.addEventListener('click', () => openSwitchAccountsModal());
    $('#side-install')?.addEventListener('click', promptInstall);
  } else {
    sf.innerHTML = `<a class="btn small block" href="#/login">Sign in / Join root</a>
      <button type="button" class="btn secondary small block" id="side-switch">${icon('account')}<span>Account / Sign In</span></button>
      ${state.installEvent ? `<button class="btn secondary small block" id="side-install">${icon('install')}Install App</button>` : ''}`;
    $('#side-switch')?.addEventListener('click', () => openAuthModal());
    $('#side-install')?.addEventListener('click', promptInstall);
  }

  const pill = $('#msg-pill');
  if (pill) {
    const showPill = u && ['user', 'farmer', 'mentor', 'officer'].includes(u.role) && seg !== 'messages';
    pill.hidden = !showPill;
    if (showPill) {
      const cnt = state.community.attention || 0;
      pill.innerHTML = `${icon('message')}<span>Messages</span>${cnt ? `<span class="count">${cnt}</span>` : ''}`;
    }
  }
}

// ---------------- views ----------------
let view = $('#view');

const views = {
  ...communityViews,

  async market() {
    const cats = ['Fruits', 'Vegetables', 'Grains', 'Seeds', 'Agri-Rentals'];
    let cat = '', seedsCorner = false, district = '', subDistrict = '', sort = 'newest';
    const isSeller = Boolean(state.user);
    const loadedMap = new Map();
    view.innerHTML = `
      <section class="hero market-hero">
        <div class="row spread" style="align-items:flex-start;gap:.75rem;flex-wrap:wrap">
          <div>
            <h1 class="mkt-hero-title">${icon('market')}<span>Direct-to-Farmer Marketplace</span></h1>
            <p>Fresh produce, native seeds, and agri-rentals with transparent escrow &amp; COD.</p>
          </div>
          <div class="row" style="gap:.45rem;flex-wrap:wrap">
            <button type="button" class="btn secondary small mkt-sell-btn" id="mkt-add-prod">${icon('plus')}Sell Product</button>
            <button type="button" class="btn small cart-pill-btn" id="cart-btn" aria-label="Open shopping cart">
              ${icon('cart')}<span>Cart</span><span class="cart-badge" id="cart-badge" hidden>0</span>
            </button>
          </div>
        </div>
        <div class="trust"><span>${icon('shield')}${online() ? 'Razorpay test-mode escrow' : 'Escrow &amp; COD'}</span><a href="#/ledger">${icon('ledger')}Blockchain-verified</a><a href="#/orders">${icon('orders')}My Orders</a></div>
      </section>
      <div class="section search">${icon('search')}<input id="q" type="search" placeholder="Search fruits, vegetables, seeds, tractors, or farmer…" aria-label="Search marketplace"></div>
      <div class="filter-bar market-filters">
        <select id="mdist" aria-label="Filter by district"></select>
        <select id="msdist" aria-label="Filter by sub-district"></select>
        <select id="msort" aria-label="Sort listings">
          <option value="newest">Sort: Newest</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
      </div>
      <div class="chips" id="cats" role="tablist">
        <button data-cat="" class="active">All</button>
        ${cats.map((c) => `<button data-cat="${esc(c)}">${c === 'Seeds' ? icon('seed') : c === 'Agri-Rentals' ? icon('work') : ''}${c}</button>`).join('')}
        <button data-seeds="1">${icon('award')}Seed Sellers Corner</button>
      </div>
      <div id="mkt-region-note" class="card region-note section" hidden></div>
      <div id="products" class="grid mkt-grid section"></div>
      <div id="mkt-fallback-wrap" class="section" hidden>
        <div class="kerala-divider"><span>Available Across Kerala</span></div>
        <div id="products-fallback" class="grid mkt-grid"></div>
      </div>`;
    syncCartBadge();
    $('#cart-btn')?.addEventListener('click', openCartDrawer);
    $('#mkt-add-prod')?.addEventListener('click', () => {
      if (!state.user) return openAuthModal({ authTab: 'login', notice: 'Sign in to list a product on the Marketplace.' });
      addProductModal(() => load());
    });

    const load = async () => {
      const noteEl = $('#mkt-region-note');
      const fbWrap = $('#mkt-fallback-wrap');
      const fbGrid = $('#products-fallback');
      const qs = new URLSearchParams({
        q: $('#q').value, sort,
        ...(cat && { category: cat }), ...(seedsCorner && { seedsCorner: '1' }),
        ...(district && { district }), ...(subDistrict && { subDistrict }),
      });
      const list = await api('/listings?' + qs);
      loadedMap.clear();
      list.forEach((p) => loadedMap.set(p.id, p));
      noteEl.hidden = true;
      fbWrap.hidden = true;
      fbGrid.innerHTML = '';

      if (list.length) {
        $('#products').innerHTML = list.map(productCard).join('');
      } else if (district || subDistrict) {
        const locLabel = [subDistrict, district].filter(Boolean).join(', ');
        $('#products').innerHTML = '';
        noteEl.hidden = false;
        noteEl.innerHTML = `<span>No listings in <b>${esc(locLabel)}</b> yet — showing products available across Kerala below.</span>`;
        const allList = await api('/listings?' + new URLSearchParams({ sort, ...(cat && { category: cat }), ...(seedsCorner && { seedsCorner: '1' }) }));
        allList.forEach((p) => loadedMap.set(p.id, p));
        if (allList.length) {
          fbWrap.hidden = false;
          fbGrid.innerHTML = allList.map(productCard).join('');
        }
      } else {
        $('#products').innerHTML = `<div class="empty card" style="grid-column:1/-1"><span class="big">${icon('market')}</span>No listings match yet.</div>`;
      }
    };

    if (window.bindDistrictPair) {
      window.bindDistrictPair($('#mdist'), $('#msdist'), {
        initialDistrict: '',
        initialSubDistrict: '',
        extraDistricts: state.meta.districts || [],
        allOption: true,
        onChange: (dVal, sVal) => { district = dVal; subDistrict = sVal; load(); },
      });
    }
    let t;
    $('#q').addEventListener('input', () => { clearTimeout(t); t = setTimeout(load, 220); });
    $('#msort').addEventListener('change', (e) => { sort = e.target.value; load(); });
    $('#cats').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.seeds) { seedsCorner = true; cat = ''; } else { seedsCorner = false; cat = b.dataset.cat || ''; }
      [...$('#cats').children].forEach((x) => x.classList.toggle('active', x === b));
      load();
    });
    const onCardClick = (e) => {
      const addBtn = e.target.closest('[data-quick-add]');
      if (addBtn) {
        e.stopPropagation();
        const p = loadedMap.get(addBtn.dataset.quickAdd);
        if (!p || p.stock <= 0) return toast('Currently out of stock', true);
        if (state.user && state.user.id === p.farmerId) return toast('This is your own listing');
        cartStore.add(p, 1);
        toast(`Added ${p.name} to cart`);
        return;
      }
      const buyBtn = e.target.closest('[data-quick-buy]');
      if (buyBtn) {
        e.stopPropagation();
        const p = loadedMap.get(buyBtn.dataset.quickBuy);
        if (!p || p.stock <= 0) return toast('Currently out of stock', true);
        if (state.user && state.user.id === p.farmerId) return toast('You cannot buy your own listing', true);
        openCheckoutModal([{
          productId: p.id, name: p.name, unit: p.unit, price: p.price, stock: p.stock,
          quantity: 1, photo: p.photos?.[0] || '', farmerId: p.farmerId, farmerName: p.farmName || p.farmerName,
        }], { fromCart: false });
        return;
      }
      const c = e.target.closest('[data-product]');
      if (c) showProduct(c.dataset.product).catch((err) => toast(err.message, true));
    };
    $('#products').addEventListener('click', onCardClick);
    $('#products-fallback').addEventListener('click', onCardClick);
    await load();
  },

  async login() {
    if (state.user) return (location.hash = '#/account');
    const savedEmail = localStorage.getItem('rememberEmail') || '';
    view.innerHTML = authShellHtml('login', `
      <div class="auth-head">
        <h1>Welcome back</h1>
        <p>Sign in to access local Krishi Bhavan stories, nearby farmers, and the marketplace.</p>
      </div>
      <div id="auth-alert" class="auth-alert" role="alert" hidden></div>
      <form class="form" id="f" novalidate>
        <div class="field" data-field="email">
          <label for="email">Email address</label>
          <div class="field-wrap">
            <span class="fi">${icon('mail')}</span>
            <input id="email" name="email" type="email" value="${esc(savedEmail)}" required autocomplete="email" inputmode="email" placeholder="you@example.com">
          </div>
          <span class="field-err" data-err="email"></span>
        </div>
        <div class="field" data-field="password">
          <label for="pw">Password</label>
          <div class="field-wrap">
            <span class="fi">${icon('lock')}</span>
            <input id="pw" name="password" class="has-toggle" type="password" required autocomplete="current-password" placeholder="Enter your password">
            <button type="button" class="pw-toggle" data-pw-toggle="pw" aria-label="Show password">${icon('show')}</button>
          </div>
          <span class="field-err" data-err="password"></span>
        </div>
        <details class="auth-loc-details" id="login-loc">
          <summary>${icon('pin')}Set or update your District &amp; Sub-District <span class="muted small">(optional)</span></summary>
          <div class="form" style="gap:.65rem">
            <div class="loc-bar">
              <span class="muted small">Used only if your profile has no saved location.</span>
              <button type="button" class="loc-btn" id="login-use-loc">${icon('crosshair')}Use My Location</button>
            </div>
            <div class="two">
              <div class="field"><label for="login-district">District</label><div class="field-wrap"><span class="fi">${icon('pin')}</span><select id="login-district" name="district"></select></div></div>
              <div class="field"><label for="login-sub">Sub-District / Block</label><div class="field-wrap"><span class="fi">${icon('office')}</span><select id="login-sub" name="subDistrict" disabled><option value="">Select district first</option></select></div></div>
            </div>
          </div>
        </details>
        <div class="auth-row">
          <label class="check"><input type="checkbox" name="remember" checked> Remember me</label>
          <button type="button" class="auth-forgot" id="forgot-btn">Forgot password?</button>
        </div>
        <button class="btn block" type="submit" id="auth-submit"><span class="btn-lbl">Sign in</span></button>
      </form>
      ${demoAccountsCardHtml()}
    `);
    bindPasswordToggles(view);
    const dSel = $('#login-district'), sSel = $('#login-sub');
    window.bindDistrictPair(dSel, sSel, { extraDistricts: state.meta.districts || [] });
    bindGeoButton($('#login-use-loc'), dSel, sSel, (msg, kind) => showAuthAlert(msg, kind));
    $('#forgot-btn').addEventListener('click', () => openForgotPasswordModal($('#email').value.trim()));
    bindDemoQuickButtons(view, (msg, kind) => showAuthAlert(msg, kind));

    const form = $('#f');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearAuthErrors(form);
      const d = formData(form);
      let ok = true;
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test((d.email || '').trim())) {
        setFieldError('email', 'Enter a valid email address');
        ok = false;
      }
      if (!d.password) {
        setFieldError('password', 'Enter your password');
        ok = false;
      }
      if (!ok) return;
      setAuthBusy(true, 'Signing in…');
      try {
        const res = await api('/login', {
          method: 'POST',
          body: {
            email: d.email.trim(),
            password: d.password,
            ...(d.district && { district: d.district }),
            ...(d.subDistrict && { subDistrict: d.subDistrict }),
          },
        });
        if (d.remember) localStorage.setItem('rememberEmail', d.email.trim());
        else localStorage.removeItem('rememberEmail');
        showAuthAlert(`Welcome back, ${res.user.name}! Redirecting…`, 'success');
        await authDone(res, { remember: Boolean(d.remember) });
      } catch (err) {
        showAuthAlert(err.message, 'error');
        setAuthBusy(false, 'Sign in');
      }
    });
  },

  async register() {
    if (state.user) return (location.hash = '#/account');
    view.innerHTML = authShellHtml('register', `
      <div class="auth-head">
        <h1>Create your root account</h1>
        <p>One unified account to buy, sell, share updates, and chat in Kerala’s farming community.</p>
      </div>
      <div id="auth-alert" class="auth-alert" role="alert" hidden></div>
      <form class="form" id="f" novalidate>
        <input type="hidden" name="role" value="user">
        <div class="field" data-field="name">
          <label for="name">Full Name</label>
          <div class="field-wrap">
            <span class="fi">${icon('account')}</span>
            <input id="name" name="name" required maxlength="80" autocomplete="name" placeholder="e.g. Ravi Menon">
          </div>
          <span class="field-err" data-err="name"></span>
        </div>
        <div class="loc-bar">
          <span class="muted small" style="font-weight:700">Your Location (Kerala)</span>
          <button type="button" class="loc-btn" id="reg-use-loc">${icon('crosshair')}Use My Location</button>
        </div>
        <div class="two">
          <div class="field" data-field="district">
            <label for="district">District <span aria-hidden="true">*</span></label>
            <div class="field-wrap">
              <span class="fi">${icon('pin')}</span>
              <select id="district" name="district" required></select>
            </div>
            <span class="field-err" data-err="district"></span>
          </div>
          <div class="field" data-field="subDistrict">
            <label for="subDistrict">Sub-District / Panchayath <span aria-hidden="true">*</span></label>
            <div class="field-wrap">
              <span class="fi">${icon('office')}</span>
              <select id="subDistrict" name="panchayath" disabled><option value="">Select district first</option></select>
            </div>
            <span class="field-err" data-err="subDistrict"></span>
          </div>
        </div>
        <div class="field" data-field="email">
          <label for="email">Email address</label>
          <div class="field-wrap">
            <span class="fi">${icon('mail')}</span>
            <input id="email" name="email" type="email" required autocomplete="email" inputmode="email" placeholder="you@example.com">
          </div>
          <span class="field-err" data-err="email"></span>
        </div>
        <div class="field" data-field="password">
          <label for="pw">Password <span class="muted">(min. 6 characters)</span></label>
          <div class="field-wrap">
            <span class="fi">${icon('lock')}</span>
            <input id="pw" name="password" class="has-toggle" type="password" minlength="6" required autocomplete="new-password" placeholder="Create a strong password">
            <button type="button" class="pw-toggle" data-pw-toggle="pw" aria-label="Show password">${icon('show')}</button>
          </div>
          <span class="field-err" data-err="password"></span>
        </div>
        <button class="btn block" type="submit" id="auth-submit"><span class="btn-lbl">Create account</span></button>
      </form>
      <details class="auth-demo section">
        <summary>Demo Accounts (local testing)</summary>
        <div class="role-grid" style="margin-top:.5rem">
          <button type="button" class="role-opt" data-demo-email="farmer@demo.in"><span class="mi">${icon('account')}</span><span class="main"><b>Public User</b><span>Ravi Menon · Thrissur / Chalakudy</span></span>${icon('chevron')}</button>
          <button type="button" class="role-opt" data-demo-email="officer@demo.in"><span class="mi">${icon('office')}</span><span class="main"><b>Krishi Bhavan Officer</b><span>Sreeja K · Panchayath Dashboard</span></span>${icon('chevron')}</button>
          <button type="button" class="role-opt" data-demo-email="dev@demo.in"><span class="mi">${icon('code')}</span><span class="main"><b>Developer / Admin</b><span>Control Panel</span></span>${icon('chevron')}</button>
        </div>
      </details>
    `);
    bindPasswordToggles(view);
    const dSel = $('#district'), sSel = $('#subDistrict');
    window.bindDistrictPair(dSel, sSel, { extraDistricts: state.meta.districts || [] });
    bindGeoButton($('#reg-use-loc'), dSel, sSel, (msg, kind) => showAuthAlert(msg, kind));
    bindDemoQuickButtons(view, (msg, kind) => showAuthAlert(msg, kind));

    const form = $('#f');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearAuthErrors(form);
      const d = formData(form);
      const panch = d.panchayath || d.subDistrict || '';
      let ok = true;
      if (!d.name || d.name.trim().length < 2) { setFieldError('name', 'Enter your full name'); ok = false; }
      if (!d.district) { setFieldError('district', 'Select your district'); ok = false; }
      if (!panch) { setFieldError('subDistrict', 'Select your sub-district / Panchayath'); ok = false; }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test((d.email || '').trim())) { setFieldError('email', 'Enter a valid email address'); ok = false; }
      if (!d.password || d.password.length < 6) { setFieldError('password', 'Password must be at least 6 characters'); ok = false; }
      if (!ok) { showAuthAlert('Please check the highlighted fields.', 'error'); return; }
      setAuthBusy(true, 'Creating account…');
      try {
        const res = await api('/register', {
          method: 'POST',
          body: { role: 'user', name: d.name.trim(), email: d.email.trim(), password: d.password, district: d.district, panchayath: panch },
        });
        localStorage.setItem('rememberEmail', d.email.trim());
        showAuthAlert(`Account created! Welcome to root, ${res.user.name}.`, 'success');
        await authDone(res, { remember: true });
      } catch (err) {
        showAuthAlert(err.message, 'error');
        setAuthBusy(false, 'Create account');
      }
    });
  },

  async account() {
    const u = state.user;
    if (!u) return (location.hash = '#/login');
    const roleLabel = ROLE_LABEL[u.role] || u.role;
    const showBal = ['user', 'farmer', 'vendor'].includes(u.role) || (u.role === 'consumer' && !online());
    view.innerHTML = `
      <div class="card profile"><div class="avatar" aria-hidden="true"${ml(u.name)}>${esc(initial(u.name))}</div>
        <div style="flex:1;min-width:0"><h2 style="margin:0"${ml(u.name)}>${esc(u.name)}${roleBadge(u) ? ` ${roleBadge(u)}` : ''}${u.veteran ? ` ${veteranBadge(u)}` : ''}</h2>
          <div class="muted small">${esc(roleLabel)} · ${esc([u.place, u.panchayath || u.subDistrict, u.district].filter(Boolean).join(', '))}</div>
          <div class="muted small">${esc(u.email)}</div>
          ${u.is_mentor && u.mentor_specialty ? `<div class="small ok">${esc(u.mentor_scope === 'district' ? 'District Mentor' : 'Panchayath Mentor')} · ${esc(u.mentor_specialty)}</div>` : ''}
          ${u.crops?.length ? `<div class="row tags">${cropChips(u.crops)}</div>` : ''}</div>
        <div class="row" style="gap:.4rem">
          <button type="button" class="btn small" id="acct-new-vid">${icon('plus')}New Video / Post</button>
          <button type="button" class="btn secondary small" id="switch-btn">${icon('switch')}Switch</button>
        </div></div>
      <div class="card section" id="acct-media-card">
        <nav class="ig-tabs" id="acct-ig-tabs" aria-label="Your content">
          <button type="button" data-gt="posts" class="active">${icon('feed')}Posts</button>
          <button type="button" data-gt="saved">${icon('bookmark')}Saved</button>
        </nav>
        <div id="acct-ig-grid" class="ig-grid-host"></div>
      </div>
      <div class="card section" id="interests-card">
        <div class="row spread" style="margin-bottom:.45rem">
          <div><h3 style="margin:0">Interested Fields</h3><p class="muted small" style="margin:.1rem 0 0">Personalizes your <b>For You</b> video &amp; feed recommendations.</p></div>
          <span class="tag">${(u.interests || []).length} selected</span>
        </div>
        <div class="chips interest-chips" id="interest-chips" style="margin:0;padding:0;flex-wrap:wrap">
          ${(state.meta.interestFields?.length ? state.meta.interestFields : INTEREST_FIELDS).map((f) => {
            const on = (u.interests || []).some((x) => x.toLowerCase() === f.toLowerCase());
            return `<button type="button" data-int="${esc(f)}" class="${on ? 'active' : ''}">${esc(f)}</button>`;
          }).join('')}
        </div>
      </div>
      ${showBal ? `<div class="card section balance"><div class="mi">${icon('wallet')}</div><div><div class="muted small">${u.role === 'consumer' ? 'Demo wallet balance' : 'Wallet &amp; escrow earnings'}</div>
        <div class="price" style="font-size:1.6rem">${money(u.balance)}</div></div></div>` : ''}
      <div class="card flush section menu">
        ${isOfficerUser(u) ? `<a href="#/inbox" style="background:var(--green-soft);font-weight:700"><span class="mi">${icon('office')}</span><span>Open Krishi Bhavan Dashboard</span>${icon('chevron', 'chev')}</a>` : ''}
        ${isAdminUser(u) ? `<a href="#/admin" style="background:var(--green-soft);font-weight:700"><span class="mi">${icon('code')}</span><span>Admin Control Panel</span>${icon('chevron', 'chev')}</a>` : ''}
        <a href="#/farmer/${u.id}"><span class="mi">${icon('account')}</span><span>Public profile &amp; saved posts</span>${icon('chevron', 'chev')}</a>
        <a href="#/community"><span class="mi">${icon('message')}</span><span>Community Chats &amp; Groups</span>${state.community.attention ? `<span class="count">${state.community.attention}</span>` : ''}${icon('chevron', 'chev')}</a>
        <a href="#/orders"><span class="mi">${icon('orders')}</span><span>My Orders</span>${icon('chevron', 'chev')}</a>
        <a href="#/hub"><span class="mi">${icon('work')}</span><span>Seller &amp; Work Hub</span>${icon('chevron', 'chev')}</a>
        <button id="profile-btn"><span class="mi">${icon('edit')}</span><span>Edit profile &amp; location</span>${icon('chevron', 'chev')}</button>
        <button id="wallet-btn"><span class="mi">${icon('key')}</span><span>Blockchain wallet</span>${icon('chevron', 'chev')}</button>
        <a href="#/ledger"><span class="mi">${icon('ledger')}</span><span>Ledger explorer</span>${icon('chevron', 'chev')}</a>
        <a href="#/knowledge"><span class="mi">${icon('knowledge')}</span><span>Learn Hub</span>${icon('chevron', 'chev')}</a>
        ${state.installEvent ? `<button id="install-btn"><span class="mi">${icon('install')}</span><span>Install app</span>${icon('chevron', 'chev')}</button>` : ''}
        <button id="logout-btn" class="danger"><span class="mi">${icon('logout')}</span><span>Sign out</span>${icon('chevron', 'chev')}</button>
      </div>`;
    $('#logout-btn').addEventListener('click', () => logout());
    $('#switch-btn').addEventListener('click', () => openSwitchAccountsModal());
    let acctTab = 'posts';
    const renderAcctGrid = async () => {
      const host = $('#acct-ig-grid');
      if (host) await renderProfileMediaGrid(host, { userId: u.id, tab: acctTab, isOwn: true });
    };
    $('#acct-ig-tabs')?.addEventListener('click', (e) => {
      const b = e.target.closest('[data-gt]'); if (!b) return;
      acctTab = b.dataset.gt;
      [...b.parentElement.children].forEach((x) => x.classList.toggle('active', x === b));
      renderAcctGrid().catch((err) => toast(err.message, true));
    });
    $('#acct-new-vid')?.addEventListener('click', () => composeSheet(() => {
      renderAcctGrid().catch(() => {});
    }, { defaultMode: canPostFeed() ? 'post' : 'youtube' }));
    renderAcctGrid().catch(() => {});
    $('#interest-chips')?.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-int]'); if (!btn) return;
      const topic = btn.dataset.int;
      const cur = new Set(u.interests || []);
      if (cur.has(topic)) cur.delete(topic); else cur.add(topic);
      const next = [...cur];
      btn.classList.toggle('active', cur.has(topic));
      prefsStore.setInterests(next);
      try {
        const res = await api('/me/interests', { method: 'PUT', body: { interests: next } });
        u.interests = res.interests;
        state.user.interests = res.interests;
        $('#interests-card .tag').textContent = `${res.interests.length} selected`;
        toast('Interests saved for your feed');
      } catch (err) { toast(err.message, true); }
    });
    $('#profile-btn').addEventListener('click', () => editProfileSheet(() => route()));
    $('#install-btn')?.addEventListener('click', promptInstall);
    $('#wallet-btn').addEventListener('click', () => openModal(`
      <h2>Your blockchain wallet</h2>
      <p class="muted small">Your listings, orders and confirmations are signed with this wallet’s key and recorded on the ledger.</p>
      <label>Address</label><div class="mono">${esc(u.address)}</div>`));
  },

  async hub(tab = '') {
    const isSeller = ['user', 'farmer', 'vendor', 'mentor'].includes(state.user?.role);
    const defaultTab = isSeller ? 'store' : 'work';
    const curTab = ['store', 'orders', 'work'].includes(tab) ? tab : defaultTab;
    if (['store', 'orders'].includes(curTab) && !isSeller) return (location.hash = '#/hub/work');

    const tabs = isSeller
      ? [['store', 'Store & Listings', 'farm'], ['orders', 'Orders', 'orders'], ['work', 'Work & Labor', 'work']]
      : [['work', 'Work & Labor Supply', 'work']];

    view.innerHTML = `
      <div class="page-head">
        <div><h1>${isSeller ? 'Seller &amp; Work Hub' : 'Agricultural Work &amp; Labor Supply'}</h1>
          <p class="muted small">${isSeller ? `${esc(state.user.farmName || state.user.name)} · ${esc([state.user.subDistrict, state.user.district].filter(Boolean).join(', '))}` : 'Find skilled farm crews, harvesters, and drone/spraying teams near you.'}</p></div>
        ${curTab === 'store' && isSeller ? `<button class="btn fab" id="add-prod">${icon('plus')}New listing</button>` : ''}
        ${curTab === 'work' && ['user', 'farmer', 'vendor', 'mentor', 'officer'].includes(state.user?.role) ? `<button class="btn fab" id="add-work">${icon('plus')}Post work service</button>` : ''}
      </div>
      ${tabs.length > 1 ? `<nav class="segmented" aria-label="Hub sections">${tabs.map(([k, l, ico]) => `<a href="#/hub/${k}" class="${k === curTab ? 'active' : ''}" ${k === curTab ? 'aria-current="page"' : ''}>${icon(ico)}${l}</a>`).join('')}</nav>` : ''}
      <div id="hub-body" class="section"></div>`;

    const body = $('#hub-body');
    if (curTab === 'store') {
      const [products, sellerData] = await Promise.all([api(`/products?farmer=${state.user.id}`), api('/orders/seller')]);
      const sum = sellerData.summary || { totalSales: 0, activeListings: 0, pendingOrders: 0, completedOrders: 0 };
      body.innerHTML = `
        <div class="stats">
          <div class="card stat"><div class="k">Total Sales</div><div class="v">${money(sum.totalSales)}</div></div>
          <div class="card stat"><div class="k">Active Listings</div><div class="v">${sum.activeListings}</div></div>
          <div class="card stat"><div class="k">Pending Orders</div><div class="v">${sum.pendingOrders}</div></div>
          <div class="card stat"><div class="k">Completed Orders</div><div class="v">${sum.completedOrders}</div></div>
        </div>
        <h2 class="section">My Products Manager</h2>
        <div class="list two-col">${products.length ? products.map((p) => {
          const outOfStock = !p.active || p.stock <= 0;
          return `<div class="card item seller-prod-card">
            <div class="top">
              <div class="ico">${p.photos?.[0] ? `<img src="${esc(p.photos[0])}" alt="" style="width:52px;height:52px;object-fit:cover;border-radius:12px">` : productEmoji(p)}</div>
              <div class="main">
                <div class="row spread" style="gap:.35rem">
                  <b>${esc(p.name)}</b>
                  <span class="tag ${outOfStock ? 'amber' : ''}">${p.stock <= 0 ? 'Out of Stock' : p.active ? 'Active' : 'Hidden'}</span>
                </div>
                <div class="muted small">${esc(p.category)} · ${money(p.price)} / ${esc(p.unit)} · <b>${p.stock}</b> ${esc(p.unit)} left</div>
                <div class="muted small">${esc([p.subDistrict, p.district].filter(Boolean).join(', '))}${p.organic ? ' · Organic' : ''}</div>
              </div>
            </div>
            <div class="actions">
              <button class="btn secondary small" data-edit="${p.id}">${icon('edit')}Edit</button>
              <button class="btn secondary small" data-stock="${p.id}">Update Stock</button>
              <button class="btn secondary small" data-toggle="${p.id}" data-active="${p.active}">${p.active ? icon('hide') + 'Hide' : icon('show') + 'Relist'}</button>
              <button class="btn danger small" data-del-prod="${p.id}">${icon('trash')}Delete</button>
            </div>
          </div>`;
        }).join('')
          : `<div class="empty card" style="grid-column:1/-1"><span class="big">${icon('farm')}</span>List produce, grains, seeds, or agri-rentals to start selling.</div>`}</div>`;
      $('#add-prod')?.addEventListener('click', () => addProductModal(() => route()));
      body.addEventListener('click', async (e) => {
        const b = e.target.closest('button'); if (!b) return;
        try {
          if (b.dataset.toggle) { await api(`/products/${b.dataset.toggle}`, { method: 'PATCH', body: { active: b.dataset.active !== 'true' } }); route(); }
          if (b.dataset.edit) editProductModal(products.find((p) => p.id === b.dataset.edit));
          if (b.dataset.stock) {
            const prod = products.find((p) => p.id === b.dataset.stock);
            if (!prod) return;
            openModal(`<h2>Update Stock</h2><p class="muted small">${esc(prod.name)} (${esc(prod.unit)})</p>
              <form class="form" id="stk-f">
                <div><label for="stk-in">Available stock</label><input id="stk-in" name="stock" type="number" min="0" step="any" required value="${prod.stock}"></div>
                <button class="btn block" type="submit">Save stock</button>
              </form>`);
            onSubmit($('#stk-f'), async (d) => {
              await api(`/listings/${prod.id}`, { method: 'PUT', body: { stock: Number(d.stock) } });
              closeModal(); toast('Stock updated'); route();
            });
          }
          if (b.dataset.delProd && confirm('Delete this listing permanently?')) {
            await api(`/listings/${b.dataset.delProd}`, { method: 'DELETE' });
            toast('Listing deleted'); route();
          }
        } catch (err) { toast(err.message, true); }
      });
    } else if (curTab === 'orders') {
      const sellerData = await api('/orders/seller');
      const orders = sellerData.orders || [];
      const sum = sellerData.summary || { totalSales: 0, activeListings: 0, pendingOrders: 0, completedOrders: 0 };
      body.innerHTML = `
        <div class="stats">
          <div class="card stat"><div class="k">Total Sales</div><div class="v">${money(sum.totalSales)}</div></div>
          <div class="card stat"><div class="k">Active Listings</div><div class="v">${sum.activeListings}</div></div>
          <div class="card stat"><div class="k">Pending Orders</div><div class="v">${sum.pendingOrders}</div></div>
          <div class="card stat"><div class="k">Completed Orders</div><div class="v">${sum.completedOrders}</div></div>
        </div>
        <h2 class="section">Incoming Orders &amp; Deals</h2>
        <div class="list two-col">${orders.length ? orders.map((o) => orderItem(o, 'farmer')).join('') : `<div class="empty card" style="grid-column:1/-1"><span class="big">${icon('orders')}</span>No incoming orders yet.</div>`}</div>`;
      body.addEventListener('click', async (e) => {
        const b = e.target.closest('button[data-next-status]');
        if (b) {
          b.disabled = true;
          try {
            await api(`/orders/${b.dataset.order}/status`, { method: 'PATCH', body: { status: b.dataset.nextStatus } });
            toast(`Order updated to ${b.dataset.nextStatus}`);
            await refreshUser(); route();
          } catch (err) { toast(err.message, true); b.disabled = false; }
          return;
        }
        const legacy = e.target.closest('button[data-action]');
        if (legacy) {
          try { await orderAction(legacy.dataset.order, legacy.dataset.action); } catch (err) { toast(err.message, true); }
        }
      });
    } else {
      await workDirectoryView(body);
    }
  },

  async farm() { return views.hub('store'); },
  async work() { return views.hub('work'); },

  async orders() {
    if (!state.user) return (location.hash = '#/login');
    const orders = await api('/orders/buyer');
    view.innerHTML = `<div class="page-head">
      <div><h1>My Orders</h1><p class="muted small">Track live order progress from Pending to Delivered.</p></div>
      <a class="btn secondary small" href="#/market">${icon('market')}Browse Market</a>
    </div>
      <div class="list two-col section">${orders.length ? orders.map((o) => orderItem(o, 'consumer')).join('')
        : `<div class="empty card" style="grid-column:1/-1"><span class="big">${icon('market')}</span>No orders yet.<br><a class="btn section" href="#/market">Browse marketplace</a></div>`}</div>`;
    view.addEventListener('click', async (e) => {
      const b = e.target.closest('button[data-action]'); if (!b) return;
      b.disabled = true;
      try {
        if (b.dataset.action === 'pay') await payOrder(orders.find((o) => o.id === b.dataset.order));
        else if (b.dataset.action === 'confirm-delivery') {
          await api(`/orders/${b.dataset.order}/status`, { method: 'PATCH', body: { status: 'DELIVERED' } });
          toast('Delivery confirmed!');
          await refreshUser(); route();
        } else await orderAction(b.dataset.order, b.dataset.action);
      } catch (err) { toast(err.message, true); } finally { b.disabled = false; }
    });
  },

  async inbox(tab = 'notices') {
    if (!state.user) return (location.hash = '#/login');
    if (state.user.role === 'consumer') return (location.hash = '#/feeds');
    const officer = state.user.role === 'officer';
    let filter = '';
    const curTab = officer && ['directory', 'videos'].includes(tab) ? tab : 'notices';

    view.innerHTML = `
      <div class="page-head"><div><h1>${officer ? 'Krishi Bhavan Dashboard' : 'Notifications &amp; Inbox'}</h1>
        <p class="muted small">${officer ? `Publish official Stories, view outreach stats &amp; manage members for ${esc(state.user.district)}.` : `Official updates from Krishi Bhavan, ${esc(state.user.district)}.`}</p></div>
        ${officer ? `<button class="btn fab" id="compose">${icon('plus')}Publish Story / Notice</button>` : ''}</div>
      <div id="officer-stats"></div>
      <div id="officer-stories" class="section"></div>
      ${officer ? `<nav class="segmented section" aria-label="Portal tabs">
        <a href="#/inbox/notices" class="${curTab === 'notices' ? 'active' : ''}">${icon('inbox')}Stories &amp; Notices</a>
        <a href="#/inbox/directory" class="${curTab === 'directory' ? 'active' : ''}">${icon('users')}Member Directory</a>
        <a href="#/inbox/videos" class="${curTab === 'videos' ? 'active' : ''}">${icon('video')}Featured Videos</a>
      </nav>` : ''}
      <div id="inbox-body" class="section"></div>`;

    if (officer) {
      api('/officer/stats').then((s) => {
        const el = $('#officer-stats');
        if (!el) return;
        el.innerHTML = `<div class="stats">
          <div class="card stat"><div class="k">Registered farmers</div><div class="v">${s.farmers}</div></div>
          <div class="card stat"><div class="k">Active listings</div><div class="v">${s.activeListings}</div></div>
          <div class="card stat"><div class="k">Notices &amp; alerts</div><div class="v">${s.notices} (${s.alerts} alert${s.alerts === 1 ? '' : 's'})</div></div>
          <div class="card stat"><div class="k">Unread outreach</div><div class="v">${s.unreadOutreach ?? 0}</div></div>
        </div>`;
      }).catch(() => {});
      api('/stories').then((list) => {
        const sh = $('#officer-stories');
        if (!sh || !list.length) return;
        const formatted = list.map((n) => ({
          ...n, kind: 'notice', shortLabel: storyShortLabel(n), org: n.office || 'Krishi Bhavan',
          kicker: NOTICE_LABEL[n.type]?.[0] || 'Update', highlight: n.title, linkLabel: 'Open Official Link',
        }));
        sh.innerHTML = storiesBarHtml(formatted, { canAdd: false });
        sh.addEventListener('click', (e) => {
          const btn = e.target.closest('[data-story-idx]');
          if (btn) openStoryViewer(formatted, Number(btn.dataset.storyIdx));
        });
      }).catch(() => {});
    }

    const body = $('#inbox-body');
    const bindCompose = (onDone) => {
      $('#compose')?.addEventListener('click', () => {
        openModal(`<h2>Publish Official Notice / Poster</h2>
          <form class="form" id="nf">
            <div class="two"><div><label>Type</label><select name="type"><option value="scheme">Scheme</option><option value="alert">Alert</option><option value="update">Update</option></select></div>
            <div><label>Apply by</label><input name="deadline" type="date"></div></div>
            <div><label>Title</label><input name="title" required maxlength="120"></div>
            <div><label>Message</label><textarea name="body" required maxlength="4000"></textarea></div>
            <div><label>Link <span class="muted">(optional)</span></label><input name="link" type="url" placeholder="https://" inputmode="url"></div>
            ${pickerHtml(1, 'Attach poster image')}
            <label class="check"><input type="checkbox" name="publishToFeed" checked> Also publish directly to Feeds</label>
            <label class="check"><input type="checkbox" name="pinned" checked> Pin to top</label>
            <label class="check"><input type="checkbox" name="allDistricts"> Send statewide (all districts)</label>
            <button class="btn block" type="submit">${icon('send')}Publish</button>
          </form>`);
        const f = $('#nf');
        const picker = photoPicker(f.querySelector('.picker'), { max: 1 });
        onSubmit(f, async (d) => {
          const up = picker.count() ? await picker.upload() : { photos: [] };
          await api('/notices', { method: 'POST', body: { ...d, posterUrl: up.photos[0] } });
          closeModal(); toast('Published to Inbox' + (d.publishToFeed ? ' & Feeds' : '')); onDone();
        });
      });
    };

    if (curTab === 'directory') {
      bindCompose(() => route());
      const scopeLabel = [state.user.panchayath || state.user.subDistrict, state.user.district].filter(Boolean).join(', ');
      body.innerHTML = `<div class="card" style="margin-bottom:.75rem;padding:.75rem .9rem">
        <div class="row spread" style="gap:.5rem;flex-wrap:wrap">
          <div><b>Farmers in ${esc(scopeLabel || 'your area')}</b><div class="muted small">Promote trusted local farmers to Panchayath Mentors.</div></div>
          <input id="off-fq" type="search" placeholder="Search name or crop…" style="min-height:36px;padding:.3rem .65rem;width:210px;border:1px solid var(--line);border-radius:10px;background:var(--green-soft)">
        </div>
      </div>
      <div id="off-flist" class="list two-col"></div>`;
      const loadFarmers = async () => {
        const q = $('#off-fq').value.trim();
        const res = await api('/officer/farmers' + (q ? `?q=${encodeURIComponent(q)}` : ''));
        const rows = res.farmers || [];
        $('#off-flist').innerHTML = rows.length ? rows.map((f) => `
          <div class="card item">
            <div class="top">
              ${avatar(f)}
              <div class="main">
                <div class="row" style="gap:.35rem"><b>${esc(f.name)}</b>${f.is_mentor ? `<span class="tag badge-expert">${icon('award')}Mentor</span>` : ''}</div>
                <div class="muted small">${esc(f.email)} · ${esc([f.panchayath || f.subDistrict, f.district].filter(Boolean).join(', '))}</div>
                ${f.crops?.length ? `<div class="row tags">${cropChips(f.crops)}</div>` : ''}
                ${f.mentor_specialty ? `<div class="small muted">Specialty: <b>${esc(f.mentor_specialty)}</b></div>` : ''}
              </div>
            </div>
            <div class="actions">
              <button type="button" class="btn ${f.is_mentor ? 'secondary' : ''} small" data-toggle-mentor="${esc(f.id)}" data-cur="${f.is_mentor ? '1' : '0'}">${f.is_mentor ? 'Remove Mentor' : 'Make Mentor'}</button>
            </div>
          </div>`).join('')
          : `<div class="empty card" style="grid-column:1/-1">No farmers registered in ${esc(scopeLabel)} yet.</div>`;
      };
      let oft;
      $('#off-fq').addEventListener('input', () => { clearTimeout(oft); oft = setTimeout(loadFarmers, 200); });
      body.addEventListener('click', async (e) => {
        const btn = e.target.closest('[data-toggle-mentor]'); if (!btn) return;
        const next = btn.dataset.cur !== '1';
        let specialty = '';
        if (next) specialty = prompt('Mentor specialty (optional, e.g. Paddy, Organic):') || '';
        try {
          await api(`/officer/mentors/${encodeURIComponent(btn.dataset.toggleMentor)}`, { method: 'POST', body: { is_mentor: next, specialty } });
          toast(next ? 'Promoted to Panchayath Mentor!' : 'Mentor flag removed');
          loadFarmers();
        } catch (err) { toast(err.message, true); }
      });
      await loadFarmers();
      return;
    }

    if (curTab === 'videos') {
      bindCompose(() => route());
      renderFeaturedVideosManager(body);
      return;
    }

    body.innerHTML = `<div class="chips" id="tabs" style="margin-top:0">${[['', 'All'], ['scheme', 'Schemes'], ['alert', 'Alerts'], ['update', 'Updates']].map(([v, l]) => `<button data-type="${v}" class="${v === '' ? 'active' : ''}">${v ? icon(v) : ''}${l}</button>`).join('')}</div>
      <div id="list" class="list section"></div>`;
    const load = async () => {
      const { notices, unread } = await api('/notices' + (filter ? `?type=${filter}` : ''));
      if (!officer && !filter) { state.unread = unread; renderChrome(); }
      $('#list').innerHTML = notices.length ? notices.map((n) => `
        <article class="card notice ${n.type}">
          <div class="row spread"><div class="row" style="gap:.35rem"><span class="tag ${NOTICE_LABEL[n.type][1]}">${icon(n.type)}${NOTICE_LABEL[n.type][0]}</span>${n.pinned ? `<span class="tag badge-official">${icon('pinned')}Pinned</span>` : ''}${n.district === 'ALL' ? '<span class="tag grey">Statewide</span>' : ''}</div>
            <span class="muted small">${when(n.createdAt)}</span></div>
          ${n.posterUrl ? `<img src="${esc(n.posterUrl)}" alt="" style="border-radius:12px;margin-top:.65rem;max-height:260px;object-fit:cover">` : ''}
          <h3>${esc(n.title)}${!officer && !n.read ? '<span class="unread-dot" aria-label="unread"></span>' : ''}</h3>
          <p class="text">${esc(n.body)}</p>
          ${n.deadline ? `<p class="small deadline">${icon('clock')}<b>Apply by ${esc(n.deadline)}</b></p>` : ''}
          <div class="muted small meta">${icon('office')}${esc(n.office)} · ${esc(n.officerName)}</div>
          <div class="row" style="margin-top:.6rem">
            ${n.link ? `<a class="btn secondary small" href="${esc(n.link)}" target="_blank" rel="noopener noreferrer">Details${icon('external')}</a>` : ''}
            ${!officer && !n.read ? `<button class="btn secondary small" data-read="${n.id}">${icon('check')}Mark as read</button>` : ''}</div>
        </article>`).join('') : `<div class="empty card"><span class="big">${icon('inbox')}</span>${officer ? 'You have not published any notices yet.' : 'No messages from your Krishi Bhavan yet.'}</div>`;
    };
    $('#tabs').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      filter = b.dataset.type;
      [...$('#tabs').children].forEach((x) => x.classList.toggle('active', x === b));
      load();
    });
    $('#list').addEventListener('click', async (e) => {
      const b = e.target.closest('[data-read]'); if (!b) return;
      await api(`/notices/${b.dataset.read}/read`, { method: 'POST' });
      if (filter) { state.unread = (await api('/notices')).unread; renderChrome(); }
      load();
    });
    bindCompose(load);
    await load();
  },

  async officer() { return views.inbox('notices'); },

  async learn(id, query) { return views.knowledge(id, query); },

  async knowledge(id, query) {
    if (id) {
      const a = await api(`/knowledge/${encodeURIComponent(id)}`);
      trackInteraction('guide', { id: a.id, category: a.subtype || a.crop, tags: a.tags || [] });
      view.innerHTML = `<a href="#/knowledge" class="btn secondary small">${icon('back')}Learn Hub</a>
        <article class="card section article">
          <div class="row"><span class="tag ${a.type === 'seed' ? 'amber' : 'blue'}">${a.type === 'seed' ? 'Seed variety' : 'Planting method'}</span>
            ${a.subtype ? `<span class="tag">${esc(a.subtype)}</span>` : ''}<span class="muted small">${esc(a.crop)}</span></div>
          <h1 style="margin-top:.5rem">${esc(a.title)}</h1><p class="muted">${esc(a.summary)}</p>
          ${a.videoUrl ? (navigator.onLine
            ? youtubeCard(a.youtubeUrl || a.videoUrl, a.videoTitle || a.title)
            : `<div class="banner slim">${icon('video')}<span>Video tutorial (${esc(a.videoTitle || a.title)}) requires an internet connection. Step-by-step guide below works offline.</span></div>`) : ''}
          ${a.steps?.length ? `<h3>Step-by-step guide</h3><ol class="steps-list">${a.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}
          <h3>Detailed notes</h3>
          <ul>${a.body.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
          <p class="small muted">Varieties and practices vary by region and season. Confirm with your local Krishi Bhavan before buying seed or inputs.</p>
        </article>`;
      bindYouTubePlayers(view);
      return;
    }
    const focusVideoId = query?.get('video') || '';
    const tRaw = query?.get('t');
    let focusVideoHtml = '';
    let focusTarget = null;
    let resumeSec = 0;
    let relatedVideos = [];
    if (focusVideoId) {
      try {
        const allV = await api('/videos?limit=48');
        const catalog = allV.videos || [];
        const target = catalog.find((v) => v.videoId === focusVideoId);
        if (target) {
          focusTarget = target;
          resumeSec = tRaw !== null
            ? Math.max(0, Math.round(Number(tRaw) || 0))
            : playbackTimestamps.get(target.videoId);
          playbackTimestamps.set(target.videoId, resumeSec);
          trackInteraction('video', { id: target.videoId, category: target.category, tags: target.tags || [] });

          const tNorm = (x) => String(x || '').trim().toLowerCase();
          const tCat = tNorm(target.category);
          const tTags = new Set((target.tags || []).map(tNorm));
          const tLang = tNorm(target.language);
          const tDist = tNorm(target.district);
          const tChan = tNorm(target.channelTitle || target.author?.name);
          relatedVideos = catalog
            .filter((v) => v.videoId !== target.videoId)
            .map((v) => {
              let score = 0;
              if (tCat && tNorm(v.category) === tCat) score += 40;
              for (const tg of (v.tags || [])) if (tTags.has(tNorm(tg))) score += 12;
              if (tLang && tNorm(v.language) === tLang) score += 14;
              if (tDist && tNorm(v.district) === tDist) score += 16;
              if (tChan && tNorm(v.channelTitle || v.author?.name) === tChan) score += 18;
              score += Math.min(10, Math.log10((v.views || 0) + 1) * 3);
              return { v, score };
            })
            .sort((a, b) => b.score - a.score)
            .slice(0, 6)
            .map((x) => x.v);

          const startParam = resumeSec > 0 ? `&start=${resumeSec}` : '';
          const originParam = /^https?:/.test(location.origin) ? `&origin=${encodeURIComponent(location.origin)}` : '';
          const player = target.videoUrl
            ? `<div class="lh-full-player"><video id="lh-html5-vid" src="${esc(target.videoUrl)}" controls autoplay playsinline preload="auto"></video></div>`
            : `<div class="lh-full-player"><iframe id="lh-yt-frame" src="https://www.youtube.com/embed/${encodeURIComponent(target.videoId)}?controls=1&autoplay=1&rel=0&modestbranding=1&playsinline=1&enablejsapi=1${startParam}${originParam}" title="${esc(target.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`;
          const author = target.author?.name || target.channelTitle || 'root Creator';
          const tags = [...new Set([target.category, ...(target.tags || [])].filter(Boolean))];
          const relatedHtml = relatedVideos.length ? `
            <section class="lh-related" aria-label="Related videos">
              <div class="fv-head"><div><h2>Related Videos</h2><p class="muted small" style="margin:.1rem 0 0">Matched by topic, language, district &amp; creator.</p></div></div>
              <div class="lh-rel-grid">
                ${relatedVideos.map((rv) => {
                  const isShortRv = isShortVideo(rv);
                  const rvThumb = rv.videoUrl
                    ? `<video src="${esc(rv.videoUrl)}" muted playsinline preload="metadata"></video>`
                    : `<img src="${esc(rv.thumbnail || `https://img.youtube.com/vi/${rv.videoId}/hqdefault.jpg`)}" alt="${esc(rv.title)}" loading="lazy">`;
                  return `<a class="card lh-rel-card" href="#learn?video=${encodeURIComponent(rv.videoId)}&t=0">
                    <div class="lh-rel-thumb">
                      ${rvThumb}
                      <span class="lh-rel-badge">${isShortRv ? 'Short' : 'Guide'}</span>
                    </div>
                    <div class="lh-rel-body">
                      <h3${ml(rv.title)}>${esc(rv.title)}</h3>
                      <div class="muted small lh-rel-chan">${esc(rv.author?.name || rv.channelTitle || 'root Creator')}</div>
                      <div class="row" style="gap:.3rem;margin-top:.15rem">
                        <span class="tag grey">${esc(rv.category || 'Agriculture')}</span>
                        ${rv.language === 'ml' ? '<span class="tag blue">ML</span>' : ''}
                      </div>
                    </div>
                  </a>`;
                }).join('')}
              </div>
            </section>` : '';

          focusVideoHtml = `<section class="card lh-featured-player" id="lh-player-card" aria-label="Full video player">
            <div class="row spread" style="margin-bottom:.65rem;gap:.5rem;flex-wrap:wrap">
              <a href="#/feeds" class="btn secondary small">${icon('back')}Back to Home</a>
              <div class="row" style="gap:.4rem">
                ${resumeSec > 0 ? `<span class="tag lh-resumed-pill">${icon('clock')}Resumed from ${formatTimestamp(resumeSec)}</span>` : ''}
                <span class="tag">${icon('video')}Full Video · Learn Hub</span>
              </div>
            </div>
            ${player}
            <div class="lh-fp-body">
              <h2${ml(target.title)}>${esc(target.title)}</h2>
              <div class="muted small">
                <b>${esc(author)}</b>${target.district ? ` · ${esc([target.subDistrict, target.district].filter(Boolean).join(', '))}` : ''} · ${esc(formatViews(target.views))}
              </div>
              <p class="muted small" style="margin:.35rem 0 0">Full agriculture tutorial in Learn Hub. Use the player controls above to enable sound, pause, scrub, or switch to fullscreen.</p>
              <div class="row tags" style="margin-top:.5rem">${tags.map((t) => `<span class="tag grey">#${esc(String(t).replace(/\s+/g, ''))}</span>`).join('')}</div>
            </div>
          </section>${relatedHtml}`;
        }
      } catch { /* fall through cleanly */ }
    }
    let type = '';
    let vPage = 1, vCat = '', vLang = '', vQ = '', vHasMore = false;
    view.innerHTML = `${focusVideoHtml}
      <div class="page-head"><div><h1>Learn Hub</h1>
      <p class="muted small">Full-length agriculture video tutorials, high-yield &amp; native seed varieties, and offline-capable planting guides.</p></div>
      <button type="button" class="btn small" id="lh-add-vid">${icon('plus')}Add YouTube Video</button></div>
      <section class="featured-videos section" aria-label="Agriculture Video Library">
        <div class="fv-head">
          <div><h2>Agriculture Video Library</h2><p class="muted small" id="lv-meta" style="margin:.1rem 0 0">Loading videos…</p></div>
          <div class="row" style="gap:.4rem">
            <select id="lv-lang" aria-label="Video language" style="min-height:36px;padding:.25rem .65rem;font-size:.84rem;width:auto;background:var(--card);border:1px solid var(--line)">
              <option value="">All languages</option><option value="ml">Malayalam</option><option value="en">English</option>
            </select>
          </div>
        </div>
        <div class="search" style="margin-bottom:.65rem">${icon('search')}<input id="lv-q" type="search" placeholder="Search video titles, channels, topics…" aria-label="Search videos"></div>
        <div class="chips" id="lv-cats" style="margin:0 0 .75rem;padding:0;flex-wrap:wrap">
          <button data-vc="" class="active">All</button>
          ${(state.meta.interestFields?.length ? state.meta.interestFields : INTEREST_FIELDS).map((c) => `<button data-vc="${esc(c)}">${esc(c)}</button>`).join('')}
        </div>
        <div class="fv-grid" id="lv-grid"></div>
        <div class="more-wrap" id="lv-more"></div>
      </section>
      <h2 class="section">Seed Varieties &amp; Planting Guides</h2>
      <div class="section search">${icon('search')}<input id="kq" type="search" placeholder="Search rice, SRI, drip, IPM, native seeds…" aria-label="Search articles"></div>
      <div class="chips" id="ktabs"><button data-t="" class="active">All</button><button data-t="seed">${icon('seed')}Seed Varieties</button><button data-t="technique">${icon('sliders')}Planting Methods</button></div>
      <div id="klist" class="list two-col section"></div>`;
    const lvGrid = $('#lv-grid'), lvMore = $('#lv-more'), lvMeta = $('#lv-meta');
    if (focusTarget) {
      if (resumeSec > 0) toast(`Resumed from ${formatTimestamp(resumeSec)}`);
      requestAnimationFrame(() => $('#lh-player-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
      const html5Vid = $('#lh-html5-vid');
      if (html5Vid) {
        if (resumeSec > 0) {
          html5Vid.addEventListener('loadedmetadata', () => {
            if (resumeSec < (html5Vid.duration || Infinity)) html5Vid.currentTime = resumeSec;
          }, { once: true });
        }
        html5Vid.addEventListener('timeupdate', () => {
          if (Number.isFinite(html5Vid.currentTime) && html5Vid.currentTime > 0) {
            playbackTimestamps.set(focusTarget.videoId, html5Vid.currentTime);
          }
        });
      } else if ($('#lh-yt-frame')) {
        let lhPlayer = null;
        let lhTick = null;
        loadYouTubeAPI().then((YT) => {
          if (!YT || !document.getElementById('lh-yt-frame')) return;
          try {
            lhPlayer = new YT.Player('lh-yt-frame', {
              events: {
                onReady: (ev) => {
                  if (resumeSec > 0 && typeof ev.target.seekTo === 'function') {
                    ev.target.seekTo(resumeSec, true);
                  }
                },
              },
            });
            lhTick = setInterval(() => {
              if (!document.getElementById('lh-yt-frame')) { clearInterval(lhTick); return; }
              try {
                const t = Number(lhPlayer?.getCurrentTime?.());
                if (Number.isFinite(t) && t > 0) playbackTimestamps.set(focusTarget.videoId, t);
              } catch { /* ignore */ }
            }, 1000);
          } catch { /* embed start= param still resumes cleanly */ }
        });
        state.cleanups.push(() => {
          if (lhTick) clearInterval(lhTick);
          if (lhPlayer) { try { lhPlayer.destroy(); } catch { /* ignore */ } }
        });
      }
    }
    bindYouTubePlayers(view.querySelector('.featured-videos'));
    const loadVideos = async (reset = false) => {
      if (reset) { vPage = 1; lvGrid.innerHTML = ''; }
      const qs = new URLSearchParams({
        page: String(vPage), limit: '12',
        ...(vCat && { category: vCat }),
        ...(vLang && { language: vLang }),
        ...(vQ && { q: vQ }),
        ...(!vCat && !vQ && prefsStore.queryParams()),
      });
      const res = await api('/videos?' + qs);
      const shown = lvGrid.querySelectorAll('.fv-card').length + res.videos.length;
      lvMeta.textContent = res.total ? `Showing ${Math.min(shown, res.total)} of ${res.total} video${res.total === 1 ? '' : 's'}${res.personalized && res.topInterest ? ` · For You: ${res.topInterest}` : ''}` : 'No videos match yet.';
      lvGrid.insertAdjacentHTML('beforeend', res.videos.length ? res.videos.map(videoLibraryCard).join('') : (reset ? `<div class="empty card" style="grid-column:1/-1"><span class="big">${icon('video')}</span>No videos match your filter.</div>` : ''));
      vHasMore = res.hasMore;
      lvMore.innerHTML = vHasMore ? `<button type="button" class="btn secondary small" id="lv-more-btn">Load more videos (${Math.max(0, res.total - shown)} left)</button>` : '';
    };
    let lvTimer;
    $('#lv-q').addEventListener('input', (e) => { clearTimeout(lvTimer); lvTimer = setTimeout(() => { vQ = e.target.value.trim(); if (vQ) trackInteraction('search', { q: vQ }); loadVideos(true); }, 250); });
    $('#lv-lang').addEventListener('change', (e) => { vLang = e.target.value; loadVideos(true); });
    $('#lv-cats').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      vCat = b.dataset.vc;
      [...$('#lv-cats').children].forEach((x) => x.classList.toggle('active', x === b));
      loadVideos(true);
    });
    lvMore.addEventListener('click', (e) => { if (e.target.closest('#lv-more-btn')) { vPage++; loadVideos(false); } });
    if ('IntersectionObserver' in window) {
      const vio = new IntersectionObserver((es) => { if (es[0].isIntersecting && vHasMore) { vPage++; loadVideos(false); } }, { rootMargin: '300px' });
      vio.observe(lvMore);
      state.cleanups.push(() => vio.disconnect());
    }
    $('#lh-add-vid').addEventListener('click', () => addVideoLibrarySheet(() => loadVideos(true)));
    loadVideos(true).catch(() => {});
    const load = async () => {
      const list = await api('/knowledge?' + new URLSearchParams({ q: $('#kq').value, type }));
      $('#klist').innerHTML = list.length ? list.map((k) => `
        <a class="card kcard ${k.type}" href="#/knowledge/${k.id}"><div class="ico">${icon(k.type === 'seed' ? 'seed' : 'sliders')}</div>
          <div><div class="row" style="gap:.35rem"><span class="muted small">${esc(k.crop)}</span>${k.subtype ? `<span class="tag grey">${esc(k.subtype)}</span>` : ''}${k.videoUrl ? `<span class="tag blue">${icon('video')}Video</span>` : ''}</div>
            <h3 style="margin:.2rem 0">${esc(k.title)}</h3><p class="muted small" style="margin:0">${esc(k.summary)}</p></div></a>`).join('')
        : `<div class="empty card" style="grid-column:1/-1"><span class="big">${icon('search')}</span>No articles found.</div>`;
    };
    $('#kq').addEventListener('input', load);
    $('#ktabs').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      type = b.dataset.t;
      [...$('#ktabs').children].forEach((x) => x.classList.toggle('active', x === b));
      load();
    });
    await load();
  },

  async ledger() {
    const [c, v] = await Promise.all([api('/chain?limit=30'), api('/chain/verify')]);
    view.innerHTML = `<h1>Blockchain ledger</h1>
      <p class="muted small">Every listing, payment, shipment and delivery is a signed transaction in a proof-of-work block. Changing any past record breaks the chain.</p>
      <div class="stats section" style="grid-template-columns:repeat(3,1fr)">
        <div class="card stat"><div class="k">Blocks</div><div class="v">${c.height}</div></div>
        <div class="card stat"><div class="k">Difficulty</div><div class="v">${c.difficulty}</div></div>
        <div class="card stat"><div class="k">Integrity</div><div class="v ${v.valid ? 'ok' : 'bad'}">${v.valid ? icon('check') + 'OK' : icon('x') + 'Broken'}</div></div>
      </div>
      ${v.valid ? '' : `<p class="bad">${esc(v.reason)}</p>`}
      <div class="list section">${c.blocks.map((b) => `
        <div class="card block"><div class="row spread"><h3 style="margin:0">Block #${b.index}</h3><span class="muted small">${when(b.timestamp)}</span></div>
          <div class="mono muted">${esc(b.hash)}</div>
          ${b.transactions.map((t) => `<div class="tx"><span class="tag">${esc(t.type.replace(/_/g, ' ').toLowerCase())}</span> ${txSummary(t)}</div>`).join('')}
        </div>`).join('')}</div>`;
  },

  async developer(tab = 'officers') {
    return views.admin(tab);
  },

  async admin(tab = 'officers') {
    if (!isAdminUser()) {
      view.innerHTML = `<div class="card empty section">
        <span class="big">${icon('code')}</span>
        <h2>Admin Control Panel</h2>
        <p class="muted small" style="max-width:400px">Sign in with an Administrator account (<code>role: admin</code>) to manage Krishi Bhavan Officers, Kerala Panchayaths, Users &amp; Mentors, Content Moderation, and Marketplace listings.</p>
        <div class="row section" style="gap:.5rem">
          <button type="button" class="btn small" id="dev-switch">${icon('lock')}Admin Sign In</button>
          <a class="btn secondary small" href="#/feeds">Back to Home</a>
        </div>
      </div>`;
      $('#dev-switch')?.addEventListener('click', () => openAuthModal({ authTab: 'login' }));
      return;
    }

    const validTabs = ['officers', 'locations', 'users', 'content', 'marketplace'];
    const alias = { mentors: 'users', overview: 'marketplace', audit: 'marketplace' };
    const curTab = validTabs.includes(alias[tab] || tab) ? (alias[tab] || tab) : 'officers';
    const ov = await api('/admin/overview');
    const s = ov.summary;
    const distList = window.keralaDistrictNames ? window.keralaDistrictNames() : [];

    view.innerHTML = `
      <div class="adm-header">
        <div>
          <div class="row" style="gap:.5rem;align-items:center">
            <h1 style="margin:0">Admin Control Panel</h1>
            <span class="tag badge-official">Super Admin</span>
          </div>
          <p class="muted small" style="margin:.2rem 0 0">Signed in as <b>${esc(state.user.email)}</b> · Chain: <b class="${ov.chain.valid ? 'ok' : 'bad'}">${ov.chain.valid ? 'Valid' : 'Broken'} (#${ov.chain.height})</b> · Payments: <b>${esc(ov.payments.mode)}</b></p>
        </div>
        <div class="row" style="gap:.4rem;flex-wrap:wrap">
          <button type="button" class="btn secondary small" id="adm-refresh">${icon('clock')}Refresh</button>
          <a class="btn secondary small" href="#/ledger">${icon('ledger')}Ledger</a>
          <a class="btn secondary small" href="#/feeds">${icon('feed')}Home</a>
        </div>
      </div>

      <div class="adm-stats">
        <div class="card adm-stat"><div class="k">Total Users</div><div class="v">${s.totalUsers}</div><div class="sub">${s.mentors} mentor${s.mentors === 1 ? '' : 's'}</div></div>
        <div class="card adm-stat"><div class="k">Krishi Bhavan Officers</div><div class="v">${s.officers}</div><div class="sub">Panchayath-scoped</div></div>
        <div class="card adm-stat"><div class="k">Panchayaths</div><div class="v">${s.panchayaths}</div><div class="sub">14 Kerala districts</div></div>
        <div class="card adm-stat"><div class="k">Posts &amp; Videos</div><div class="v">${s.postsAndVideos}</div><div class="sub">${s.posts} posts · ${s.videos} videos · ${s.stories} stories</div></div>
        <div class="card adm-stat"><div class="k">Marketplace Listings</div><div class="v">${s.listings}</div><div class="sub">${s.activeListings} active${s.flaggedListings ? ` · ${s.flaggedListings} flagged` : ''}</div></div>
        <div class="card adm-stat"><div class="k">Pending Orders</div><div class="v">${s.pendingOrders}</div><div class="sub">${s.orders} total orders</div></div>
      </div>

      <div class="adm-shell">
        <nav class="adm-tabs card" aria-label="Admin sections">
          <a href="#/admin/officers" class="${curTab === 'officers' ? 'active' : ''}">${icon('office')}<span>Krishi Bhavan Officers</span></a>
          <a href="#/admin/locations" class="${curTab === 'locations' ? 'active' : ''}">${icon('pin')}<span>Panchayaths &amp; Locations</span></a>
          <a href="#/admin/users" class="${curTab === 'users' ? 'active' : ''}">${icon('users')}<span>Users &amp; Mentors</span></a>
          <a href="#/admin/content" class="${curTab === 'content' ? 'active' : ''}">${icon('video')}<span>Content Moderation</span></a>
          <a href="#/admin/marketplace" class="${curTab === 'marketplace' ? 'active' : ''}">${icon('market')}<span>Marketplace &amp; Overview</span></a>
        </nav>
        <div id="adm-body" class="adm-body"></div>
      </div>`;

    $('#adm-refresh')?.addEventListener('click', () => views.admin(curTab));
    const body = $('#adm-body');

    const fmtTime = (ts) => (ts ? new Date(ts).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—');

    // ---------------- TAB 1: Krishi Bhavan Officers ----------------
    if (curTab === 'officers') {
      const renderOfficers = async () => {
        const list = await api('/admin/officers');
        body.innerHTML = `<div class="card">
          <h2 style="margin-top:0">+ Add Krishi Bhavan Officer</h2>
          <p class="muted small" style="margin:-.35rem 0 .85rem">Creates/binds the officer in Supabase Auth (when configured) and the local database, scoped strictly to their assigned Panchayath.</p>
          <form class="form" id="add-off-f">
            <div class="two">
              <div><label>Full Name</label><input name="name" required maxlength="80" placeholder="e.g. Meera Krishnan"></div>
              <div><label>Email</label><input name="email" type="email" required placeholder="officer.new@root.in"></div>
            </div>
            <div class="two">
              <div><label>Password <span class="muted">(min. 6 chars for new)</span></label><input name="password" type="password" minlength="6" placeholder="Temporary password"></div>
              <div><label>District</label><select id="adm-od" name="district" required></select></div>
            </div>
            <div class="two">
              <div><label>Assigned Panchayath / Sub-District</label><select id="adm-op" name="panchayath" required></select></div>
              <div style="display:flex;align-items:flex-end"><button class="btn block" type="submit">${icon('office')}Add Krishi Bhavan Officer</button></div>
            </div>
          </form>
        </div>

        <div class="card adm-table-card">
          <div class="row spread" style="margin-bottom:.6rem">
            <h3 style="margin:0">Active &amp; Suspended Officers (${list.length})</h3>
          </div>
          ${list.length ? `<div class="adm-table-wrap"><table class="adm-table">
            <thead><tr><th>Officer</th><th>Assigned Area</th><th>Status</th><th style="text-align:right">Actions</th></tr></thead>
            <tbody>
              ${list.map((o) => `<tr>
                <td><b>${esc(o.name)}</b><div class="muted small">${esc(o.email)}</div></td>
                <td>${icon('pin')} ${esc([o.panchayath || o.subDistrict, o.district].filter(Boolean).join(', ') || 'Unassigned')}</td>
                <td>${o.suspended ? '<span class="tag red">Suspended</span>' : '<span class="tag">Active</span>'}</td>
                <td><div class="adm-row-actions">
                  <button type="button" class="btn secondary small" data-edit-off="${esc(o.id)}" data-off-name="${esc(o.name)}" data-off-dist="${esc(o.district || '')}" data-off-pan="${esc(o.panchayath || o.subDistrict || '')}">Reassign</button>
                  <button type="button" class="btn secondary small" data-reset-off="${esc(o.id)}" data-off-name="${esc(o.name)}">Reset Access</button>
                  <button type="button" class="btn secondary small" data-susp-off="${esc(o.id)}" data-susp="${o.suspended ? '1' : '0'}">${o.suspended ? 'Reactivate' : 'Suspend'}</button>
                  <button type="button" class="btn danger small" data-revoke-off="${esc(o.id)}">Remove</button>
                </div></td>
              </tr>`).join('')}
            </tbody>
          </table></div>` : '<div class="empty">No Krishi Bhavan officers assigned yet.</div>'}
        </div>`;

        window.bindDistrictPair?.($('#adm-od'), $('#adm-op'), { extraDistricts: state.meta.districts || [] });
        onSubmit($('#add-off-f'), async (d) => {
          const created = await api('/admin/officers', { method: 'POST', body: d });
          toast(`Officer assigned${created.supabaseSynced ? ' & synced to Supabase' : ''}!`);
          renderOfficers();
        });
        body.querySelectorAll('[data-edit-off]').forEach((b) => b.addEventListener('click', () => {
          openModal(`<h2>Reassign Officer Panchayath</h2>
            <form class="form" id="edit-off-f">
              <div><label>Name</label><input name="name" required maxlength="80" value="${esc(b.dataset.offName)}"></div>
              <div><label>District</label><select id="eo-d" name="district" required></select></div>
              <div><label>Assigned Panchayath / Sub-District</label><select id="eo-p" name="panchayath" required></select></div>
              <button class="btn block" type="submit">Save Assignment</button>
            </form>`);
          window.bindDistrictPair?.($('#eo-d'), $('#eo-p'), {
            initialDistrict: b.dataset.offDist,
            initialSubDistrict: b.dataset.offPan,
            extraDistricts: state.meta.districts || [],
          });
          onSubmit($('#edit-off-f'), async (fd) => {
            await api(`/admin/officers/${encodeURIComponent(b.dataset.editOff)}`, { method: 'PATCH', body: fd });
            closeModal();
            toast('Officer reassigned');
            renderOfficers();
          });
        }));
        body.querySelectorAll('[data-reset-off]').forEach((b) => b.addEventListener('click', () => {
          openModal(`<h2>Reset Access · ${esc(b.dataset.offName)}</h2>
            <form class="form" id="rst-off-f">
              <div><label>New Password (min. 6 characters)</label><input name="password" type="password" required minlength="6" placeholder="Enter new password"></div>
              <button class="btn block" type="submit">Reset Password</button>
            </form>`);
          onSubmit($('#rst-off-f'), async (fd) => {
            await api(`/admin/officers/${encodeURIComponent(b.dataset.resetOff)}`, { method: 'PATCH', body: { password: fd.password, suspended: false } });
            closeModal();
            toast('Officer password reset & access restored');
            renderOfficers();
          });
        }));
        body.querySelectorAll('[data-susp-off]').forEach((b) => b.addEventListener('click', async () => {
          const next = b.dataset.susp !== '1';
          try {
            await api(`/admin/officers/${encodeURIComponent(b.dataset.suspOff)}`, { method: 'PATCH', body: { suspended: next } });
            toast(next ? 'Officer suspended' : 'Officer reactivated');
            renderOfficers();
          } catch (err) { toast(err.message, true); }
        }));
        body.querySelectorAll('[data-revoke-off]').forEach((b) => b.addEventListener('click', async () => {
          if (!confirm('Remove officer role (demotes to public user)?')) return;
          try { await api(`/admin/officers/${encodeURIComponent(b.dataset.revokeOff)}`, { method: 'DELETE' }); toast('Officer removed'); renderOfficers(); }
          catch (err) { toast(err.message, true); }
        }));
      };
      await renderOfficers();
      return;
    }

    // ---------------- TAB 2: Panchayaths & Locations ----------------
    if (curTab === 'locations') {
      const renderLocs = async () => {
        const res = await api('/admin/locations');
        window.setDynamicLocations?.(res.map);
        body.innerHTML = `<div class="card">
          <h2 style="margin-top:0">Add Panchayath / Sub-District</h2>
          <p class="muted small" style="margin:-.35rem 0 .85rem">Changes immediately sync to Sign-Up, Home, Marketplace, and Officer dropdowns.</p>
          <form class="form" id="add-lb-f">
            <div class="two">
              <div><label>District</label><select name="district" required>${distList.map((d) => `<option>${esc(d)}</option>`).join('')}</select></div>
              <div><label>Panchayath / Sub-District Name</label><input name="name" required maxlength="80" placeholder="e.g. Vazhakkad Grama Panchayath"></div>
            </div>
            <div class="two">
              <div><label>Local Body Type</label><select name="type"><option>Panchayath</option><option>Municipality</option><option>Taluk / Block</option><option>Corporation</option></select></div>
              <div style="display:flex;align-items:flex-end"><button class="btn block" type="submit">${icon('plus')}Add Location</button></div>
            </div>
          </form>
        </div>
        <div class="list" style="margin-top:.85rem">
          ${res.districts.map((d) => `
            <div class="card">
              <div class="row spread" style="margin-bottom:.45rem"><b>${esc(d.name)}</b><span class="tag grey">${d.localBodies.length}</span></div>
              <div class="row" style="gap:.4rem;flex-wrap:wrap">
                ${d.localBodies.map((lb) => `<span class="tag">${esc(lb.name)} <button type="button" class="link small" data-edit-lb="${esc(lb.id)}" data-edit-lb-name="${esc(lb.name)}" data-edit-lb-type="${esc(lb.type || 'Panchayath')}" data-edit-lb-dist="${esc(d.name)}" aria-label="Edit ${esc(lb.name)}" style="margin-left:.25rem">✎</button><button type="button" class="link small danger" data-del-lb="${esc(lb.id)}" aria-label="Remove ${esc(lb.name)}" style="margin-left:.2rem">×</button></span>`).join('')}
              </div>
            </div>`).join('')}
        </div>`;
        onSubmit($('#add-lb-f'), async (d) => {
          await api('/admin/locations', { method: 'POST', body: d });
          toast('Location added — dropdowns updated');
          renderLocs();
        });
        body.querySelectorAll('[data-edit-lb]').forEach((b) => b.addEventListener('click', () => {
          openModal(`<h2>Edit Location</h2>
            <form class="form" id="edit-lb-f">
              <div><label>District</label><select name="district" required>${distList.map((dn) => `<option ${dn === b.dataset.editLbDist ? 'selected' : ''}>${esc(dn)}</option>`).join('')}</select></div>
              <div><label>Panchayath / Sub-District Name</label><input name="name" required maxlength="80" value="${esc(b.dataset.editLbName)}"></div>
              <div><label>Local Body Type</label><select name="type">${['Panchayath', 'Municipality', 'Taluk / Block', 'Corporation'].map((t) => `<option ${t === b.dataset.editLbType ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
              <button class="btn block" type="submit">Save Changes</button>
            </form>`);
          onSubmit($('#edit-lb-f'), async (fd) => {
            await api(`/admin/locations/${encodeURIComponent(b.dataset.editLb)}`, { method: 'PATCH', body: fd });
            closeModal();
            toast('Location updated');
            renderLocs();
          });
        }));
        body.querySelectorAll('[data-del-lb]').forEach((b) => b.addEventListener('click', async () => {
          if (!confirm('Remove this Panchayath / Sub-District?')) return;
          try { await api(`/admin/locations/${encodeURIComponent(b.dataset.delLb)}`, { method: 'DELETE' }); toast('Removed'); renderLocs(); }
          catch (err) { toast(err.message, true); }
        }));
      };
      await renderLocs();
      return;
    }

    // ---------------- TAB 3: Users & District Mentors ----------------
    if (curTab === 'users') {
      body.innerHTML = `<div class="card">
        <h2 style="margin-top:0">Users &amp; Mentors</h2>
        <div class="filter-bar">
          <input id="adm-uq" type="search" placeholder="Search name, email, or crop…">
          <select id="adm-udist"><option value="">All districts</option>${distList.map((d) => `<option>${esc(d)}</option>`).join('')}</select>
          <select id="adm-upanch" disabled><option value="">All panchayaths</option></select>
          <select id="adm-urole">
            <option value="">All roles</option>
            <option value="user">Public User</option>
            <option value="farmer">Farmer (legacy)</option>
            <option value="officer">Krishi Bhavan Officer</option>
          </select>
        </div>
      </div>
      <div class="card adm-table-card">
        <div id="adm-ulist"></div>
      </div>`;

      const dSel = $('#adm-udist'), pSel = $('#adm-upanch');
      dSel.addEventListener('change', () => {
        const list = window.keralaSubDistricts ? window.keralaSubDistricts(dSel.value) : [];
        pSel.innerHTML = `<option value="">All panchayaths</option>${list.map((p) => `<option>${esc(p)}</option>`).join('')}`;
        pSel.disabled = !dSel.value;
        loadUsers();
      });

      const loadUsers = async () => {
        const params = new URLSearchParams();
        if ($('#adm-uq').value.trim()) params.set('q', $('#adm-uq').value.trim());
        if (dSel.value) params.set('district', dSel.value);
        if (pSel.value) params.set('panchayath', pSel.value);
        if ($('#adm-urole').value) params.set('role', $('#adm-urole').value);
        const users = await api('/admin/users?' + params.toString());
        $('#adm-ulist').innerHTML = users.length ? `<div class="adm-table-wrap"><table class="adm-table">
          <thead><tr><th>User</th><th>Location</th><th>Role / Mentor</th><th style="text-align:right">Actions</th></tr></thead>
          <tbody>
            ${users.map((u) => {
              const isSelf = u.id === state.user.id;
              return `<tr>
                <td><b>${esc(u.name)}</b>${u.suspended ? ' <span class="tag red">Suspended</span>' : ''}<div class="muted small">${esc(u.email)}</div></td>
                <td class="small">${esc([u.panchayath || u.subDistrict, u.district].filter(Boolean).join(', ') || '—')}</td>
                <td>
                  <div class="row" style="gap:.25rem;flex-wrap:wrap">
                    <span class="tag grey">${esc(ROLE_LABEL[u.role] || u.role)}</span>
                    ${u.is_mentor ? `<span class="tag badge-expert">${icon('award')}${esc(u.mentor_scope || 'district')}</span>` : ''}
                  </div>
                  ${u.mentor_specialty ? `<div class="muted small">${esc(u.mentor_specialty)}</div>` : ''}
                </td>
                <td><div class="adm-row-actions">
                  <button type="button" class="btn secondary small" data-m-scope="district" data-u-id="${esc(u.id)}" data-u-name="${esc(u.name)}" title="Make District Mentor">Dist. Mentor</button>
                  <button type="button" class="btn secondary small" data-m-scope="panchayath" data-u-id="${esc(u.id)}" data-u-name="${esc(u.name)}" title="Make Panchayath Mentor">Panch. Mentor</button>
                  ${u.is_mentor ? `<button type="button" class="btn secondary small" data-m-off="${esc(u.id)}">Remove Mentor</button>` : ''}
                  ${!isSelf ? `<select class="adm-role-sel" data-u-role="${esc(u.id)}" aria-label="Role for ${esc(u.name)}">
                    ${[['user', 'User'], ['officer', 'Officer'], ['admin', 'Admin']].map(([rv, rl]) => `<option value="${rv}" ${u.role === rv || (rv === 'user' && ['farmer', 'consumer', 'vendor', 'mentor'].includes(u.role)) ? 'selected' : ''}>${rl}</option>`).join('')}
                  </select>
                  <button type="button" class="btn secondary small" data-u-susp="${esc(u.id)}" data-susp="${u.suspended ? '1' : '0'}">${u.suspended ? 'Unban' : 'Suspend'}</button>
                  <button type="button" class="btn danger small" data-u-del="${esc(u.id)}">Delete</button>` : '<span class="muted small">You</span>'}
                </div></td>
              </tr>`;
            }).join('')}
          </tbody>
        </table></div>` : '<div class="empty">No users match your filter.</div>';
      };

      pSel.addEventListener('change', loadUsers);
      $('#adm-urole').addEventListener('change', loadUsers);
      let uqt; $('#adm-uq').addEventListener('input', () => { clearTimeout(uqt); uqt = setTimeout(loadUsers, 220); });

      body.addEventListener('change', async (e) => {
        const sel = e.target.closest('[data-u-role]'); if (!sel) return;
        try {
          await api(`/admin/users/${encodeURIComponent(sel.dataset.uRole)}`, { method: 'PATCH', body: { role: sel.value } });
          toast(`Role updated to ${sel.value}`);
          loadUsers();
        } catch (err) { toast(err.message, true); loadUsers(); }
      });

      body.addEventListener('click', async (e) => {
        const mb = e.target.closest('[data-m-scope]');
        if (mb) {
          const scope = mb.dataset.mScope;
          openModal(`<h2>Assign ${scope === 'district' ? 'District' : 'Panchayath'} Mentor</h2>
            <p class="muted small">Promoting <b>${esc(mb.dataset.uName)}</b> to ${scope}-level Mentor.</p>
            <form class="form" id="mp-f">
              <div><label>Crop / Topic Specialty</label><input name="specialty" list="sp-list" placeholder="e.g. Paddy, Organic, Spices, Irrigation">
                <datalist id="sp-list"><option value="Paddy"><option value="Organic"><option value="Spices"><option value="Irrigation"><option value="Vegetables"><option value="Coconut"></datalist>
              </div>
              <button class="btn block" type="submit">Confirm Mentor</button>
            </form>`);
          onSubmit($('#mp-f'), async (fd) => {
            await api(`/admin/users/${encodeURIComponent(mb.dataset.uId)}`, { method: 'PATCH', body: { is_mentor: true, mentor_scope: scope, mentor_specialty: fd.specialty || '' } });
            closeModal();
            toast('Mentor assigned!');
            loadUsers();
          });
          return;
        }
        const mOff = e.target.closest('[data-m-off]');
        if (mOff) {
          try { await api(`/admin/users/${encodeURIComponent(mOff.dataset.mOff)}`, { method: 'PATCH', body: { is_mentor: false } }); toast('Mentor removed'); loadUsers(); }
          catch (err) { toast(err.message, true); }
          return;
        }
        const su = e.target.closest('[data-u-susp]');
        if (su) {
          const next = su.dataset.susp !== '1';
          try { await api(`/admin/users/${encodeURIComponent(su.dataset.uSusp)}`, { method: 'PATCH', body: { suspended: next } }); toast(next ? 'Account suspended' : 'Account reactivated'); loadUsers(); }
          catch (err) { toast(err.message, true); }
          return;
        }
        const dl = e.target.closest('[data-u-del]');
        if (dl && confirm('Permanently delete this user account?')) {
          try { await api(`/admin/users/${encodeURIComponent(dl.dataset.uDel)}`, { method: 'DELETE' }); toast('User deleted'); loadUsers(); }
          catch (err) { toast(err.message, true); }
        }
      });

      await loadUsers();
      return;
    }

    // ---------------- TAB 4: Content Moderation ----------------
    if (curTab === 'content') {
      let sub = 'stories';
      body.innerHTML = `<div class="card">
        <div class="row spread" style="gap:.6rem;flex-wrap:wrap;margin-bottom:.6rem">
          <h2 style="margin:0">Content Moderation</h2>
          <input id="adm-cq" type="search" placeholder="Search posts, videos, stories, comments…" style="max-width:300px">
        </div>
        <div class="seg" id="adm-csub">
          <button type="button" data-cs="stories" class="active">Stories &amp; Notices</button>
          <button type="button" data-cs="posts">Posts</button>
          <button type="button" data-cs="videos">Videos</button>
          <button type="button" data-cs="comments">Comments</button>
        </div>
      </div>
      <div class="card adm-table-card" id="adm-cbody"></div>`;

      const loadContent = async () => {
        const q = $('#adm-cq').value.trim();
        const data = await api('/admin/content' + (q ? `?q=${encodeURIComponent(q)}` : ''));
        const cb = $('#adm-cbody');
        if (sub === 'stories') {
          cb.innerHTML = data.stories.length ? `<div class="adm-table-wrap"><table class="adm-table">
            <thead><tr><th>Story / Notice</th><th>Scope &amp; Type</th><th>Pinned</th><th style="text-align:right">Actions</th></tr></thead>
            <tbody>${data.stories.map((n) => `<tr>
              <td><b>${esc(n.title)}</b><div class="muted small">${esc(String(n.body || '').slice(0, 110))}</div></td>
              <td class="small"><span class="tag grey">${esc(n.type)}</span> · ${esc(n.district)}</td>
              <td>${n.pinned ? '<span class="tag badge-official">Pinned</span>' : '<span class="muted small">No</span>'}</td>
              <td><div class="adm-row-actions">
                <button type="button" class="btn secondary small" data-pin-kind="story" data-pin-id="${esc(n.id)}" data-pin-next="${n.pinned ? '0' : '1'}">${n.pinned ? 'Unpin' : 'Pin to Top'}</button>
                <button type="button" class="btn danger small" data-del-kind="story" data-del-id="${esc(n.id)}">Remove</button>
              </div></td>
            </tr>`).join('')}</tbody>
          </table></div>` : '<div class="empty">No stories or notices found.</div>';
        } else if (sub === 'posts') {
          cb.innerHTML = data.posts.length ? `<div class="adm-table-wrap"><table class="adm-table">
            <thead><tr><th>Post</th><th>Author</th><th>Stats</th><th style="text-align:right">Actions</th></tr></thead>
            <tbody>${data.posts.map((p) => `<tr>
              <td>${p.pinned ? '<span class="tag badge-official">Pinned</span> ' : ''}<span class="tag grey">${esc(p.type)}</span><div class="small" style="margin-top:.2rem">${esc(String(p.text || '').slice(0, 120) || '(Media post)')}</div></td>
              <td class="small"><b>${esc(p.authorName)}</b><div class="muted">${esc(p.district || 'All')}</div></td>
              <td class="small">${p.likesCount} likes · ${p.commentsCount} cmts</td>
              <td><div class="adm-row-actions">
                <button type="button" class="btn secondary small" data-pin-kind="post" data-pin-id="${esc(p.id)}" data-pin-next="${p.pinned ? '0' : '1'}">${p.pinned ? 'Unpin' : 'Pin'}</button>
                <button type="button" class="btn danger small" data-del-kind="post" data-del-id="${esc(p.id)}">Delete</button>
              </div></td>
            </tr>`).join('')}</tbody>
          </table></div>` : '<div class="empty">No posts found.</div>';
        } else if (sub === 'videos') {
          cb.innerHTML = data.videos.length ? `<div class="adm-table-wrap"><table class="adm-table">
            <thead><tr><th>Video</th><th>Type / Category</th><th>Source</th><th style="text-align:right">Actions</th></tr></thead>
            <tbody>${data.videos.map((v) => `<tr>
              <td><b>${esc(v.title || v.videoId)}</b><div class="muted small">${esc(v.channelTitle || '')} · ${esc(v.videoId || v.id)}</div></td>
              <td class="small"><span class="tag grey">${esc(v.type || 'video')}</span> ${esc(v.category || '')}</td>
              <td class="small">${esc(v.source || 'user')}</td>
              <td><div class="adm-row-actions">
                <button type="button" class="btn danger small" data-del-kind="video" data-del-id="${esc(v.videoId || v.id)}">Remove</button>
              </div></td>
            </tr>`).join('')}</tbody>
          </table></div>` : '<div class="empty">No videos found.</div>';
        } else {
          cb.innerHTML = data.comments.length ? `<div class="adm-table-wrap"><table class="adm-table">
            <thead><tr><th>Comment</th><th>On Post</th><th>Date</th><th style="text-align:right">Actions</th></tr></thead>
            <tbody>${data.comments.map((c) => `<tr>
              <td><b>${esc(c.authorName)}</b><div class="small">${esc(c.text)}</div></td>
              <td class="muted small">${esc(c.postExcerpt)}…</td>
              <td class="muted small">${fmtTime(c.createdAt)}</td>
              <td><div class="adm-row-actions">
                <button type="button" class="btn danger small" data-del-kind="comment" data-del-id="${esc(c.id)}" data-del-post="${esc(c.postId)}">Delete</button>
              </div></td>
            </tr>`).join('')}</tbody>
          </table></div>` : '<div class="empty">No comments found.</div>';
        }
      };

      $('#adm-csub').addEventListener('click', (e) => {
        const b = e.target.closest('[data-cs]'); if (!b) return;
        sub = b.dataset.cs;
        [...$('#adm-csub').children].forEach((x) => x.classList.toggle('active', x === b));
        loadContent();
      });
      let cqt; $('#adm-cq').addEventListener('input', () => { clearTimeout(cqt); cqt = setTimeout(loadContent, 220); });
      body.addEventListener('click', async (e) => {
        const pb = e.target.closest('[data-pin-kind]');
        if (pb) {
          try {
            await api(`/admin/content/${pb.dataset.pinKind}/${encodeURIComponent(pb.dataset.pinId)}`, { method: 'PATCH', body: { pinned: pb.dataset.pinNext === '1' } });
            toast(pb.dataset.pinNext === '1' ? 'Pinned to top' : 'Unpinned');
            loadContent();
          } catch (err) { toast(err.message, true); }
          return;
        }
        const dbBtn = e.target.closest('[data-del-kind]');
        if (dbBtn && confirm(`Remove this ${dbBtn.dataset.delKind}?`)) {
          try {
            const qs = dbBtn.dataset.delPost ? `?postId=${encodeURIComponent(dbBtn.dataset.delPost)}` : '';
            await api(`/admin/content/${dbBtn.dataset.delKind}/${encodeURIComponent(dbBtn.dataset.delId)}${qs}`, { method: 'DELETE' });
            toast('Removed');
            loadContent();
          } catch (err) { toast(err.message, true); }
        }
      });
      await loadContent();
      return;
    }

    // ---------------- TAB 5: Marketplace & System Overview ----------------
    const [listings, orders, logs] = await Promise.all([
      api('/admin/listings'),
      api('/admin/orders'),
      api('/admin/audit-logs'),
    ]);
    body.innerHTML = `
      <div class="card adm-table-card">
        <div class="row spread" style="margin-bottom:.6rem"><h2 style="margin:0">Marketplace Listings (${listings.length})</h2></div>
        ${listings.length ? `<div class="adm-table-wrap"><table class="adm-table">
          <thead><tr><th>Listing</th><th>Seller</th><th>Price / Stock</th><th>Status</th><th style="text-align:right">Actions</th></tr></thead>
          <tbody>${listings.slice(0, 80).map((p) => `<tr>
            <td><b>${esc(p.name)}</b><div class="muted small">${esc(p.category)} · ${esc(p.district || '')}</div></td>
            <td class="small">${esc(p.farmerName || '—')}</td>
            <td class="small"><b>${money(p.price)}</b> / ${esc(p.unit)}<div class="muted">Stock: ${p.stock}</div></td>
            <td>${p.flagged ? '<span class="tag red">Flagged</span>' : p.active ? '<span class="tag">Active</span>' : '<span class="tag grey">Hidden</span>'}</td>
            <td><div class="adm-row-actions">
              <button type="button" class="btn secondary small" data-flag-l="${esc(p.id)}" data-flag-next="${p.flagged ? '0' : '1'}">${p.flagged ? 'Unflag' : 'Flag'}</button>
              <button type="button" class="btn danger small" data-del-l="${esc(p.id)}">Remove</button>
            </div></td>
          </tr>`).join('')}</tbody>
        </table></div>` : '<div class="empty">No listings yet.</div>'}
      </div>

      <div class="card adm-table-card">
        <h2 style="margin:0 0 .6rem">Recent Orders &amp; Payments (${orders.length})</h2>
        ${orders.length ? `<div class="adm-table-wrap"><table class="adm-table">
          <thead><tr><th>Order</th><th>Buyer → Seller</th><th>Amount / Mode</th><th>Status</th></tr></thead>
          <tbody>${orders.slice(0, 25).map((o) => `<tr>
            <td class="mono small">#${esc(String(o.id).slice(0, 8).toUpperCase())}<div class="muted">${fmtTime(o.createdAt)}</div></td>
            <td class="small">${esc(o.buyerName || 'Buyer')} → ${esc(o.farmerName || 'Seller')}</td>
            <td class="small"><b>${money(o.total)}</b><div class="muted">${esc(o.paymentMethod || 'escrow')}</div></td>
            <td><span class="tag grey">${esc(o.status)}</span></td>
          </tr>`).join('')}</tbody>
        </table></div>` : '<div class="empty">No orders placed yet.</div>'}
      </div>

      <div class="card adm-table-card">
        <h2 style="margin:0 0 .6rem">Admin Audit Log (${logs.length})</h2>
        ${logs.length ? `<div class="adm-table-wrap"><table class="adm-table">
          <thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Target</th></tr></thead>
          <tbody>${logs.slice(0, 40).map((a) => `<tr>
            <td class="small muted">${fmtTime(a.createdAt)}</td>
            <td class="small"><b>${esc(a.actorName)}</b><div class="muted">${esc(a.actorEmail)}</div></td>
            <td><span class="tag">${esc(a.action)}</span></td>
            <td class="small muted">${esc(a.targetTable)}${a.targetId ? ` · ${esc(a.targetId)}` : ''}</td>
          </tr>`).join('')}</tbody>
        </table></div>` : '<div class="empty">No admin actions recorded yet.</div>'}
      </div>`;

    body.addEventListener('click', async (e) => {
      const fb = e.target.closest('[data-flag-l]');
      if (fb) {
        const next = fb.dataset.flagNext === '1';
        try {
          await api(`/admin/listings/${encodeURIComponent(fb.dataset.flagL)}`, { method: 'PATCH', body: { flagged: next, flagReason: next ? 'Under review' : '' } });
          toast(next ? 'Listing flagged' : 'Flag removed');
          views.admin('marketplace');
        } catch (err) { toast(err.message, true); }
        return;
      }
      const dbL = e.target.closest('[data-del-l]');
      if (dbL && confirm('Permanently remove this marketplace listing?')) {
        try { await api(`/admin/listings/${encodeURIComponent(dbL.dataset.delL)}`, { method: 'DELETE' }); toast('Listing removed'); views.admin('marketplace'); }
        catch (err) { toast(err.message, true); }
      }
    });
  },
};

// ---------------- components ----------------
function renderFeaturedVideosManager(container) {
  if (!container) return;
  const list = state.settings.featuredVideos || [];
  container.innerHTML = `<div class="card">
    <div class="row spread" style="margin-bottom:.65rem">
      <div><h2 style="margin:0">Featured Agriculture Videos</h2><p class="muted small" style="margin:.15rem 0 0">Stored in src/store.js and displayed on Home &amp; Learn Hub.</p></div>
      <button type="button" class="btn small" id="mgr-add-vid">${icon('plus')}Add YouTube Video</button>
    </div>
    <div class="list">${list.length ? list.map((v) => `
      <div class="card item" style="padding:.7rem .85rem">
        <div class="row spread" style="flex-wrap:nowrap;gap:.75rem">
          <div style="min-width:0;flex:1">
            <div class="row" style="gap:.35rem"><span class="tag">${esc(v.topic || 'Agriculture')}</span>${v.channel ? `<span class="muted small">${esc(v.channel)}</span>` : ''}</div>
            <b style="display:block;margin-top:.2rem">${esc(v.title)}</b>
            <a class="small muted" href="${esc(v.youtubeUrl)}" target="_blank" rel="noopener noreferrer">${esc(v.youtubeUrl)}</a>
          </div>
          <button type="button" class="btn danger small" data-del-fvid="${esc(v.id)}">${icon('trash')}Remove</button>
        </div>
      </div>`).join('') : '<p class="muted small">No featured videos yet.</p>'}
    </div>
  </div>`;
  container.querySelector('#mgr-add-vid')?.addEventListener('click', () => addFeaturedVideoSheet(() => renderFeaturedVideosManager(container)));
  container.addEventListener('click', async (e) => {
    const del = e.target.closest('[data-del-fvid]');
    if (!del || !confirm('Remove this featured video?')) return;
    try {
      const r = await api(`/featured-videos/${encodeURIComponent(del.dataset.delFvid)}`, { method: 'DELETE' });
      state.settings.featuredVideos = r.featuredVideos;
      toast('Removed');
      renderFeaturedVideosManager(container);
    } catch (err) { toast(err.message, true); }
  });
}

async function workDirectoryView(container) {
  let district = '', subDistrict = '', skillType = '';
  const ds = state.meta.districts || [];
  const sds = state.meta.subDistricts || [];
  container.innerHTML = `
    <div class="search">${icon('search')}<input id="wq" type="search" placeholder="Search tractor crews, harvesters, spraying, labor…" aria-label="Search work supply"></div>
    <div class="filter-bar">
      <select id="wskill" aria-label="Work category"><option value="">All services</option>${WORK_SKILLS.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join('')}</select>
      <select id="wd" aria-label="District"><option value="">All districts</option>${ds.map((d) => `<option value="${esc(d)}">${esc(d)}</option>`).join('')}</select>
      <select id="wsd" aria-label="Sub-District"><option value="">All sub-districts</option>${sds.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join('')}</select>
    </div>
    <div id="wlist" class="list two-col section"></div>`;
  const list = container.querySelector('#wlist');
  const load = async () => {
    const q = container.querySelector('#wq').value;
    const rows = await api('/work?' + new URLSearchParams({ ...(district && { district }), ...(subDistrict && { subDistrict }), ...(skillType && { skillType }), ...(q && { q }) }));
    list.innerHTML = rows.length ? rows.map((w) => `
      <article class="card item">
        <div class="top"><div class="ico">${icon('work')}</div>
          <div class="main">
            <div class="row spread"><b${ml(w.title)}>${esc(w.title)}</b><span class="tag">${esc(w.skillType)}</span></div>
            <div class="price">${money(w.rate)} <small>/ ${esc(w.rateUnit)}</small> · <span class="muted small">${w.workersCount} worker${w.workersCount === 1 ? '' : 's'}</span></div>
            <div class="muted small">${icon('pin')} ${esc([w.place, w.subDistrict, w.district].filter(Boolean).join(', '))}</div>
            ${w.notes ? `<p class="small" style="margin:.3rem 0 0">${esc(w.notes)}</p>` : ''}
            <div class="small contact" style="margin-top:.35rem"><span>${esc(w.owner.name)}</span><a href="tel:${esc(w.phone)}">${icon('phone')}${esc(w.phone)}</a></div>
          </div></div>
        ${w.mine ? `<div class="actions"><button class="btn danger small" data-del-work="${w.id}">${icon('trash')}Remove</button></div>` : ''}
      </article>`).join('') : `<div class="empty card" style="grid-column:1/-1"><span class="big">${icon('work')}</span>No labor or work teams listed in this area yet.</div>`;
  };
  $('#add-work')?.addEventListener('click', () => {
    openModal(`<h2>Post Work / Labor Service</h2>
      <form class="form" id="wf">
        <div><label for="wt">Service / Team title</label><input id="wt" name="title" required maxlength="100" placeholder="e.g. 4-member paddy harvesting crew"></div>
        <div class="two">
          <div><label for="ws">Category</label><select id="ws" name="skillType">${WORK_SKILLS.map((s) => `<option>${esc(s)}</option>`).join('')}</select></div>
          <div><label for="wc">Workers count</label><input id="wc" name="workersCount" type="number" min="1" step="1" value="1" required></div>
        </div>
        <div class="two">
          <div><label for="wr">Rate (₹)</label><input id="wr" name="rate" type="number" min="1" step="1" required placeholder="850"></div>
          <div><label for="wu">Per</label><input id="wu" name="rateUnit" value="day" required maxlength="20" placeholder="day / acre / hour"></div>
        </div>
        <div class="two">
          <div><label for="wdin">District</label><input id="wdin" name="district" value="${esc(state.user?.district || '')}" required maxlength="60"></div>
          <div><label for="wsdin">Sub-District / Panchayat</label><input id="wsdin" name="subDistrict" value="${esc(state.user?.subDistrict || '')}" maxlength="80"></div>
        </div>
        <div class="two">
          <div><label for="wpl">Place</label><input id="wpl" name="place" value="${esc(state.user?.place || '')}" maxlength="100"></div>
          <div><label for="wph">Contact phone</label><input id="wph" name="phone" type="tel" required maxlength="20" placeholder="10-digit mobile"></div>
        </div>
        <div><label for="wn">Notes <span class="muted">(optional)</span></label><textarea id="wn" name="notes" maxlength="400" style="min-height:68px" placeholder="Tools included, availability days…"></textarea></div>
        <button class="btn block" type="submit">Publish work service</button>
      </form>`);
    onSubmit($('#wf'), async (d) => { await api('/work', { method: 'POST', body: d }); closeModal(); toast('Work listing published'); load(); });
  });
  let wt;
  container.querySelector('#wq').addEventListener('input', () => { clearTimeout(wt); wt = setTimeout(load, 250); });
  container.querySelector('#wskill').addEventListener('change', (e) => { skillType = e.target.value; load(); });
  container.querySelector('#wd').addEventListener('change', (e) => { district = e.target.value; load(); });
  container.querySelector('#wsd').addEventListener('change', (e) => { subDistrict = e.target.value; load(); });
  list.addEventListener('click', async (e) => {
    const del = e.target.closest('[data-del-work]');
    if (del && confirm('Remove this work listing?')) { await api(`/work/${del.dataset.delWork}`, { method: 'DELETE' }); toast('Removed'); load(); }
  });
  await load();
}

function txSummary(t) {
  const d = t.data || {};
  switch (t.type) {
    case 'FAUCET': return `Demo credit ${money(d.amount)}`;
    case 'PRODUCT_LISTED': return `<b>${esc(d.name)}</b> at ${money(d.price)}/${esc(d.unit)} · ${esc(d.farm)}`;
    case 'PRICE_UPDATED': return `New price ${money(d.price)}`;
    case 'HARVEST_DATE_UPDATED': return d.harvestDate ? `Harvest date set to ${esc(harvest(d.harvestDate)?.text.replace(/^Harvest(ed| due) /, '') || d.harvestDate)}` : 'Harvest date removed';
    case 'ORDER_PLACED': return `${money(d.total)} into escrow (wallet)`;
    case 'ORDER_PAID': return `${money(d.total)} paid via Razorpay, held in escrow`;
    case 'ORDER_SHIPPED': return 'Seller shipped the order';
    case 'ORDER_DELIVERED': return 'Buyer confirmed delivery · escrow released';
    case 'ORDER_REJECTED': return 'Order rejected · buyer refunded';
    case 'GENESIS': return 'Ledger created';
    default: return '';
  }
}

const CAT_PLACEHOLDER_META = {
  Fruits: { bg: '#e9f4e6', fg: '#1c6336', ico: 'leaf' },
  Vegetables: { bg: '#e6f2e8', fg: '#165a31', ico: 'farm' },
  Grains: { bg: '#f4f0e1', fg: '#7c5d10', ico: 'award' },
  Seeds: { bg: '#e2efe4', fg: '#124426', ico: 'seed' },
  'Agri-Rentals': { bg: '#e5eff4', fg: '#1b5169', ico: 'work' },
  Spices: { bg: '#f5ece4', fg: '#7a3e1d', ico: 'leaf' },
  Dairy: { bg: '#eaf1f6', fg: '#23516e', ico: 'shield' },
  Other: { bg: '#eef4ec', fg: '#2d8a4e', ico: 'market' },
};

function categoryPlaceholderVisual(p) {
  const m = CAT_PLACEHOLDER_META[p.category] || CAT_PLACEHOLDER_META.Other;
  return `<div class="prod-ph" style="background:${m.bg};color:${m.fg}" aria-hidden="true">
    <span class="prod-ph-ico">${icon(m.ico)}</span>
    <span class="prod-ph-lbl">${esc(p.category || 'Produce')}</span>
  </div>`;
}

function productCard(p) {
  const thumb = p.photos?.[0]
    ? `<img src="${esc(p.photos[0])}" alt="${esc(p.name)}" loading="lazy">`
    : categoryPlaceholderVisual(p);
  const badge = p.stock <= 0
    ? '<span class="tag red">Out of Stock</span>'
    : p.organic
      ? '<span class="tag">Organic</span>'
      : p.category === 'Seeds' || p.isSeedSeller
        ? '<span class="tag badge-expert">Seed Seller</span>'
        : p.stock <= 5
          ? '<span class="tag amber">Low Stock</span>'
          : p.category === 'Agri-Rentals'
            ? '<span class="tag blue">Rental</span>'
            : '<span class="tag">In Stock</span>';
  const isOwn = Boolean(state.user && state.user.id === p.farmerId);
  const loc = [p.subDistrict, p.district].filter(Boolean).join(', ');
  return `<article class="card product cat-${esc(p.category)}" data-product="${esc(p.id)}" role="button" tabindex="0" aria-label="${esc(p.name)}">
    <div class="thumb">${thumb}${badge}</div>
    <div class="body">
      <h3 class="prod-title"${ml(p.name)}>${esc(p.name)}</h3>
      <div class="farm"${ml(p.farmName || p.farmerName)}>${esc(p.farmName || p.farmerName)}${loc ? ` · ${esc(loc)}` : ''}</div>
      <div class="price currency">${money(p.price)} <small>/ ${esc(p.unit)}</small></div>
      ${harvest(p.harvestDate) ? `<div class="harv ${harvest(p.harvestDate).due ? 'due' : ''}" title="${esc(harvest(p.harvestDate).text)}">${icon('calendar')}${harvest(p.harvestDate, { short: true }).text}</div>` : ''}
      ${isOwn
        ? `<div class="prod-actions"><span class="muted small">Your listing · ${p.stock} ${esc(p.unit)} left</span></div>`
        : `<div class="prod-actions">
            <button type="button" class="btn-add-cart" data-quick-add="${esc(p.id)}" ${p.stock <= 0 ? 'disabled' : ''}>${icon('cart')}<span>Add</span></button>
            <button type="button" class="btn-buy-now" data-quick-buy="${esc(p.id)}" ${p.stock <= 0 ? 'disabled' : ''}>Buy Now</button>
          </div>`}
    </div>
  </article>`;
}

const cartStore = (() => {
  const KEY = 'root_cart_v1';
  const load = () => {
    try { const arr = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(arr) ? arr : []; }
    catch { return []; }
  };
  const save = (arr) => {
    try { localStorage.setItem(KEY, JSON.stringify(arr)); } catch { /* ignore */ }
    syncCartBadge();
  };
  return {
    get: load,
    count: () => load().reduce((n, it) => n + (Number(it.quantity) || 0), 0),
    subtotal: (arr = load()) => Math.round(arr.reduce((s, it) => s + (it.price * it.quantity), 0) * 100) / 100,
    deliveryFee: (sub) => (sub <= 0 ? 0 : sub >= 500 ? 0 : 40),
    add(p, qty = 1) {
      const items = load();
      const hit = items.find((x) => x.productId === p.id);
      if (hit) hit.quantity = Math.min(p.stock, Math.round((hit.quantity + qty) * 100) / 100);
      else items.push({
        productId: p.id, name: p.name, unit: p.unit, price: p.price, stock: p.stock,
        quantity: Math.min(p.stock, qty), photo: p.photos?.[0] || '',
        farmerId: p.farmerId, farmerName: p.farmName || p.farmerName,
      });
      save(items);
    },
    setQty(productId, qty) {
      const items = load();
      const hit = items.find((x) => x.productId === productId);
      if (!hit) return;
      if (qty <= 0) save(items.filter((x) => x.productId !== productId));
      else { hit.quantity = Math.min(hit.stock, qty); save(items); }
    },
    remove(productId) { save(load().filter((x) => x.productId !== productId)); },
    clear() { save([]); },
  };
})();

function syncCartBadge() {
  const badge = $('#cart-badge');
  if (!badge) return;
  const n = cartStore.count();
  badge.hidden = !n;
  badge.textContent = n > 99 ? '99+' : String(Math.round(n));
}

function openCartDrawer() {
  const render = () => {
    const items = cartStore.get();
    const sub = cartStore.subtotal(items);
    const fee = cartStore.deliveryFee(sub);
    const total = Math.round((sub + fee) * 100) / 100;
    openModal(`<h2>Shopping Cart (${items.length})</h2>
      ${items.length ? `
        <div class="cart-list" id="cart-list">
          ${items.map((it) => `
            <div class="cart-row" data-cid="${esc(it.productId)}">
              <div class="cart-thumb">${it.photo ? `<img src="${esc(it.photo)}" alt="">` : '🧺'}</div>
              <div class="cart-main">
                <b>${esc(it.name)}</b>
                <span class="muted small">${money(it.price)} / ${esc(it.unit)} · ${esc(it.farmerName)}</span>
                <div class="qty-stepper small">
                  <button type="button" data-cdec="${esc(it.productId)}" aria-label="Decrease">−</button>
                  <span>${it.quantity}</span>
                  <button type="button" data-cinc="${esc(it.productId)}" aria-label="Increase">+</button>
                </div>
              </div>
              <div class="cart-right">
                <b>${money(it.price * it.quantity)}</b>
                <button type="button" class="link small danger" data-crm="${esc(it.productId)}">Remove</button>
              </div>
            </div>`).join('')}
        </div>
        <div class="cart-totals">
          <div><span>Subtotal</span><b>${money(sub)}</b></div>
          <div><span>Delivery fee</span><b>${fee === 0 ? '<span class="ok">Free</span>' : money(fee)}</b></div>
          ${sub < 500 ? `<div class="muted small">Add ${money(500 - sub)} more for free delivery</div>` : ''}
          <div class="grand"><span>Total</span><b>${money(total)}</b></div>
        </div>
        <button type="button" class="btn block" id="cart-checkout-btn">Proceed to Checkout →</button>`
      : `<div class="empty"><span class="big">${icon('cart')}</span>Your cart is empty.<br><button type="button" class="btn secondary small section" data-close>Continue shopping</button></div>`}`);
    $('#cart-list')?.addEventListener('click', (e) => {
      const dec = e.target.closest('[data-cdec]');
      const inc = e.target.closest('[data-cinc]');
      const rm = e.target.closest('[data-crm]');
      if (dec) { const it = cartStore.get().find((x) => x.productId === dec.dataset.cdec); if (it) { cartStore.setQty(it.productId, it.quantity - 1); render(); } }
      if (inc) { const it = cartStore.get().find((x) => x.productId === inc.dataset.cinc); if (it) { cartStore.setQty(it.productId, it.quantity + 1); render(); } }
      if (rm) { cartStore.remove(rm.dataset.crm); render(); }
    });
    $('#cart-checkout-btn')?.addEventListener('click', () => openCheckoutModal(cartStore.get(), { fromCart: true }));
  };
  render();
}

function openCheckoutModal(items, { fromCart = false } = {}) {
  if (!state.user) return openSignInModal('Sign in to complete your order.');
  if (!items.length) return toast('Your cart is empty', true);
  const sub = cartStore.subtotal(items);
  const fee = cartStore.deliveryFee(sub);
  const total = Math.round((sub + fee) * 100) / 100;
  const u = state.user;
  const payOnlineLabel = online() ? 'Pay Online (Razorpay Test Mode / Escrow)' : 'Pay from Escrow Wallet';

  openModal(`<h2>Checkout</h2>
    <div class="cart-summary-mini">
      <span>${items.length} item${items.length === 1 ? '' : 's'} · Subtotal ${money(sub)} · Delivery ${fee === 0 ? 'Free' : money(fee)}</span>
      <b>${money(total)}</b>
    </div>
    <div id="co-err" class="cm-err" role="alert" hidden></div>
    <form class="form section" id="cof" novalidate>
      <div class="two">
        <div><label for="co-name">Full Name</label><input id="co-name" name="fullName" required value="${esc(u.name || '')}"></div>
        <div><label for="co-phone">Phone</label><input id="co-phone" name="phone" type="tel" required placeholder="10-digit mobile"></div>
      </div>
      <div><label for="co-addr">Delivery Address</label><textarea id="co-addr" name="deliveryAddress" required style="min-height:66px" placeholder="House name, road, landmark"></textarea></div>
      <div class="two">
        <div><label for="co-dist">District</label><select id="co-dist" name="district" required></select></div>
        <div><label for="co-sub">Sub-District / Block</label><select id="co-sub" name="subDistrict"></select></div>
      </div>
      <div>
        <label>Payment Option</label>
        <div class="pay-options">
          <label class="pay-opt"><input type="radio" name="paymentMethod" value="${online() ? 'online' : 'escrow'}" checked><span>${icon('shield')}<b>${payOnlineLabel}</b></span></label>
          <label class="pay-opt"><input type="radio" name="paymentMethod" value="cod"><span>${icon('truck')}<b>Cash on Delivery (COD)</b></span></label>
        </div>
      </div>
      <button class="btn block" type="submit">${icon('lock')}<span>Place Order · ${money(total)}</span></button>
    </form>`);
  window.bindDistrictPair?.($('#co-dist'), $('#co-sub'), {
    initialDistrict: u.district || '',
    initialSubDistrict: u.subDistrict || '',
    extraDistricts: state.meta.districts || [],
  });
  const f = $('#cof'), errEl = $('#co-err');
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    errEl.hidden = true;
    const fullName = f.fullName.value.trim();
    const phone = f.phone.value.trim();
    const deliveryAddress = f.deliveryAddress.value.trim();
    const district = f.district.value;
    const subDistrict = f.subDistrict.value;
    const paymentMethod = f.paymentMethod.value;
    if (!fullName || !phone || !deliveryAddress) {
      errEl.textContent = 'Please fill in your name, phone number, and delivery address.';
      errEl.hidden = false;
      return;
    }
    const btn = f.querySelector('[type=submit]');
    btn.disabled = true; btn.querySelector('span').textContent = 'Placing order…';
    try {
      // Group items by seller so each farmer receives their own tracked order & payment record
      const bySeller = new Map();
      for (const it of items) {
        const k = it.farmerId || 'default';
        if (!bySeller.has(k)) bySeller.set(k, []);
        bySeller.get(k).push(it);
      }
      const placed = [];
      let feeLeft = fee;
      for (const [, sellerItems] of bySeller.entries()) {
        const o = await api('/orders', {
          method: 'POST',
          body: {
            items: sellerItems.map((x) => ({ productId: x.productId, quantity: x.quantity })),
            fullName, phone, deliveryAddress, district, subDistrict,
            paymentMethod, deliveryFee: feeLeft,
          },
        });
        feeLeft = 0;
        placed.push(o);
      }
      if (fromCart) cartStore.clear();
      await refreshUser();
      if (placed.some((o) => o.checkout)) {
        closeModal();
        location.hash = '#/orders';
        await payOrder(placed.find((o) => o.checkout));
        return;
      }
      const first = placed[0];
      openModal(`<div class="order-confirm">
        <div class="oc-ico">${icon('check')}</div>
        <h2>Order Confirmed!</h2>
        <p class="muted small">Order ID${placed.length > 1 ? 's' : ''}: <b>${placed.map((o) => '#' + esc(o.id.slice(0, 8).toUpperCase())).join(', ')}</b></p>
        <div class="paybox row spread"><span>Total (${paymentMethod === 'cod' ? 'Cash on Delivery' : 'Escrow'})</span><b>${money(placed.reduce((s, o) => s + o.total, 0))}</b></div>
        <p class="muted small">Recorded on the blockchain ledger${first.txs?.[0] ? ` (block #${first.txs[0].block})` : ''}.</p>
        <div class="row section" style="gap:.5rem">
          <a class="btn block" href="#/orders" data-close>Track Order</a>
          <button type="button" class="btn secondary small" data-close>Close</button>
        </div>
      </div>`, { close: false });
    } catch (err) {
      errEl.textContent = err.message || 'Could not place order. Please try again.';
      errEl.hidden = false;
    } finally {
      btn.disabled = false; btn.querySelector('span').textContent = `Place Order · ${money(total)}`;
    }
  });
}

async function showProduct(id) {
  const [p, trace] = await Promise.all([api(`/products/${id}`), api(`/trace/${id}`)]);
  const listing = trace.find((t) => t.type === 'PRODUCT_LISTED');
  const sold = trace.filter((t) => t.type === 'ORDER_DELIVERED').length;
  const isOwn = Boolean(state.user && state.user.id === p.farmerId);
  let qty = 1;
  openModal(`
    <div class="pd-gallery">
      ${p.photos?.length ? `<img class="pd-hero-img" id="pd-hero-img" src="${esc(p.photos[0])}" alt="${esc(p.name)}">` : `<div class="pd-hero-ph">${categoryPlaceholderVisual(p)}</div>`}
      ${p.photos?.length > 1 ? `<div class="pd-thumbs">${p.photos.map((src, i) => `<button type="button" class="pd-thumb ${i === 0 ? 'active' : ''}" data-pd-src="${esc(src)}"><img src="${esc(src)}" alt=""></button>`).join('')}</div>` : ''}
    </div>
    <div class="row" style="gap:.35rem;margin-top:.65rem;flex-wrap:wrap">
      <span class="tag grey">${esc(p.category)}</span>
      ${p.organic ? '<span class="tag">Organic / Verified</span>' : ''}
      ${p.isSeedSeller ? '<span class="tag badge-expert">Seed Sellers Corner</span>' : ''}
      ${sold ? `<span class="tag grey">${sold} delivered</span>` : ''}
    </div>
    <h2 style="margin:.45rem 0 .25rem"${ml(p.name)}>${esc(p.name)}</h2>
    <div class="row spread" style="align-items:baseline">
      <span class="price" style="font-size:1.45rem">${money(p.price)} <small>/ ${esc(p.unit)}</small></span>
      <span class="small ${p.stock > 0 ? 'ok' : 'bad'}"><b>${p.stock}</b> ${esc(p.unit)} in stock</span>
    </div>
    <div class="pd-seller card section">
      <div>
        <a class="who" href="#/farmer/${esc(p.farmerId)}" data-close${ml(p.farmName || p.farmerName)}>${esc(p.farmName || p.farmerName)}</a>
        <div class="muted small">${icon('pin')}${esc([p.subDistrict, p.district].filter(Boolean).join(', '))}</div>
      </div>
      ${!isOwn ? `<button type="button" class="btn secondary small" id="pd-chat-seller">${icon('message')}Chat with Seller</button>` : ''}
    </div>
    ${p.description ? `<p class="section">${esc(p.description)}</p>` : ''}
    ${p.youtubeUrl ? `<div class="section">${youtubeCard(p.youtubeUrl, p.name)}</div>` : ''}
    ${listing ? `<details class="section"><summary class="small">${icon('ledger')}<b>Verified on blockchain</b> · block #${listing.block}</summary>
      <div class="small muted" style="margin-top:.4rem">Listed by seller wallet <span class="mono">${esc(short(listing.from, 18))}</span>. Signature verified. ${trace.length} ledger event(s). <a href="#/ledger" data-close>View ledger</a></div></details>` : ''}
    ${isOwn ? `<div class="muted small section">This is your own listing. Manage stock &amp; price inside <a href="#/hub" data-close>Seller &amp; Work Hub</a>.</div>`
      : p.stock <= 0 ? '<div class="empty section">Currently out of stock.</div>'
      : `<div class="pd-buy-bar section">
          <div class="qty-stepper" aria-label="Quantity">
            <button type="button" id="pd-dec" aria-label="Decrease quantity">−</button>
            <span id="pd-qty">1</span>
            <button type="button" id="pd-inc" aria-label="Increase quantity">+</button>
          </div>
          <div class="row" style="flex:1;gap:.45rem">
            <button type="button" class="btn secondary" style="flex:1" id="pd-add-cart">${icon('cart')}Add to Cart</button>
            <button type="button" class="btn" style="flex:1" id="pd-buy-now">Buy Now</button>
          </div>
        </div>`}`);

  bindYouTubePlayers($('#modal-body'));
  $('#modal-body').querySelectorAll('[data-pd-src]').forEach((btn) => {
    btn.addEventListener('click', () => {
      $('#pd-hero-img').src = btn.dataset.pdSrc;
      $('#modal-body').querySelectorAll('.pd-thumb').forEach((x) => x.classList.toggle('active', x === btn));
    });
  });
  $('#pd-chat-seller')?.addEventListener('click', async () => {
    if (!state.user) return openAuthModal({ authTab: 'login', notice: 'Sign in to chat with this seller.' });
    try {
      await api('/community/conversations', { method: 'POST', body: { userId: p.farmerId } });
      closeModal();
      location.hash = '#/community/chats';
    } catch (err) {
      if (/follow/i.test(err.message)) {
        try {
          const res = await api('/community/follow', { method: 'POST', body: { targetUserId: p.farmerId } });
          if (res.status === 'accepted' && res.conversation) {
            closeModal();
            location.hash = '#/community/chats';
          } else {
            toast('Follow request sent to seller! Chat unlocks once they accept.');
            const btn = $('#pd-chat-seller');
            if (btn) { btn.disabled = true; btn.textContent = 'Request Sent'; }
          }
        } catch (e2) { toast(e2.message, true); }
      } else {
        toast(err.message, true);
      }
    }
  });
  const syncQty = () => { const el = $('#pd-qty'); if (el) el.textContent = String(qty); };
  $('#pd-dec')?.addEventListener('click', () => { qty = Math.max(1, qty - 1); syncQty(); });
  $('#pd-inc')?.addEventListener('click', () => { qty = Math.min(p.stock, qty + 1); syncQty(); });
  $('#pd-add-cart')?.addEventListener('click', () => {
    cartStore.add(p, qty);
    toast(`Added ${qty} ${p.unit} of ${p.name} to cart`);
    closeModal();
  });
  $('#pd-buy-now')?.addEventListener('click', () => {
    openCheckoutModal([{
      productId: p.id, name: p.name, unit: p.unit, price: p.price, stock: p.stock,
      quantity: qty, photo: p.photos?.[0] || '', farmerId: p.farmerId, farmerName: p.farmName || p.farmerName,
    }], { fromCart: false });
  });
}

async function payOrder(o) {
  await loadScript('https://checkout.razorpay.com/v1/checkout.js');
  const opts = o.checkout || {
    key: state.meta.payments.keyId, order_id: o.rzpOrderId, amount: Math.round(o.total * 100), currency: 'INR',
    name: 'root', description: `${o.productName} × ${o.quantity} ${o.unit}`,
    prefill: { name: state.user.name, email: state.user.email, contact: o.phone },
  };
  return new Promise((resolve) => {
    const rzp = new window.Razorpay({
      ...opts,
      theme: { color: '#124426' },
      handler: async (resp) => {
        try {
          await api(`/orders/${o.id}/pay`, { method: 'POST', body: resp });
          toast('Payment successful. Held in escrow until delivery.');
        } catch (err) {
          toast(err.message + '. If money was deducted it will be confirmed automatically.', true);
        }
        route(); resolve();
      },
      modal: { ondismiss: () => { toast('Payment not completed. You can pay later from Orders.'); route(); resolve(); } },
    });
    rzp.on('payment.failed', (r) => toast(r.error?.description || 'Payment failed', true));
    rzp.open();
  });
}

function orderItem(o, role) {
  const stepMap = { PENDING_PAYMENT: 0, PENDING: 1, PLACED: 1, CONFIRMED: 2, PACKED: 3, SHIPPED: 4, DELIVERED: 5 };
  const labelMap = {
    PENDING_PAYMENT: ['Awaiting Payment', 'amber'],
    PENDING: ['Pending', 'amber'],
    PLACED: ['Pending', 'amber'],
    CONFIRMED: ['Confirmed', 'blue'],
    PACKED: ['Packed', 'blue'],
    SHIPPED: ['Shipped', 'blue'],
    DELIVERED: ['Delivered', ''],
    REJECTED: ['Rejected', 'grey'],
    CANCELLED: ['Cancelled', 'grey'],
  };
  const [label, color] = labelMap[o.status] || [o.status, 'grey'];
  const step = stepMap[o.status] ?? 0;
  let actions = '';
  if (role === 'farmer') {
    if (['PLACED', 'PENDING'].includes(o.status)) {
      actions = `<button class="btn small" data-next-status="CONFIRMED" data-order="${o.id}">${icon('check')}Accept Order</button><button class="btn danger small" data-next-status="REJECTED" data-order="${o.id}">${icon('x')}Reject</button>`;
    } else if (o.status === 'CONFIRMED') {
      actions = `<button class="btn small" data-next-status="PACKED" data-order="${o.id}">Mark Packed</button>`;
    } else if (o.status === 'PACKED') {
      actions = `<button class="btn small" data-next-status="SHIPPED" data-order="${o.id}">${icon('truck')}Mark Shipped</button>`;
    } else if (o.status === 'SHIPPED') {
      actions = `<button class="btn small" data-next-status="DELIVERED" data-order="${o.id}">${icon('check')}Mark Delivered</button>`;
    }
  } else if (role === 'consumer') {
    if (o.status === 'SHIPPED') actions = `<button class="btn small" data-action="confirm-delivery" data-order="${o.id}">${icon('check')}Confirm Delivery</button>`;
    if (o.status === 'PENDING_PAYMENT') actions = `<button class="btn small" data-action="pay" data-order="${o.id}">Pay ${money(o.total)}</button><button class="btn secondary small" data-action="cancel" data-order="${o.id}">Cancel</button>`;
  }
  const payBadge = o.paymentMethod === 'COD' ? 'COD' : (o.payment?.status === 'RELEASED' ? 'Escrow Released' : 'Paid via Escrow');
  const stageNames = ['Pending', 'Confirmed', 'Packed', 'Shipped', 'Delivered'];
  return `<div class="card item order-card">
    <div class="top"><div class="ico">${icon('orders')}</div><div class="main">
      <div class="row spread"><b>${esc(o.productName)}</b><span class="tag ${color}">${label}</span></div>
      <div class="muted small">#${esc(o.id.slice(0, 6).toUpperCase())} · ${money(o.total)} · ${esc(payBadge)} · ${esc(role === 'farmer' ? o.buyerName : o.farmerName)}</div>
      <div class="muted small">${when(o.createdAt)}${(o.items || []).length > 1 ? ` · ${o.items.length} items` : ` · ${o.quantity} ${esc(o.unit)}`}</div>
      ${role === 'farmer' ? `<div class="small contact"><span>${icon('pin')}${esc(o.deliveryAddress)}</span>${o.phone ? `<a href="tel:${esc(o.phone)}">${icon('phone')}${esc(o.phone)}</a>` : ''}</div>` : ''}
      ${step > 0 ? `<div class="order-stepper" aria-label="Order progress">${stageNames.map((nm, idx) => `<span class="${step >= idx + 1 ? 'done' : ''}"><i></i>${nm}</span>`).join('')}</div>` : ''}
    </div></div>
    ${actions ? `<div class="actions">${actions}</div>` : ''}</div>`;
}

async function orderAction(orderId, action) {
  const confirmText = { reject: 'Reject this order and refund the buyer?', deliver: 'Confirm you received this order? Payment will be released to the seller.', cancel: 'Cancel this unpaid order?' }[action];
  if (confirmText && !confirm(confirmText)) return;
  await api(`/orders/${orderId}/${action}`, { method: 'POST' });
  toast({ ship: 'Marked as shipped', reject: 'Order rejected, buyer refunded', deliver: 'Thanks! Payment released to the seller', cancel: 'Order cancelled' }[action]);
  await refreshUser(); route();
}

function productForm(p = {}) {
  const edit = Boolean(p.id);
  const cats = ['Fruits', 'Vegetables', 'Grains', 'Seeds', 'Agri-Rentals', 'Spices', 'Dairy', 'Other'];
  const units = ['kg', 'packet', 'day', 'acre', 'piece', 'litre', 'bunch'];
  const curUnit = p.unit || 'kg';
  return `<form class="form" id="pf">
    <div><label>Title / Product name</label><input name="name" required maxlength="80" value="${esc(p.name || '')}" placeholder="e.g. Uma Paddy Seeds or Nendran Banana"></div>
    <div class="two">
      <div><label>Category</label><select name="category">${cats.map((c) => `<option value="${c}" ${c === p.category ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
      <div><label>Unit</label><select name="unit">${[...new Set([curUnit, ...units])].map((u) => `<option value="${esc(u)}" ${u === curUnit ? 'selected' : ''}>${esc(u)}</option>`).join('')}</select></div>
    </div>
    <div class="two">
      <div><label>Price (₹ per unit)</label><input name="price" type="number" inputmode="decimal" min="0.01" step="0.01" required value="${p.price ?? ''}"></div>
      <div><label>Available Stock</label><input name="stock" type="number" inputmode="decimal" min="0" step="any" required value="${p.stock ?? ''}"></div>
    </div>
    <div class="two">
      <div><label for="pf-dist">District</label><select id="pf-dist" name="district" required></select></div>
      <div><label for="pf-sub">Sub-District / Block</label><select id="pf-sub" name="subDistrict"></select></div>
    </div>
    <div><label>Description <span class="muted">(optional)</span></label><textarea name="description" maxlength="600" style="min-height:70px" placeholder="Quality, harvest notes, pickup details…">${esc(p.description || '')}</textarea></div>
    <div><label>Paste Image URL <span class="muted">(optional)</span></label><input name="imageUrl" type="url" placeholder="https://example.com/product.jpg" value="${esc(p.photos?.[0]?.startsWith('http') ? p.photos[0] : '')}"></div>
    ${pickerHtml(4, 'Upload Product Photos')}
    ${harvestInput(p.harvestDate || '')}
    <label class="check"><input type="checkbox" name="organic" ${p.organic ? 'checked' : ''}> Organic / Certified</label>
    <button class="btn block" type="submit">${edit ? 'Save changes' : 'Add Product to Marketplace'}</button></form>`;
}

function addProductModal(onDone) {
  openModal('<h2>Add Product</h2><p class="muted small">List produce, grains, seeds, or agri-rentals on the root Marketplace.</p>' + productForm());
  const f = $('#pf');
  window.bindDistrictPair?.($('#pf-dist'), $('#pf-sub'), {
    initialDistrict: state.user?.district || '',
    initialSubDistrict: state.user?.subDistrict || '',
    extraDistricts: state.meta.districts || [],
  });
  const picker = photoPicker(f.querySelector('.picker'), { max: 4 });
  onSubmit(f, async (d) => {
    const up = picker.count() ? await picker.upload() : { photos: [] };
    await api('/listings', { method: 'POST', body: { ...d, photos: up.photos } });
    closeModal(); toast('Product added to Marketplace');
    if (onDone) onDone(); else route();
  });
}

function editProductModal(p) {
  openModal(`<h2>Edit ${esc(p.name)}</h2>` + productForm(p));
  const f = $('#pf');
  window.bindDistrictPair?.($('#pf-dist'), $('#pf-sub'), {
    initialDistrict: p.district || state.user?.district || '',
    initialSubDistrict: p.subDistrict || state.user?.subDistrict || '',
    extraDistricts: state.meta.districts || [],
  });
  const picker = photoPicker(f.querySelector('.picker'), { max: 4 });
  onSubmit(f, async (d) => {
    const up = picker.count() ? await picker.upload() : { photos: [] };
    await api(`/listings/${p.id}`, { method: 'PUT', body: { ...d, photos: up.photos } });
    closeModal(); toast('Product updated'); route();
  });
}

function requireRole(...roles) {
  if (!state.user) { location.hash = '#/login'; return false; }
  if (!roles.includes(state.user.role)) { view.innerHTML = `<div class="empty card">This page is for ${roles.join(' / ')} accounts.</div>`; return false; }
  return true;
}

function authShellHtml(activeTab, bodyHtml) {
  return `<div class="auth-shell"><div class="auth-split">
    <aside class="auth-brand" aria-label="About root">
      <div>
        <img src="/root-logo.png" alt="root" class="auth-logo">
        <h2>root</h2>
        <p class="auth-tag">FARMER &amp; KRISHI BHAVAN NETWORK</p>
        <p class="auth-desc section">Official district advisories, direct farm-to-buyer escrow, and Kerala’s agricultural community in one trusted place.</p>
      </div>
      <div class="auth-highlights">
        <div class="auth-hl">${icon('office')}<div><b>Verified Krishi Bhavan Alerts</b><span>District subsidies, weather notices &amp; free camps</span></div></div>
        <div class="auth-hl">${icon('shield')}<div><b>Escrow-Protected Marketplace</b><span>Transparent blockchain provenance &amp; safe payouts</span></div></div>
        <div class="auth-hl">${icon('users')}<div><b>Local Crop &amp; Mentor Network</b><span>Connect with farmers &amp; experts across 14 districts</span></div></div>
      </div>
    </aside>
    <div class="auth-card">
      <nav class="auth-tabs" aria-label="Authentication mode">
        <a href="#/login" class="${activeTab === 'login' ? 'active' : ''}" ${activeTab === 'login' ? 'aria-current="page"' : ''}>Login</a>
        <a href="#/register" class="${activeTab === 'register' ? 'active' : ''}" ${activeTab === 'register' ? 'aria-current="page"' : ''}>Sign Up</a>
      </nav>
      ${bodyHtml}
    </div>
  </div></div>`;
}

function demoAccountsCardHtml() {
  const accounts = [
    ['farmer@demo.in', 'Public User / Farmer', 'demo1234', 'Buy, sell, post & chat'],
    ['officer@demo.in', 'Krishi Bhavan Officer', 'demo1234', 'Scoped Panchayath portal'],
    ['suryaputhran2006@gmail.com', 'Developer / Admin', 'test123', 'Full Admin Control Panel'],
  ];
  return `<details class="auth-demo">
    <summary><span>${icon('key')} Demo Accounts</span>${icon('chevron')}</summary>
    <div class="auth-demo-body">
      <p class="muted small" style="margin:0">Tap an account tier to sign in for testing:</p>
      <div class="demo-mini-grid">
        ${accounts.map(([email, label, pw, sub]) => `<button type="button" class="demo-chip" data-quick-demo="${email}" data-quick-pw="${pw}"><b>${label}</b><span>${sub}</span></button>`).join('')}
      </div>
    </div>
  </details>`;
}

function bindDemoQuickButtons(root, alertFn) {
  root.querySelectorAll('[data-quick-demo]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      alertFn('Signing into account…', 'info');
      try {
        const res = await api('/login', { method: 'POST', body: { email: btn.dataset.quickDemo, password: btn.dataset.quickPw || 'demo1234' } });
        await authDone(res, { remember: true });
      } catch (err) {
        btn.disabled = false;
        alertFn(err.message === 'Wrong email or password' ? 'Demo account not seeded yet — run npm run seed or register it manually.' : err.message, 'error');
      }
    });
  });
}

function bindPasswordToggles(root) {
  root.querySelectorAll('[data-pw-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = root.querySelector('#' + btn.dataset.pwToggle);
      if (!input) return;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.innerHTML = icon(show ? 'hide' : 'show');
      btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    });
  });
}

function bindGeoButton(btn, dSel, sSel, alertFn) {
  if (!btn || !window.detectKeralaLocation) return;
  btn.addEventListener('click', async () => {
    const orig = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `${icon('clock')}Locating…`;
    try {
      const loc = await window.detectKeralaLocation();
      if (loc.district) {
        dSel.value = loc.district;
        window.populateSubDistricts(sSel, loc.district, { selected: loc.subDistrict || '' });
        alertFn(
          loc.subDistrict
            ? `Location detected: ${loc.subDistrict}, ${loc.district}.`
            : `Nearest district selected: ${loc.district}. Please confirm your sub-district.`,
          'success'
        );
      }
    } catch (err) {
      alertFn(err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.innerHTML = orig;
    }
  });
}

function showAuthAlert(msg, kind = 'error') {
  const el = $('#auth-alert');
  if (!el) return;
  el.hidden = false;
  el.className = `auth-alert ${kind}`;
  el.innerHTML = `${icon(kind === 'success' ? 'check' : kind === 'info' ? 'shield' : 'alert')}<span>${esc(msg)}</span>`;
}
function clearAuthErrors(form) {
  const al = $('#auth-alert');
  if (al) al.hidden = true;
  form.querySelectorAll('.field.invalid').forEach((f) => f.classList.remove('invalid'));
  form.querySelectorAll('[data-err]').forEach((e) => (e.textContent = ''));
}
function setFieldError(name, msg) {
  const field = document.querySelector(`.field[data-field="${name}"]`);
  const err = document.querySelector(`[data-err="${name}"]`);
  if (field) field.classList.add('invalid');
  if (err) err.textContent = msg;
}
function setAuthBusy(busy, label) {
  const btn = $('#auth-submit');
  if (!btn) return;
  btn.disabled = busy;
  btn.innerHTML = busy ? `<span class="btn-spin" aria-hidden="true"></span><span>${esc(label)}</span>` : `<span class="btn-lbl">${esc(label)}</span>`;
}

function openForgotPasswordModal(prefill = '') {
  openModal(`<h2>Reset your password</h2>
    <p class="muted small">Enter the email registered with your <b>root</b> account. Password reset via OTP/email is coming soon — for now, contact your local Krishi Bhavan coordinator or platform admin to verify and reset access.</p>
    <div id="fp-msg" class="auth-alert info" hidden></div>
    <form class="form section" id="fp-form">
      <div class="field">
        <label for="fp-email">Registered email</label>
        <div class="field-wrap"><span class="fi">${icon('mail')}</span><input id="fp-email" name="email" type="email" required value="${esc(prefill)}" placeholder="you@example.com"></div>
      </div>
      <button class="btn block" type="submit">Request reset guidance</button>
    </form>`);
  $('#fp-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const em = $('#fp-email').value.trim();
    const msg = $('#fp-msg');
    msg.hidden = false;
    msg.className = 'auth-alert success';
    msg.innerHTML = `${icon('check')}<span>Reset request noted for <b>${esc(em)}</b>. Please reach out to your Krishi Bhavan office or admin (demo password is <b>demo1234</b>).</span>`;
  });
}

async function authDone({ token, accessToken, refreshToken, user }, { remember = true } = {}) {
  const activeToken = accessToken || token;
  state.token = activeToken;
  if (remember) {
    localStorage.setItem('token', activeToken);
    if (refreshToken) localStorage.setItem('refreshToken', refreshToken);
    sessionStorage.removeItem('token');
    if (user) localStorage.setItem('user', JSON.stringify(user));
  } else {
    sessionStorage.setItem('token', activeToken);
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
  }
  await refreshUser();
  if (state.user && activeToken) upsertSavedAccount(state.user, activeToken, refreshToken || '');
  try { state.meta = await api('/meta'); } catch {}
  toast(`Welcome, ${state.user.name}`);
  location.hash = { farmer: '#/feeds', consumer: '#/market', officer: '#/inbox', vendor: '#/hub', mentor: '#/community', admin: '#/admin', developer: '#/admin' }[state.user.role] || '#/feeds';
}

// ---------------- PWA ----------------
function promptInstall() {
  if (!state.installEvent) return;
  state.installEvent.prompt();
  state.installEvent.userChoice.finally(() => { state.installEvent = null; $('#install').hidden = true; renderChrome(); });
}
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  state.installEvent = e;
  $('#install').hidden = false;
  renderChrome();
});
$('#install').addEventListener('click', promptInstall);
let feedSearchTimer;
const syncFeedSearch = (val, { immediate = false, navigate = false } = {}) => {
  state.feedQuery = val;
  const sq = $('#sidebar-q'), mq = $('#mobile-q');
  if (sq && sq.value !== val) sq.value = val;
  if (mq && mq.value !== val) mq.value = val;
  const seg = location.hash.replace(/^#\/?/, '').split('/')[0] || 'feeds';
  if (seg !== 'feeds') {
    if (navigate || val.trim()) location.hash = '#/feeds';
    return;
  }
  clearTimeout(feedSearchTimer);
  if (immediate) { if (val.trim()) trackInteraction('search', { q: val.trim() }); state.onFeedSearch?.(val); }
  else feedSearchTimer = setTimeout(() => { if (val.trim()) trackInteraction('search', { q: val.trim() }); state.onFeedSearch?.(val); }, 220);
};
for (const sel of ['#sidebar-q', '#mobile-q']) {
  const el = $(sel);
  if (!el) continue;
  el.addEventListener('input', (e) => syncFeedSearch(e.target.value));
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); syncFeedSearch(e.target.value, { immediate: true, navigate: true }); }
  });
}
$('#top-search-btn')?.addEventListener('click', () => {
  const bar = $('#mobile-search-bar');
  const btn = $('#top-search-btn');
  if (!bar) return;
  const open = bar.hidden;
  bar.hidden = !open;
  btn?.setAttribute('aria-expanded', String(open));
  if (open) $('#mobile-q')?.focus();
});
$('#top-create-btn')?.addEventListener('click', () => composeSheet(() => {
  const seg = location.hash.replace(/^#\/?/, '').split('/')[0] || 'feeds';
  if (['feeds', 'account', 'farmer'].includes(seg)) route();
}));
const syncOnline = () => ($('#offline').hidden = navigator.onLine);
window.addEventListener('online', syncOnline);
window.addEventListener('offline', syncOnline);
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));

// ---------------- router ----------------
let routing = null, rerun = false;
function route() {
  if (routing) { rerun = true; return routing; }
  routing = (async () => {
    do {
      rerun = false;
      await Promise.race([renderRoute(), new Promise((r) => setTimeout(r, 10000))]);
    } while (rerun);
  })().finally(() => { routing = null; });
  return routing;
}

async function renderRoute() {
  videoController.deactivateCurrent();
  const rawHash = location.hash.replace(/^#/, '');
  const [pathPart, qsPart = ''] = rawHash.split('?');
  const parts = pathPart.replace(/^\//, '').split('/');
  const name = parts[0] || 'feeds';
  const arg = parts[1];
  const hashQuery = new URLSearchParams(qsPart);
  const fn = views[name] || views.feeds;
  state.cleanups.splice(0).forEach((f) => f());
  const fresh = view.cloneNode(false);
  view.replaceWith(fresh);
  view = fresh;
  closeModal();
  renderChrome();
  renderRightRail(name === 'feeds' && !arg);
  document.body.classList.toggle('community-chat-mode', name === 'community' && (!arg || ['chats', 'requests', 'farmers'].includes(arg)));
  window.scrollTo(0, 0);
  try { await fn(arg && decodeURIComponent(arg), hashQuery); } catch (e) { view.innerHTML = `<div class="empty card">${esc(e.message)}</div>`; }
  if (['user', 'farmer', 'mentor', 'officer'].includes(state.user?.role)) refreshCommunity().then(renderChrome);
}

window.addEventListener('hashchange', route);
(async () => {
  syncOnline();
  try { state.meta = await api('/meta'); } catch { /* offline: defaults */ }
  try {
    const locs = await api('/locations');
    window.setDynamicLocations?.(locs.map);
  } catch { /* offline: defaults */ }
  try { state.settings = { ...state.settings, ...(await api('/settings')) }; } catch { /* offline: defaults */ }
  applySettings();
  await refreshUser();
  route();
})();
