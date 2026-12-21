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
  reels: '<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><path d="M3.5 9h17"/><path d="m8.5 3.5 2.5 5.5"/><path d="m14.5 3.5 2.5 5.5"/><path d="M10.2 12.2v5.4l4.8-2.7z" fill="currentColor" stroke="none"/>',
  play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>',
  pause: '<rect x="7" y="5" width="3.5" height="14" rx="1" fill="currentColor" stroke="none"/><rect x="13.5" y="5" width="3.5" height="14" rx="1" fill="currentColor" stroke="none"/>',
  volumeOn: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.2a9.5 9.5 0 0 1 0 13.6"/>',
  volumeOff: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16.5 9.5 5 5"/><path d="m21.5 9.5-5 5"/>',
  work: '<rect x="3.5" y="7" width="17" height="13" rx="2"/><path d="M8.5 7V5a1.5 1.5 0 0 1 1.5-1.5h4A1.5 1.5 0 0 1 15.5 5v2"/><path d="M3.5 12.5h17"/>',
  market: '<path d="M5.5 8h13l-1 12h-11z"/><path d="M9 8V7a3 3 0 0 1 6 0v1"/>',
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
const money = (n) => (online() ? '₹' : '₳') + ' ' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });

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
  if (res.status === 401 && state.token && path !== '/login') logout(false);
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

function openModal(html, { close = true } = {}) {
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

async function refreshUser() {
  if (!state.token) { state.user = null; return; }
  try {
    state.user = await api('/me');
    const store = localStorage.getItem('token') ? localStorage : sessionStorage;
    store.setItem('user', JSON.stringify(state.user));
    state.unread = ['farmer', 'mentor', 'vendor'].includes(state.user.role) ? (await api('/notices')).unread : 0;
    await refreshCommunity();
  } catch {
    try { state.user = state.token ? JSON.parse(localStorage.getItem('user')) : null; } catch { state.user = null; }
  }
}

async function refreshCommunity() {
  if (!['farmer', 'mentor', 'officer'].includes(state.user?.role)) { state.community = { unread: 0, pending: 0, attention: 0 }; return; }
  try { state.community = await api('/community/summary'); } catch { /* keep last */ }
}

function logout(redirect = true) {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  sessionStorage.removeItem('token');
  sessionStorage.removeItem('user');
  state.token = null; state.user = null; state.unread = 0;
  if (redirect) location.hash = '#/feeds';
  renderChrome();
}

// ---------------- chrome (sidebar on desktop + topbar & bottom tabs on mobile) ----------------
function mobileNavItems() {
  const u = state.user;
  const items = [
    ['feeds', 'feed', 'Home'],
    ['reels', 'reels', 'Reels'],
    ['market', 'market', 'Market'],
    ['community', 'forum', 'Community', state.community.attention || 0],
    u ? ['account', 'account', 'Profile'] : ['login', 'account', 'Sign in'],
  ];
  return items;
}

function desktopNavItems() {
  const u = state.user;
  const items = [
    ['feeds', 'feed', 'Home / Feed'],
    ['reels', 'reels', 'Reels'],
    ['market', 'market', 'Marketplace'],
    ['community', 'forum', 'Community', state.community.attention || 0],
    ['knowledge', 'knowledge', 'Learn Hub'],
    ['__create', 'create', 'Create Post', 0, 'nav-create'],
  ];
  if (u?.role === 'officer') items.push(['inbox', 'office', 'Krishi Bhavan Dashboard', state.unread]);
  else if (['farmer', 'mentor', 'vendor'].includes(u?.role)) items.push(['inbox', 'bell', 'Notifications', state.unread]);
  if (['farmer', 'vendor'].includes(u?.role)) items.push(['hub', 'work', 'Seller & Work Hub']);
  if (u?.role === 'consumer') items.push(['orders', 'orders', 'My Orders']);
  if (u?.role === 'developer') items.push(['developer', 'code', 'Developer Panel']);
  items.push([u ? 'account' : 'login', 'account', u ? 'Profile / Switch Role' : 'Sign in / Join']);
  return items;
}

function openSwitchRoleModal() {
  const demo = [
    ['farmer@demo.in', 'Farmer', 'Ravi Menon · Thrissur / Chalakudy', 'farm'],
    ['officer@demo.in', 'Krishi Bhavan Officer', 'Sreeja K · Publish stories & notices', 'office'],
    ['vendor@demo.in', 'Seed / Agri Vendor', 'GreenRoots Agro · Seeds & rentals', 'seed'],
    ['mentor@demo.in', 'Veteran Mentor', '1-on-1 guidance & forum Q&A', 'mentor'],
    ['buyer@demo.in', 'Consumer / Buyer', 'Anu Thomas · Order & escrow flow', 'market'],
    ['dev@demo.in', 'Developer / Admin', 'Control panel & live UI settings', 'code'],
  ];
  openModal(`<h2>Switch Role / Account</h2>
    <p class="muted small">Sign in with any account below to test role-specific dashboards (demo password: <b>demo1234</b>).</p>
    <div class="role-grid">
      ${demo.map(([email, label, sub, ico]) => `
        <button type="button" class="role-opt" data-demo-email="${email}">
          <span class="mi">${icon(ico)}</span>
          <span class="main"><b>${label}</b><span>${sub}</span></span>
          ${icon('chevron')}
        </button>`).join('')}
    </div>
    <div class="row section" style="gap:.5rem">
      <a class="btn secondary small" style="flex:1" href="#/login" data-close>Custom Sign In</a>
      <a class="btn secondary small" style="flex:1" href="#/register" data-close>Register Account</a>
      ${state.user ? `<button type="button" class="btn danger small" id="modal-logout">Sign out</button>` : ''}
    </div>`);
  $('#modal-body').addEventListener('click', async (e) => {
    const opt = e.target.closest('[data-demo-email]');
    if (opt) {
      opt.disabled = true;
      try {
        const res = await api('/login', { method: 'POST', body: { email: opt.dataset.demoEmail, password: 'demo1234' } });
        closeModal();
        await authDone(res);
      } catch (err) {
        opt.disabled = false;
        toast(err.message === 'Wrong email or password' ? 'Demo account not seeded yet — run npm run seed or register it manually.' : err.message, true);
      }
      return;
    }
    if (e.target.closest('#modal-logout')) { closeModal(); logout(); }
  });
}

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
          <button type="button" class="btn secondary small" id="rail-switch">Switch Role</button>
        </div>
      </div>`;
  rail.innerHTML = `${userCard}
    <div class="rail-card"><div class="rail-head"><span>Nearby Farmers &amp; Mentors</span><a href="#/community/directory">See all</a></div><div id="rail-people" class="rail-list"><span class="muted small">Loading…</span></div></div>
    <div class="rail-foot">
      <a href="#/ledger">Blockchain Ledger</a> · <a href="#/knowledge">Learn Hub</a> · <a href="#/hub/work">Work &amp; Labor</a><br>
      © 2026 root · ${esc(state.settings.tagline || 'Farmer & Krishi Bhavan Network')}
    </div>`;
  $('#rail-switch')?.addEventListener('click', openSwitchRoleModal);
  try {
    const [mentors, dir] = await Promise.all([api('/mentors'), api('/directory' + (u?.district ? `?district=${encodeURIComponent(u.district)}` : ''))]);
    const list = [];
    const seen = new Set(u ? [u.id] : []);
    for (const p of [...mentors, ...dir]) {
      if (!p?.id || seen.has(p.id) || p.role === 'consumer' || p.role === 'developer') continue;
      seen.add(p.id);
      list.push(p);
      if (list.length >= 5) break;
    }
    const host = $('#rail-people');
    if (!host) return;
    host.innerHTML = list.length ? list.map((p) => `
      <a class="rail-person" href="${['farmer', 'mentor', 'vendor'].includes(p.role) ? `#/farmer/${esc(p.id)}` : '#/community/directory'}">
        ${avatar(p, 'sm')}
        <span class="main"><b${ml(p.name)}>${esc(p.name)}</b><span>${esc(ROLE_LABEL[p.role] || p.role)} · ${esc(p.subDistrict || p.district)}</span></span>
        ${p.open ? '<span class="tag badge-expert">Mentor</span>' : ''}
      </a>`).join('') : '<span class="muted small">No suggestions yet.</span>';
  } catch {
    const host = $('#rail-people');
    if (host) host.innerHTML = '<span class="muted small">Connect to see nearby farmers.</span>';
  }
}

function renderChrome() {
  const seg = location.hash.replace(/^#\/?/, '').split('/')[0] || 'feeds';
  const cur = { messages: 'community', farmer: 'community', farm: 'hub', work: 'hub', officer: 'inbox', register: 'login' }[seg] || seg;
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
    nb.href = ['farmer', 'mentor', 'vendor', 'officer'].includes(u?.role) ? '#/inbox' : '#/feeds';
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
    if (['feeds', 'reels', 'account', 'farmer'].includes(cur)) route();
  }));

  const sf = $('#sidebar-footer');
  if (u) {
    const roleName = ROLE_LABEL[u.role] || u.role;
    sf.innerHTML = `<a class="user-pill" href="#/account" title="${esc(u.name)}">${avatar(u, 'sm')}
      <span class="user-pill-info"><span class="user-pill-name"${ml(u.name)}>${esc(u.name)}</span>
        <span class="user-pill-meta">${esc(roleName)} · ${esc(u.district)}</span></span>${icon('chevron')}</a>
      <button type="button" class="btn secondary small block" id="side-switch">${icon('switch')}<span>Switch Role</span></button>
      ${state.installEvent ? `<button class="btn secondary small block" id="side-install">${icon('install')}Install App</button>` : ''}`;
    $('#side-switch')?.addEventListener('click', openSwitchRoleModal);
    $('#side-install')?.addEventListener('click', promptInstall);
  } else {
    sf.innerHTML = `<a class="btn small block" href="#/login">Sign in / Join root</a>
      <button type="button" class="btn secondary small block" id="side-switch">${icon('switch')}<span>Switch Role</span></button>
      ${state.installEvent ? `<button class="btn secondary small block" id="side-install">${icon('install')}Install App</button>` : ''}`;
    $('#side-switch')?.addEventListener('click', openSwitchRoleModal);
    $('#side-install')?.addEventListener('click', promptInstall);
  }

  const pill = $('#msg-pill');
  if (pill) {
    const showPill = u && ['farmer', 'mentor', 'officer'].includes(u.role) && seg !== 'messages';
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
    let cat = '', seedsCorner = false, district = '', subDistrict = '';
    const ds = state.meta.districts || [];
    const sds = state.meta.subDistricts || [];
    view.innerHTML = `
      <section class="hero">
        <h1>Direct-to-Farmer Marketplace</h1>
        <p>Fresh produce, native seeds, and agri-rentals with transparent escrow.</p>
        <div class="trust"><span>${icon('shield')}${online() ? 'Razorpay test-mode escrow' : 'Demo escrow'}</span><a href="#/ledger">${icon('ledger')}Blockchain-verified</a><span>${icon('seed')}Seed Sellers Corner</span></div>
      </section>
      <div class="section search">${icon('search')}<input id="q" type="search" placeholder="Search fruits, vegetables, seeds, tractors, or farmer…" aria-label="Search marketplace"></div>
      <div class="filter-bar">
        <select id="mdist" aria-label="Filter by district"><option value="">All districts</option>${ds.map((d) => `<option value="${esc(d)}">${esc(d)}</option>`).join('')}</select>
        <select id="msdist" aria-label="Filter by sub-district"><option value="">All sub-districts</option>${sds.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join('')}</select>
      </div>
      <div class="chips" id="cats" role="tablist">
        <button data-cat="" class="active">All</button>
        ${cats.map((c) => `<button data-cat="${esc(c)}">${c === 'Seeds' ? icon('seed') : c === 'Agri-Rentals' ? icon('work') : ''}${c}</button>`).join('')}
        <button data-seeds="1">${icon('award')}Seed Sellers Corner</button>
      </div>
      <div id="products" class="grid section"></div>`;
    const load = async () => {
      const list = await api('/products?' + new URLSearchParams({
        q: $('#q').value, ...(cat && { category: cat }), ...(seedsCorner && { seedsCorner: '1' }),
        ...(district && { district }), ...(subDistrict && { subDistrict }),
      }));
      $('#products').innerHTML = list.length ? list.map(productCard).join('')
        : `<div class="empty card" style="grid-column:1/-1"><span class="big">${icon('search')}</span>No listings match yet.</div>`;
    };
    let t;
    $('#q').addEventListener('input', () => { clearTimeout(t); t = setTimeout(load, 250); });
    $('#mdist').addEventListener('change', (e) => { district = e.target.value; load(); });
    $('#msdist').addEventListener('change', (e) => { subDistrict = e.target.value; load(); });
    $('#cats').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.seeds) { seedsCorner = true; cat = ''; } else { seedsCorner = false; cat = b.dataset.cat || ''; }
      [...$('#cats').children].forEach((x) => x.classList.toggle('active', x === b));
      load();
    });
    $('#products').addEventListener('click', (e) => {
      const c = e.target.closest('[data-product]');
      if (c) showProduct(c.dataset.product).catch((err) => toast(err.message, true));
    });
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
    const roleHints = {
      farmer: 'District and Sub-District are required so local Krishi Bhavan stories and Nearby Farmers Discovery match your area.',
      consumer: 'Choose your district to discover fresh local produce, heirloom seeds, and nearby farm deliveries.',
      officer: 'Your selected District & Sub-District define your assigned Krishi Bhavan office and local outreach scope.',
      mentor: 'Share your district and expertise so beginner farmers in your region can connect with you.',
      vendor: 'List your district & store location so farmers nearby find your seeds, tools, and rental equipment.',
      developer: 'Developer access unlocks live system status, blockchain integrity checks, and UI settings.',
    };
    view.innerHTML = authShellHtml('register', `
      <div class="auth-head">
        <h1>Create your root account</h1>
        <p>Join Kerala’s farmer, marketplace, and Krishi Bhavan network.</p>
      </div>
      <div id="auth-alert" class="auth-alert" role="alert" hidden></div>
      <form class="form" id="f" novalidate>
        <div class="field">
          <label>I am joining as</label>
          <div class="auth-roles" id="roles" role="radiogroup" aria-label="Account role">
            <button type="button" data-role="farmer" class="active">${icon('farm')}<span>Farmer</span></button>
            <button type="button" data-role="consumer">${icon('market')}<span>Buyer</span></button>
            <button type="button" data-role="officer">${icon('office')}<span>Krishi Bhavan Officer</span></button>
            <button type="button" data-role="mentor">${icon('mentor')}<span>Mentor / Expert</span></button>
            <button type="button" data-role="vendor">${icon('seed')}<span>Seed &amp; Equip Seller</span></button>
            <button type="button" data-role="developer">${icon('code')}<span>Developer</span></button>
          </div>
          <input type="hidden" name="role" id="role" value="farmer">
        </div>
        <div class="role-hint" id="role-hint">${icon('shield')}<span>${roleHints.farmer}</span></div>
        <div class="field" data-field="name">
          <label for="name">Full name</label>
          <div class="field-wrap">
            <span class="fi">${icon('account')}</span>
            <input id="name" name="name" required maxlength="80" autocomplete="name" placeholder="e.g. Ravi Menon">
          </div>
          <span class="field-err" data-err="name"></span>
        </div>
        <div class="loc-bar">
          <span class="muted small" id="loc-heading" style="font-weight:700">Farm Location (Kerala)</span>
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
            <label for="subDistrict"><span id="sub-lbl">Sub-District / Block</span> <span id="sub-req">*</span></label>
            <div class="field-wrap">
              <span class="fi">${icon('office')}</span>
              <select id="subDistrict" name="subDistrict" disabled><option value="">Select district first</option></select>
            </div>
            <span class="field-err" data-err="subDistrict"></span>
          </div>
        </div>
        <div class="field">
          <label for="place">Exact Place / Panchayat / Ward <span class="muted">(optional)</span></label>
          <div class="field-wrap">
            <span class="fi">${icon('pin')}</span>
            <input id="place" name="place" maxlength="100" placeholder="e.g. Athirappilly Rd, Ward 4">
          </div>
        </div>
        <div id="farm-row" class="form" style="gap:.8rem">
          <div class="field">
            <label for="farmName" id="farm-lbl">Farm name <span class="muted">(optional)</span></label>
            <div class="field-wrap"><span class="fi">${icon('leaf')}</span><input id="farmName" name="farmName" maxlength="80" placeholder="e.g. Menon Organic Farm"></div>
          </div>
          <div class="two">
            <div class="field">
              <label for="years">Years experience</label>
              <div class="field-wrap"><span class="fi">${icon('award')}</span><input id="years" name="yearsFarming" type="number" inputmode="numeric" min="0" max="80" step="1" placeholder="e.g. 12"></div>
            </div>
            <div class="field">
              <label for="crops" id="crops-lbl">Primary crops <span class="muted">(optional)</span></label>
              <div class="field-wrap"><span class="fi">${icon('seed')}</span><input id="crops" name="crops" placeholder="Paddy, banana, pepper"></div>
            </div>
          </div>
        </div>
        <div class="field" id="code-row" data-field="officerCode" hidden>
          <label for="officerCode">Krishi Bhavan Officer code *</label>
          <div class="field-wrap"><span class="fi">${icon('key')}</span><input id="officerCode" name="officerCode" placeholder="Ask your department admin"></div>
          <span class="field-err" data-err="officerCode"></span>
        </div>
        <div class="field" id="dev-code-row" data-field="developerCode" hidden>
          <label for="developerCode">Developer access code *</label>
          <div class="field-wrap"><span class="fi">${icon('code')}</span><input id="developerCode" name="developerCode" placeholder="e.g. ROOT-DEV"></div>
          <span class="field-err" data-err="developerCode"></span>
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
        ${online() ? '' : '<p class="small muted" style="margin:0;text-align:center">Buyers receive ₳ 1,000 demo wallet credit to test escrow checkout.</p>'}
      </form>
      ${demoAccountsCardHtml()}
    `);
    bindPasswordToggles(view);
    const dSel = $('#district'), sSel = $('#subDistrict');
    window.bindDistrictPair(dSel, sSel, { extraDistricts: state.meta.districts || [] });
    bindGeoButton($('#reg-use-loc'), dSel, sSel, (msg, kind) => showAuthAlert(msg, kind));
    bindDemoQuickButtons(view, (msg, kind) => showAuthAlert(msg, kind));

    $('#roles').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const r = b.dataset.role;
      $('#role').value = r;
      [...$('#roles').children].forEach((x) => x.classList.toggle('active', x === b));
      $('#role-hint').querySelector('span').textContent = roleHints[r] || '';
      $('#farm-row').hidden = !['farmer', 'vendor', 'mentor'].includes(r);
      $('#code-row').hidden = r !== 'officer';
      $('#dev-code-row').hidden = r !== 'developer';
      const needsSub = ['farmer', 'officer'].includes(r);
      $('#sub-req').textContent = needsSub ? '*' : '(optional)';
      $('#sub-lbl').textContent = r === 'officer' ? 'Assigned Block / Taluk' : 'Sub-District / Block';
      $('#loc-heading').textContent = r === 'officer' ? 'Assigned Krishi Bhavan Scope (Kerala)' : r === 'vendor' ? 'Store / Nursery Location (Kerala)' : 'Location (Kerala)';
      $('#farm-lbl').innerHTML = (r === 'vendor' ? 'Store / Nursery name' : r === 'mentor' ? 'Organization / Farm' : 'Farm name') + ' <span class="muted">(optional)</span>';
      $('#crops-lbl').innerHTML = (r === 'vendor' ? 'Seeds / Equipment sold' : r === 'mentor' ? 'Areas of expertise' : 'Primary crops') + ' <span class="muted">(optional)</span>';
    });

    const form = $('#f');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearAuthErrors(form);
      const d = formData(form);
      const r = d.role || 'farmer';
      let ok = true;
      if (!d.name || d.name.trim().length < 2) { setFieldError('name', 'Enter your full name'); ok = false; }
      if (!d.district) { setFieldError('district', 'Select your district'); ok = false; }
      if (['farmer', 'officer'].includes(r) && !d.subDistrict) {
        setFieldError('subDistrict', r === 'officer' ? 'Select your assigned block / sub-district' : 'Select your sub-district / block');
        ok = false;
      }
      if (r === 'officer' && !d.officerCode?.trim()) { setFieldError('officerCode', 'Enter your Krishi Bhavan officer code'); ok = false; }
      if (r === 'developer' && !d.developerCode?.trim()) { setFieldError('developerCode', 'Enter the developer access code'); ok = false; }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test((d.email || '').trim())) { setFieldError('email', 'Enter a valid email address'); ok = false; }
      if (!d.password || d.password.length < 6) { setFieldError('password', 'Password must be at least 6 characters'); ok = false; }
      if (!ok) { showAuthAlert('Please check the highlighted fields.', 'error'); return; }
      setAuthBusy(true, 'Creating account…');
      try {
        const res = await api('/register', { method: 'POST', body: { ...d, name: d.name.trim(), email: d.email.trim() } });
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
    const showBal = ['farmer', 'vendor'].includes(u.role) || (u.role === 'consumer' && !online());
    view.innerHTML = `
      <div class="card profile"><div class="avatar" aria-hidden="true"${ml(u.name)}>${esc(initial(u.name))}</div>
        <div style="flex:1;min-width:0"><h2 style="margin:0"${ml(u.name)}>${esc(u.name)}${u.veteran ? ` ${veteranBadge(u)}` : ''}</h2>
          <div class="muted small">${esc(roleLabel)} · ${esc([u.place, u.subDistrict, u.district].filter(Boolean).join(', '))}</div>
          <div class="muted small">${esc(u.email)}</div>
          ${u.crops?.length ? `<div class="row tags">${cropChips(u.crops)}</div>` : ''}</div>
        <div class="row" style="gap:.4rem">
          <button type="button" class="btn small" id="acct-new-vid">${icon('plus')}New Video / Post</button>
          <button type="button" class="btn secondary small" id="switch-btn">${icon('switch')}Switch</button>
        </div></div>
      <div class="card section" id="acct-media-card">
        <nav class="ig-tabs" id="acct-ig-tabs" aria-label="Your content">
          <button type="button" data-gt="posts" class="active">${icon('feed')}Posts</button>
          <button type="button" data-gt="reels">${icon('reels')}Reels</button>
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
      ${showBal ? `<div class="card section balance"><div class="mi">${icon('wallet')}</div><div><div class="muted small">${u.role === 'consumer' ? 'Demo wallet balance' : 'Earnings released from escrow'}</div>
        <div class="price" style="font-size:1.6rem">${money(u.balance)}</div></div></div>` : ''}
      <div class="card flush section menu">
        ${['farmer', 'mentor', 'vendor'].includes(u.role) ? `<a href="#/farmer/${u.id}"><span class="mi">${icon('account')}</span><span>Public profile &amp; saved posts</span>${icon('chevron', 'chev')}</a>` : ''}
        ${['farmer', 'mentor', 'officer'].includes(u.role) ? `<a href="#/messages"><span class="mi">${icon('message')}</span><span>Messages</span>${state.community.attention ? `<span class="count">${state.community.attention}</span>` : ''}${icon('chevron', 'chev')}</a>` : ''}
        ${u.role === 'consumer' ? `<a href="#/orders"><span class="mi">${icon('orders')}</span><span>My Orders &amp; Escrow Status</span>${icon('chevron', 'chev')}</a>` : ''}
        ${['farmer', 'vendor'].includes(u.role) ? `<a href="#/hub"><span class="mi">${icon('work')}</span><span>Seller &amp; Work Hub</span>${icon('chevron', 'chev')}</a>` : ''}
        ${u.role === 'officer' ? `<a href="#/inbox"><span class="mi">${icon('office')}</span><span>Krishi Bhavan Dashboard</span>${icon('chevron', 'chev')}</a>` : ''}
        ${u.role === 'developer' ? `<a href="#/developer"><span class="mi">${icon('code')}</span><span>Developer Control Panel</span>${icon('chevron', 'chev')}</a>` : ''}
        <a href="#/community/directory"><span class="mi">${icon('users')}</span><span>Nearby farmers directory</span>${icon('chevron', 'chev')}</a>
        <button id="profile-btn"><span class="mi">${icon('edit')}</span><span>Edit profile &amp; location</span>${icon('chevron', 'chev')}</button>
        <button id="wallet-btn"><span class="mi">${icon('key')}</span><span>Blockchain wallet</span>${icon('chevron', 'chev')}</button>
        <a href="#/ledger"><span class="mi">${icon('ledger')}</span><span>Ledger explorer</span>${icon('chevron', 'chev')}</a>
        <a href="#/knowledge"><span class="mi">${icon('knowledge')}</span><span>Learn Hub</span>${icon('chevron', 'chev')}</a>
        ${state.installEvent ? `<button id="install-btn"><span class="mi">${icon('install')}</span><span>Install app</span>${icon('chevron', 'chev')}</button>` : ''}
        <button id="logout-btn" class="danger"><span class="mi">${icon('logout')}</span><span>Sign out</span>${icon('chevron', 'chev')}</button>
      </div>`;
    $('#logout-btn').addEventListener('click', () => logout());
    $('#switch-btn').addEventListener('click', openSwitchRoleModal);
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
    const isSeller = ['farmer', 'vendor'].includes(state.user?.role);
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
        ${curTab === 'work' && ['farmer', 'vendor', 'mentor', 'officer'].includes(state.user?.role) ? `<button class="btn fab" id="add-work">${icon('plus')}Post work service</button>` : ''}
      </div>
      ${tabs.length > 1 ? `<nav class="segmented" aria-label="Hub sections">${tabs.map(([k, l, ico]) => `<a href="#/hub/${k}" class="${k === curTab ? 'active' : ''}" ${k === curTab ? 'aria-current="page"' : ''}>${icon(ico)}${l}</a>`).join('')}</nav>` : ''}
      <div id="hub-body" class="section"></div>`;

    const body = $('#hub-body');
    if (curTab === 'store') {
      const [products, orders] = await Promise.all([api(`/products?farmer=${state.user.id}`), api('/orders')]);
      const held = orders.filter((o) => ['PLACED', 'SHIPPED'].includes(o.status)).reduce((s, o) => s + o.total, 0);
      const todo = orders.filter((o) => o.status === 'PLACED').length;
      body.innerHTML = `
        <div class="stats">
          <div class="card stat"><div class="k">Released</div><div class="v">${money(state.user.balance)}</div></div>
          <div class="card stat"><div class="k">In escrow</div><div class="v">${money(held)}</div></div>
          <div class="card stat"><div class="k">To ship</div><div class="v">${todo}</div></div>
          <div class="card stat"><div class="k">Active listings</div><div class="v">${products.filter((p) => p.active).length}</div></div>
        </div>
        <h2 class="section">My store listings</h2>
        <div class="list two-col">${products.length ? products.map((p) => `
          <div class="card item"><div class="top"><div class="ico">${p.photos?.[0] ? `<img src="${esc(p.photos[0])}" alt="" style="width:46px;height:46px;object-fit:cover;border-radius:12px">` : productEmoji(p)}</div>
            <div class="main"><b>${esc(p.name)}</b> <span class="tag grey">${esc(p.category)}</span> ${p.active ? '' : '<span class="tag grey">Hidden</span>'}
              <div class="muted small">${money(p.price)} / ${esc(p.unit)} · ${p.stock} ${esc(p.unit)} left${p.organic ? ' · organic' : ''}</div>
              ${harvestTag(p.harvestDate)}</div></div>
            <div class="actions"><button class="btn secondary small" data-edit="${p.id}">${icon('edit')}Edit</button>
              <button class="btn secondary small" data-toggle="${p.id}" data-active="${p.active}">${p.active ? icon('hide') + 'Hide' : icon('show') + 'Relist'}</button></div></div>`).join('')
          : `<div class="empty card" style="grid-column:1/-1"><span class="big">${icon('farm')}</span>List produce, grains, seeds, or agri-rentals to start selling.</div>`}</div>`;
      $('#add-prod')?.addEventListener('click', addProductModal);
      body.addEventListener('click', async (e) => {
        const b = e.target.closest('button'); if (!b) return;
        try {
          if (b.dataset.toggle) { await api(`/products/${b.dataset.toggle}`, { method: 'PATCH', body: { active: b.dataset.active !== 'true' } }); route(); }
          if (b.dataset.edit) editProductModal(products.find((p) => p.id === b.dataset.edit));
        } catch (err) { toast(err.message, true); }
      });
    } else if (curTab === 'orders') {
      const orders = await api('/orders');
      body.innerHTML = `<div class="list two-col">${orders.length ? orders.map((o) => orderItem(o, 'farmer')).join('') : `<div class="empty card" style="grid-column:1/-1"><span class="big">${icon('orders')}</span>No orders yet.</div>`}</div>`;
      body.addEventListener('click', async (e) => {
        const b = e.target.closest('button[data-action]'); if (!b) return;
        try { await orderAction(b.dataset.order, b.dataset.action); } catch (err) { toast(err.message, true); }
      });
    } else {
      await workDirectoryView(body);
    }
  },

  async farm() { return views.hub('store'); },
  async work() { return views.hub('work'); },

  async orders() {
    if (!requireRole('consumer')) return;
    const orders = await api('/orders');
    view.innerHTML = `<h1>My Orders</h1>
      <p class="muted small">Your payment is held in escrow and released to the seller only after you confirm delivery.</p>
      <div class="list two-col section">${orders.length ? orders.map((o) => orderItem(o, 'consumer')).join('')
        : `<div class="empty card" style="grid-column:1/-1"><span class="big">${icon('market')}</span>No orders yet.<br><a class="btn section" href="#/market">Browse marketplace</a></div>`}</div>`;
    view.addEventListener('click', async (e) => {
      const b = e.target.closest('button[data-action]'); if (!b) return;
      b.disabled = true;
      try {
        if (b.dataset.action === 'pay') await payOrder(orders.find((o) => o.id === b.dataset.order));
        else await orderAction(b.dataset.order, b.dataset.action);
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
      await directoryView(body);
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

  async knowledge(id) {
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
    let type = '';
    let vPage = 1, vCat = '', vLang = '', vQ = '', vHasMore = false;
    view.innerHTML = `<div class="page-head"><div><h1>Learn Hub</h1>
      <p class="muted small">Agriculture video library (500–1,000+ ready), high-yield &amp; native seed varieties, and offline-capable planting guides.</p></div>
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

  async developer() {
    if (!state.user || state.user.role !== 'developer') {
      view.innerHTML = `<div class="card empty section">
        <span class="big">${icon('code')}</span>
        <h2>Developer Control Panel</h2>
        <p class="muted small" style="max-width:380px">Sign in with a Developer / Admin account to inspect live system health, blockchain integrity, and edit UI settings.</p>
        <div class="row section" style="gap:.5rem">
          <button type="button" class="btn small" id="dev-switch">${icon('switch')}Switch to Developer Role</button>
          <a class="btn secondary small" href="#/register">Register Developer</a>
        </div>
      </div>`;
      $('#dev-switch')?.addEventListener('click', openSwitchRoleModal);
      return;
    }
    const st = await api('/developer/status');
    const learnMap = st.settings.learnVideos || {};
    view.innerHTML = `
      <div class="page-head">
        <div><h1>Developer Control Panel</h1><p class="muted small">Live app config, API health, blockchain verification, and featured UI settings.</p></div>
        <div class="row" style="gap:.4rem">
          <a class="btn secondary small" href="#/ledger">${icon('ledger')}Ledger Explorer</a>
          <a class="btn secondary small" href="#/knowledge">${icon('knowledge')}Learn Hub</a>
        </div>
      </div>
      <div class="stats">
        <div class="card stat"><div class="k">Payment Mode</div><div class="v">${st.payments.mode === 'razorpay' ? (st.payments.testMode ? 'Razorpay Test' : 'Razorpay Live') : 'Demo Wallet'}</div></div>
        <div class="card stat"><div class="k">API Health</div><div class="v ok">${icon('check')}Healthy</div></div>
        <div class="card stat"><div class="k">Chain Integrity</div><div class="v ${st.chain.valid ? 'ok' : 'bad'}">${st.chain.valid ? icon('check') + 'Valid' : icon('x') + 'Broken'}</div></div>
        <div class="card stat"><div class="k">Block Height</div><div class="v">#${st.chain.height}</div></div>
      </div>
      <div class="dev-grid section">
        <div class="card">
          <h2>System &amp; Seed Stats</h2>
          <p class="muted small">Node ${esc(st.nodeVersion)} · Uptime ${st.uptimeSec}s · Difficulty ${st.chain.difficulty}</p>
          <div class="stats" style="grid-template-columns:repeat(3,1fr);margin-top:.7rem">
            <div class="card stat" style="padding:.65rem"><div class="k">Users</div><div class="v">${st.counts.users}</div></div>
            <div class="card stat" style="padding:.65rem"><div class="k">Farmers</div><div class="v">${st.counts.farmers}</div></div>
            <div class="card stat" style="padding:.65rem"><div class="k">Officers</div><div class="v">${st.counts.officers}</div></div>
            <div class="card stat" style="padding:.65rem"><div class="k">Listings</div><div class="v">${st.counts.activeListings}/${st.counts.products}</div></div>
            <div class="card stat" style="padding:.65rem"><div class="k">Orders</div><div class="v">${st.counts.orders}</div></div>
            <div class="card stat" style="padding:.65rem"><div class="k">Posts</div><div class="v">${st.counts.posts}</div></div>
            <div class="card stat" style="padding:.65rem"><div class="k">Stories</div><div class="v">${st.counts.notices}</div></div>
            <div class="card stat" style="padding:.65rem"><div class="k">Forum</div><div class="v">${st.counts.topics}</div></div>
            <div class="card stat" style="padding:.65rem"><div class="k">Seeds/Work</div><div class="v">${st.counts.seeds + st.counts.workers}</div></div>
            <div class="card stat" style="padding:.65rem;grid-column:1/-1"><div class="k">YouTube Video Library</div><div class="v">${st.counts.videos ?? 0} videos</div></div>
          </div>
          ${st.chain.reason ? `<p class="bad small section">${esc(st.chain.reason)}</p>` : ''}
        </div>
        <div class="card">
          <h2>Featured UI Settings</h2>
          <form class="form" id="dev-settings-form">
            <div><label for="ds-tag">App tagline</label><input id="ds-tag" name="tagline" required maxlength="120" value="${esc(st.settings.tagline)}"></div>
            <div><label for="ds-ban">Featured announcement banner</label><input id="ds-ban" name="bannerText" maxlength="240" value="${esc(st.settings.bannerText)}" placeholder="e.g. Kharif paddy seed subsidy open until Dec 31"></div>
            <label class="check"><input type="checkbox" name="bannerActive" ${st.settings.bannerActive ? 'checked' : ''}> Show announcement banner at top of app</label>
            <h3 style="margin:.4rem 0 0">Learn Hub YouTube Links</h3>
            <p class="muted small" style="margin:-.4rem 0 0">Override or add YouTube tutorial URLs (watch, youtu.be, or shorts).</p>
            ${st.articles.map((a) => `
              <div>
                <label for="lv-${esc(a.id)}">${esc(a.title)} <span class="muted">(${esc(a.crop)})</span></label>
                <input id="lv-${esc(a.id)}" name="lv_${esc(a.id)}" type="url" value="${esc(learnMap[a.id] || '')}" placeholder="${esc(a.defaultVideoUrl || 'https://www.youtube.com/watch?v=...')}">
              </div>`).join('')}
            <button class="btn block" type="submit">${icon('check')}Save UI Settings</button>
          </form>
        </div>
      </div>
      <div id="dev-fvid-host" class="section"></div>`;
    renderFeaturedVideosManager($('#dev-fvid-host'));
    onSubmit($('#dev-settings-form'), async (d) => {
      const learnVideos = {};
      for (const a of st.articles) {
        const val = (d[`lv_${a.id}`] || '').trim();
        if (val) learnVideos[a.id] = val;
      }
      const saved = await api('/developer/settings', {
        method: 'PUT',
        body: { tagline: d.tagline, bannerText: d.bannerText, bannerActive: Boolean(d.bannerActive), learnVideos },
      });
      state.settings = saved;
      applySettings();
      toast('Settings saved & applied');
    });
  },
};

// ---------------- components ----------------
function renderFeaturedVideosManager(container) {
  if (!container) return;
  const list = state.settings.featuredVideos || [];
  container.innerHTML = `<div class="card">
    <div class="row spread" style="margin-bottom:.65rem">
      <div><h2 style="margin:0">Featured Agriculture Videos</h2><p class="muted small" style="margin:.15rem 0 0">Stored in src/store.js and displayed on Home / Feed &amp; Learn Hub.</p></div>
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
          <div><label for="wr">Rate (${online() ? '₹' : '₳'})</label><input id="wr" name="rate" type="number" min="1" step="1" required placeholder="850"></div>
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

function productCard(p) {
  const thumb = p.photos?.[0]
    ? `<img src="${esc(p.photos[0])}" alt="${esc(p.name)}" loading="lazy">`
    : productEmoji(p);
  const badge = p.category === 'Seeds' || p.isSeedSeller
    ? '<span class="tag badge-expert">Seed Seller</span>'
    : p.category === 'Agri-Rentals'
      ? '<span class="tag blue">Rental</span>'
      : p.organic ? '<span class="tag">Organic</span>' : '';
  return `<button class="card product cat-${esc(p.category)}" data-product="${p.id}" aria-label="${esc(p.name)}">
    <div class="thumb">${thumb}${badge}</div>
    <div class="body"><h3${ml(p.name)}>${esc(p.name)}</h3><div class="farm"${ml(p.farmName || p.farmerName)}>${esc(p.farmName || p.farmerName)} · ${esc(p.subDistrict || p.district)}</div>
      <div class="price">${money(p.price)} <small>/ ${esc(p.unit)}</small></div>
      ${harvest(p.harvestDate) ? `<div class="harv ${harvest(p.harvestDate).due ? 'due' : ''}" title="${esc(harvest(p.harvestDate).text)}">${icon('calendar')}${harvest(p.harvestDate, { short: true }).text}</div>` : ''}</div></button>`;
}

async function showProduct(id) {
  const [p, trace] = await Promise.all([api(`/products/${id}`), api(`/trace/${id}`)]);
  const listing = trace.find((t) => t.type === 'PRODUCT_LISTED');
  const sold = trace.filter((t) => t.type === 'ORDER_DELIVERED').length;
  const buyer = state.user?.role === 'consumer';
  openModal(`
    <div class="row" style="flex-wrap:nowrap"><div class="item"><div class="ico" style="width:56px;height:56px;font-size:2rem">${p.photos?.[0] ? `<img src="${esc(p.photos[0])}" alt="" style="width:56px;height:56px;object-fit:cover;border-radius:14px">` : productEmoji(p)}</div></div>
      <div><h2 style="margin:0"${ml(p.name)}>${esc(p.name)}</h2>
        <a class="muted small farm-link" href="#/farmer/${esc(p.farmerId)}" data-close${ml(p.farmName || p.farmerName)}>${esc(p.farmName || p.farmerName)} · ${esc([p.subDistrict, p.district].filter(Boolean).join(', '))}${icon('chevron')}</a></div></div>
    ${p.photos?.length > 1 ? `<div class="previews section">${p.photos.map((src) => `<div class="pv"><img src="${esc(src)}" alt=""></div>`).join('')}</div>` : ''}
    <div class="row section"><span class="price" style="font-size:1.4rem">${money(p.price)} <small>/ ${esc(p.unit)}</small></span>
      <span class="muted small">${p.stock} ${esc(p.unit)} available</span></div>
    <div class="row" style="gap:.35rem"><span class="tag grey">${esc(p.category)}</span>${p.isSeedSeller ? '<span class="tag badge-expert">Seed Sellers Corner</span>' : ''}${harvestTag(p.harvestDate)}${p.organic ? '<span class="tag">Organic</span>' : ''}${sold ? `<span class="tag grey">${sold} delivered</span>` : ''}</div>
    ${p.description ? `<p class="section">${esc(p.description)}</p>` : ''}
    ${p.youtubeUrl ? `<div class="section">${youtubeCard(p.youtubeUrl, p.name)}</div>` : ''}
    ${listing ? `<details class="section"><summary class="small">${icon('ledger')}<b>Verified on blockchain</b> · block #${listing.block}</summary>
      <div class="small muted" style="margin-top:.4rem">Listed by seller wallet <span class="mono">${esc(short(listing.from, 18))}</span>. Signature verified. ${trace.length} ledger event(s). <a href="#/ledger" data-close>View ledger</a></div></details>` : ''}
    ${buyer ? `<form class="form section" id="of">
        <div class="two"><div><label for="qty">Quantity (${esc(p.unit)})</label><input id="qty" name="quantity" type="number" inputmode="${p.wholeUnits ? 'numeric' : 'decimal'}" min="${p.wholeUnits ? 1 : 0.01}" step="${p.wholeUnits ? 1 : 'any'}" max="${p.stock}" value="1" required></div>
          <div><label for="phone">Phone</label><input id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" ${online() ? 'required' : ''} placeholder="10-digit mobile"></div></div>
        <div><label for="addr">Delivery address</label><textarea id="addr" name="deliveryAddress" required autocomplete="street-address" style="min-height:72px"></textarea></div>
        <div class="paybox row spread"><span>Total</span><span class="price" id="tot">${money(p.price)}</span></div>
        ${online() && state.meta.payments.testMode ? `<div class="test-banner">${icon('flask')}<span>Test mode: no real money is charged. Use Razorpay test UPI (success@razorpay) or test card 4111 1111 1111 1111.</span></div>` : ''}
        <button class="btn block" type="submit">${icon('lock')}${online() ? 'Pay securely with UPI / Card' : 'Pay from wallet & order'}</button>
        ${online() ? '' : `<div class="muted small">Wallet balance: ${money(state.user.balance)}</div>`}
      </form>`
      : state.user ? '' : '<a href="#/login" class="btn block section" data-close>Sign in as Buyer to order</a>'}`);
  bindYouTubePlayers($('#modal-body'));
  const f = $('#of');
  if (!f) return;
  f.quantity.addEventListener('input', () => ($('#tot').textContent = money((Number(f.quantity.value) || 0) * p.price)));
  onSubmit(f, async (d) => {
    const o = await api('/orders', { method: 'POST', body: { productId: p.id, ...d } });
    closeModal();
    if (!o.checkout) { toast('Order placed. Payment is held in escrow.'); await refreshUser(); }
    location.hash = '#/orders';
    if (o.checkout) await payOrder(o);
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
  const [label, color, step] = STATUS[o.status] || [o.status, 'grey', 0];
  let actions = '';
  if (role === 'farmer' && o.status === 'PLACED') actions = `<button class="btn small" data-action="ship" data-order="${o.id}">${icon('truck')}Mark shipped</button><button class="btn danger small" data-action="reject" data-order="${o.id}">${icon('x')}Reject & refund</button>`;
  if (role === 'consumer' && o.status === 'SHIPPED') actions = `<button class="btn small" data-action="deliver" data-order="${o.id}">${icon('check')}Confirm delivery</button>`;
  if (role === 'consumer' && o.status === 'PENDING_PAYMENT') actions = `<button class="btn small" data-action="pay" data-order="${o.id}">Pay ${money(o.total)}</button><button class="btn secondary small" data-action="cancel" data-order="${o.id}">Cancel</button>`;
  return `<div class="card item">
    <div class="top"><div class="ico">${icon('orders')}</div><div class="main">
      <div class="row spread"><b>${esc(o.productName)}</b><span class="tag ${color}">${label}</span></div>
      <div class="muted small">${o.quantity} ${esc(o.unit)} · ${money(o.total)} · ${esc(role === 'farmer' ? o.buyerName : o.farmerName)}</div>
      <div class="muted small">${when(o.createdAt)}${o.paymentMethod ? ` · paid by ${esc(o.paymentMethod.toUpperCase())}` : ''}</div>
      ${role === 'farmer' ? `<div class="small contact"><span>${icon('pin')}${esc(o.deliveryAddress)}</span>${o.phone ? `<a href="tel:${esc(o.phone)}">${icon('phone')}${esc(o.phone)}</a>` : ''}</div>` : ''}
      ${step ? `<div class="steps" aria-label="Progress"><i class="on"></i><i class="${step >= 2 ? 'on' : ''}"></i><i class="${step >= 3 ? 'on' : ''}"></i></div>` : ''}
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
  return `<form class="form" id="pf">
    ${edit ? '' : `<div><label>Item / Equipment name</label><input name="name" required maxlength="80" placeholder="e.g. Uma Paddy Seeds or Power Tiller"></div>
    <div class="two"><div><label>Category</label><select name="category">${cats.map((c) => `<option>${c}</option>`).join('')}</select></div>
      <div><label>Unit</label><input name="unit" required value="kg" maxlength="20" placeholder="kg / packet / day / hour"></div></div>`}
    <div class="two"><div><label>Price (${online() ? '₹' : '₳'} per unit)</label><input name="price" type="number" inputmode="decimal" min="0.01" step="0.01" required value="${p.price ?? ''}"></div>
      <div><label>Stock / Units available</label><input name="stock" type="number" inputmode="decimal" min="0" step="any" required value="${p.stock ?? ''}"></div></div>
    ${harvestInput(p.harvestDate || '')}
    <div><label for="prod-yt">YouTube Demo Video URL <span class="muted">(optional)</span></label><input id="prod-yt" name="youtubeUrl" type="url" inputmode="url" value="${esc(p.youtubeUrl || '')}" placeholder="https://www.youtube.com/watch?v=..."></div>
    ${edit ? '' : `<div><label>Description <span class="muted">(optional)</span></label><textarea name="description" maxlength="600" style="min-height:70px"></textarea></div>
    ${pickerHtml(4, 'Add photos')}
    <label class="check"><input type="checkbox" name="organic"> Organic / Certified heirloom</label>`}
    <button class="btn block" type="submit">${edit ? 'Save changes' : 'List on marketplace'}</button></form>`;
}

function addProductModal() {
  openModal('<h2>New Marketplace Listing</h2><p class="muted small">Produce, grains, seeds, or agri-rentals — recorded on the blockchain.</p>' + productForm());
  const f = $('#pf');
  const picker = photoPicker(f.querySelector('.picker'), { max: 4 });
  onSubmit(f, async (d) => {
    const up = picker.count() ? await picker.upload() : { photos: [] };
    await api('/products', { method: 'POST', body: { ...d, photos: up.photos } });
    closeModal(); toast('Listed on the marketplace'); route();
  });
}

function editProductModal(p) {
  openModal(`<h2>${esc(p.name)}</h2>` + productForm(p));
  onSubmit($('#pf'), async (d) => { await api(`/products/${p.id}`, { method: 'PATCH', body: d }); closeModal(); toast('Saved'); route(); });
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
    ['farmer@demo.in', 'Farmer', 'Thrissur · Chalakudy'],
    ['officer@demo.in', 'Krishi Bhavan Officer', 'Code: KRISHI-DEMO'],
    ['buyer@demo.in', 'Buyer', 'Ernakulam'],
    ['vendor@demo.in', 'Seed & Equip Seller', 'Thrissur'],
    ['mentor@demo.in', 'Mentor / Expert', 'Wayanad'],
    ['dev@demo.in', 'Developer', 'Code: ROOT-DEV'],
  ];
  return `<details class="auth-demo">
    <summary><span>${icon('key')} Demo Accounts <span class="muted small">(password: demo1234)</span></span>${icon('chevron')}</summary>
    <div class="auth-demo-body">
      <p class="muted small" style="margin:0">Tap any role to sign in instantly for testing:</p>
      <div class="demo-mini-grid">
        ${accounts.map(([email, label, sub]) => `<button type="button" class="demo-chip" data-quick-demo="${email}"><b>${label}</b><span>${sub}</span></button>`).join('')}
      </div>
    </div>
  </details>`;
}

function bindDemoQuickButtons(root, alertFn) {
  root.querySelectorAll('[data-quick-demo]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      alertFn('Signing into demo account…', 'info');
      try {
        const res = await api('/login', { method: 'POST', body: { email: btn.dataset.quickDemo, password: 'demo1234' } });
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

async function authDone({ token, user }, { remember = true } = {}) {
  state.token = token;
  if (remember) {
    localStorage.setItem('token', token);
    sessionStorage.removeItem('token');
    if (user) localStorage.setItem('user', JSON.stringify(user));
  } else {
    sessionStorage.setItem('token', token);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }
  await refreshUser();
  try { state.meta = await api('/meta'); } catch {}
  toast(`Welcome, ${state.user.name}`);
  location.hash = { farmer: '#/feeds', consumer: '#/market', officer: '#/inbox', vendor: '#/hub', mentor: '#/community', developer: '#/developer' }[state.user.role] || '#/feeds';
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
  if (['feeds', 'reels', 'account', 'farmer'].includes(seg)) route();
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
  const [, name = 'feeds', arg] = location.hash.replace(/^#/, '').split('/');
  const fn = views[name] || views.feeds;
  state.cleanups.splice(0).forEach((f) => f());
  const fresh = view.cloneNode(false);
  view.replaceWith(fresh);
  view = fresh;
  closeModal();
  document.body.classList.toggle('reels-mode', name === 'reels');
  renderChrome();
  renderRightRail(name === 'feeds' && !arg);
  window.scrollTo(0, 0);
  try { await fn(arg && decodeURIComponent(arg)); } catch (e) { view.innerHTML = `<div class="empty card">${esc(e.message)}</div>`; }
  if (['farmer', 'mentor', 'officer'].includes(state.user?.role)) refreshCommunity().then(renderChrome);
}

window.addEventListener('hashchange', route);
(async () => {
  syncOnline();
  try { state.meta = await api('/meta'); } catch { /* offline: defaults */ }
  try { state.settings = { ...state.settings, ...(await api('/settings')) }; } catch { /* offline: defaults */ }
  applySettings();
  await refreshUser();
  route();
})();
