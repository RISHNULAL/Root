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
  token: localStorage.getItem('token'),
  refreshToken: localStorage.getItem('root_refresh_token'),
  expiresAt: Number(localStorage.getItem('root_expires_at')) || 0,
  user: null,
  admin: null,
  unread: 0,
  installEvent: null,
  community: { unread: 0, pending: 0, attention: 0 },
  cleanups: [],
  meta: { categories: [], noticeTypes: [], districts: [], subDistricts: [], payments: { mode: 'wallet' }, supabase: null },
};
const online = () => state.meta.payments.mode === 'razorpay';
const money = (n) => (online() ? '₹' : '₳') + ' ' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });

// ---------------- infrastructure ----------------
let refreshingSession = null;
async function tryRefreshSession() {
  if (!state.refreshToken) return false;
  if (refreshingSession) return refreshingSession;
  refreshingSession = (async () => {
    try {
      const r = await fetch('/api/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: state.refreshToken }),
      });
      if (!r.ok) return false;
      const d = await r.json();
      if (!d.token) return false;
      persistSession(d);
      return true;
    } catch {
      return false;
    } finally {
      refreshingSession = null;
    }
  })();
  return refreshingSession;
}

function persistSession({ token, refreshToken, expiresAt, user, admin }) {
  state.token = token;
  localStorage.setItem('token', token);
  localStorage.setItem('root_admin_token', token);
  if (refreshToken !== undefined) {
    state.refreshToken = refreshToken || null;
    if (refreshToken) localStorage.setItem('root_refresh_token', refreshToken);
    else localStorage.removeItem('root_refresh_token');
  }
  if (expiresAt !== undefined) {
    state.expiresAt = Number(expiresAt) || 0;
    if (expiresAt) localStorage.setItem('root_expires_at', String(expiresAt));
    else localStorage.removeItem('root_expires_at');
  }
  if (user) {
    state.user = user;
    localStorage.setItem('user', JSON.stringify(user));
  }
  if (admin) {
    state.admin = admin;
    localStorage.setItem('root_admin_meta', JSON.stringify(admin));
  }
}

async function api(path, { method = 'GET', body, _retried = false } = {}) {
  // Proactively refresh if token expires within 60s
  if (!_retried && state.refreshToken && state.expiresAt && state.expiresAt * 1000 - Date.now() < 60_000 && path !== '/refresh' && path !== '/login') {
    await tryRefreshSession();
  }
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
  if (res.status === 401 && !_retried && state.refreshToken && path !== '/login' && path !== '/refresh') {
    const ok = await tryRefreshSession();
    if (ok) return api(path, { method, body, _retried: true });
  }
  if (res.status === 401 && state.token && path !== '/login' && path !== '/refresh') logout(true);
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
  if (!state.token) { state.user = null; state.admin = null; return; }
  try {
    const me = await api('/me');
    state.user = me;
    state.admin = me.admin || null;
    localStorage.setItem('user', JSON.stringify(me));
    if (me.admin) localStorage.setItem('root_admin_meta', JSON.stringify(me.admin));
    state.unread = ['farmer', 'mentor', 'vendor'].includes(state.user.role) ? (await api('/notices')).unread : 0;
    await refreshCommunity();
  } catch {
    if (!state.token) { state.user = null; state.admin = null; return; }
    try { state.user = JSON.parse(localStorage.getItem('user')); } catch { state.user = null; }
  }
}

async function refreshCommunity() {
  if (!['farmer', 'mentor'].includes(state.user?.role)) { state.community = { unread: 0, pending: 0, attention: 0 }; return; }
  try { state.community = await api('/community/summary'); } catch { /* keep last */ }
}

function logout(redirect = true) {
  const tok = state.token;
  if (tok) {
    fetch('/api/logout', { method: 'POST', headers: { Authorization: `Bearer ${tok}` } }).catch(() => {});
  }
  localStorage.removeItem('token');
  localStorage.removeItem('root_admin_token');
  localStorage.removeItem('root_refresh_token');
  localStorage.removeItem('root_expires_at');
  localStorage.removeItem('root_admin_meta');
  localStorage.removeItem('user');
  state.token = null; state.refreshToken = null; state.expiresAt = 0; state.user = null; state.admin = null; state.unread = 0;
  renderChrome();
  if (redirect) {
    if (location.pathname !== '/login') history.replaceState(null, '', '/login');
    location.hash = '#/login';
    route();
  }
}

// ---------------- chrome (sidebar on desktop + topbar & bottom tabs on mobile) ----------------
function mobileNavItems() {
  const u = state.user;
  const items = [
    ['feeds', 'feed', 'Feeds'],
    ['market', 'market', 'Market'],
    ['community', 'forum', 'Community', state.community.attention || 0],
  ];
  if (['farmer', 'vendor'].includes(u?.role)) items.push(['hub', 'work', 'My Hub']);
  else if (u?.role === 'officer') items.push(['inbox', 'office', 'Portal']);
  else if (u?.role === 'consumer') items.push(['orders', 'orders', 'Orders']);
  else items.push(['knowledge', 'knowledge', 'Learn']);
  items.push(u ? ['account', 'account', 'Account'] : ['login', 'account', 'Sign in']);
  return items;
}

function desktopNavItems() {
  const u = state.user;
  const items = [
    ['feeds', 'feed', 'Feeds'],
    ['market', 'market', 'Marketplace'],
    ['community', 'forum', 'Community & Forum', state.community.attention || 0],
    ['knowledge', 'knowledge', 'Learn Hub'],
    ['hub', 'work', ['farmer', 'vendor'].includes(u?.role) ? 'Seller & Work Hub' : 'Work & Labor'],
  ];
  if (u?.role === 'officer') items.push(['inbox', 'office', 'Krishi Bhavan Portal']);
  else if (['farmer', 'mentor', 'vendor'].includes(u?.role)) items.push(['inbox', 'inbox', 'Krishi Bhavan Inbox', state.unread]);
  if (u?.role === 'consumer') items.push(['orders', 'orders', 'My Orders']);
  items.push(['ledger', 'ledger', 'Blockchain Ledger']);
  return items;
}

function renderChrome() {
  const u = state.user;
  document.body.classList.toggle('auth-only', !u);
  const sidebar = document.querySelector('.sidebar');
  const tabbar = $('#tabbar');
  const topbar = document.querySelector('.topbar');
  if (!u) {
    if (sidebar) sidebar.style.display = 'none';
    if (tabbar) { tabbar.innerHTML = ''; tabbar.style.display = 'none'; }
    if (topbar) topbar.style.display = 'none';
    return;
  }
  if (sidebar) sidebar.style.display = '';
  if (tabbar) tabbar.style.display = '';
  if (topbar) topbar.style.display = '';

  const seg = location.hash.replace(/^#\/?/, '').split('/')[0] || 'feeds';
  const cur = { messages: 'community', farmer: 'community', farm: 'hub', work: 'hub', officer: 'inbox', register: 'login' }[seg] || seg;

  $('#tabbar').innerHTML = mobileNavItems().map(([k, ico, label, badge]) => {
    const on = cur === k;
    return `<a href="#/${k}" class="${on ? 'active' : ''}" ${on ? 'aria-current="page"' : ''}>
      <span class="ico">${icon(ico)}</span><span class="label">${label}</span>
      ${badge ? `<span class="dot" aria-label="${badge} unread">${badge}</span>` : ''}</a>`;
  }).join('');

  const nb = $('#notif-btn'), nd = $('#notif-dot');
  if (nb && nd) {
    nb.href = ['farmer', 'mentor', 'vendor', 'officer'].includes(u?.role) ? '#/inbox' : '#/feeds';
    const count = (state.unread || 0) + (state.community.attention || 0);
    nd.hidden = !count;
    if (count) nd.textContent = count > 9 ? '9+' : String(count);
  }

  $('#sidebar-nav').innerHTML = desktopNavItems().map(([k, ico, label, badge]) => {
    const on = cur === k;
    return `<a href="#/${k}" class="${on ? 'active' : ''}" ${on ? 'aria-current="page"' : ''}>
      ${icon(ico)}<span>${label}</span>${badge ? `<span class="count">${badge}</span>` : ''}</a>`;
  }).join('');

  const sf = $('#sidebar-footer');
  if (u) {
    const roleName = ROLE_LABEL[u.role] || u.role;
    sf.innerHTML = `<a class="user-pill" href="#/account">${avatar(u, 'sm')}
      <span class="user-pill-info"><span class="user-pill-name"${ml(u.name)}>${esc(u.name)}</span>
        <span class="user-pill-meta">${esc(roleName)} · ${esc(u.district)}</span></span>${icon('chevron')}</a>
      ${state.installEvent ? `<button class="btn secondary small block" id="side-install">${icon('install')}Install App</button>` : ''}`;
    $('#side-install')?.addEventListener('click', promptInstall);
  } else {
    sf.innerHTML = `<a class="btn small block" href="#/login">Sign in / Join root</a>
      ${state.installEvent ? `<button class="btn secondary small block" id="side-install">${icon('install')}Install App</button>` : ''}`;
    $('#side-install')?.addEventListener('click', promptInstall);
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
    if (state.user) {
      if (state.admin?.isAdmin || state.user.role === 'admin') { location.href = '/admin/dashboard'; return; }
      location.hash = '#/feeds';
      return;
    }
    if (location.pathname !== '/login' && !location.hash.includes('reset-password')) {
      history.replaceState(null, '', '/login');
    }
    view.innerHTML = `
      <div class="auth">
        <img src="/root-logo.png" alt="root" class="auth-logo">
        <h1>Welcome back</h1>
        <p class="muted" style="text-align:center">Sign in to Root — Farmer &amp; Krishi Bhavan Network</p>
        <form class="form card section" id="f" novalidate>
          <div id="login-err" class="auth-error" role="alert" hidden></div>
          <div>
            <label for="email">Email</label>
            <input id="email" name="email" type="email" required autocomplete="email" inputmode="email" placeholder="you@example.com">
          </div>
          <div>
            <label for="pw">Password</label>
            <div class="pw-wrap">
              <input id="pw" name="password" type="password" required autocomplete="current-password" placeholder="Enter your password">
              <button type="button" class="pw-toggle" id="pw-toggle" aria-label="Show password">${icon('show')}</button>
            </div>
          </div>
          <button class="btn block" id="login-btn" type="submit">Sign in</button>
        </form>
        <p class="muted" style="text-align:center"><a href="#/forgot-password">Forgot password?</a></p>
        <p class="muted" style="text-align:center">New to root? <a href="#/register">Create an account</a></p>
      </div>`;

    const pwInput = $('#pw');
    const pwToggle = $('#pw-toggle');
    pwToggle.addEventListener('click', () => {
      const showing = pwInput.type === 'text';
      pwInput.type = showing ? 'password' : 'text';
      pwToggle.innerHTML = icon(showing ? 'show' : 'hide');
      pwToggle.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
    });

    const form = $('#f');
    const errBox = $('#login-err');
    const submitBtn = $('#login-btn');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errBox.hidden = true;
      errBox.textContent = '';
      const d = formData(form);
      const email = String(d.email || '').trim().toLowerCase();
      const password = String(d.password || '');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
        errBox.textContent = 'Please enter a valid email address.';
        errBox.hidden = false;
        return;
      }
      if (!password) {
        errBox.textContent = 'Please enter your password.';
        errBox.hidden = false;
        return;
      }
      submitBtn.disabled = true;
      submitBtn.textContent = 'Signing in…';
      try {
        const res = await api('/login', { method: 'POST', body: { email, password } });
        await authDone(res);
      } catch (err) {
        errBox.textContent = err.message || 'Sign in failed. Please try again.';
        errBox.hidden = false;
        submitBtn.disabled = false;
        submitBtn.textContent = 'Sign in';
      }
    });
  },

  async 'forgot-password'() {
    view.innerHTML = `
      <div class="auth">
        <img src="/root-logo.png" alt="root" class="auth-logo">
        <h1>Reset password</h1><p class="muted">Enter your email and we will send you a password reset link.</p>
        <form class="form card section" id="f">
          <div><label for="email">Email</label><input id="email" name="email" type="email" required autocomplete="email" inputmode="email"></div>
          <button class="btn block" type="submit">Send reset link</button>
        </form>
        <p class="muted" style="text-align:center"><a href="#/login">Back to sign in</a></p>
      </div>`;
    onSubmit($('#f'), async (d) => {
      await api('/forgot-password', {
        method: 'POST',
        body: { email: d.email, redirectTo: `${location.origin}/#/reset-password` },
      });
      toast('Reset link sent! Check your email.');
      location.hash = '#/login';
    });
  },

  async 'reset-password'() {
    const hashParams = new URLSearchParams(location.hash.split('?')[1] || location.hash.replace(/^#\/reset-password#?/, ''));
    const accessToken = hashParams.get('access_token') || '';
    const refreshToken = hashParams.get('refresh_token') || '';
    view.innerHTML = `
      <div class="auth">
        <img src="/root-logo.png" alt="root" class="auth-logo">
        <h1>Set new password</h1><p class="muted">Enter your new password below.</p>
        <form class="form card section" id="f">
          <div><label for="pw">New Password</label><input id="pw" name="password" type="password" minlength="6" required autocomplete="new-password"></div>
          <button class="btn block" type="submit">Update password</button>
        </form>
      </div>`;
    onSubmit($('#f'), async (d) => {
      await fetch('/api/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({ password: d.password, refreshToken }),
      }).then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || 'Failed to update password');
      });
      toast('Password updated! Please sign in.');
      location.hash = '#/login';
    });
  },

  async register() {
    view.innerHTML = `
      <div class="auth">
        <img src="/root-logo.png" alt="root" class="auth-logo">
        <h1>Join root</h1><p class="muted small">Choose your role in the Farmer &amp; Krishi Bhavan Network.</p>
        <form class="form card section" id="f">
          <div><label>I am a</label>
            <div class="chips" id="roles" style="margin:0;flex-wrap:wrap;overflow:visible">
              <button type="button" data-role="farmer" class="active">${icon('farm')}Farmer</button>
              <button type="button" data-role="consumer">${icon('market')}Buyer</button>
              <button type="button" data-role="vendor">${icon('seed')}Seed / Agri Vendor</button>
              <button type="button" data-role="mentor">${icon('mentor')}Mentor / Expert</button>
              <button type="button" data-role="officer">${icon('office')}Krishi Bhavan</button>
            </div><input type="hidden" name="role" id="role" value="farmer"></div>
          <div><label for="name">Full name</label><input id="name" name="name" required autocomplete="name"></div>
          <div class="two">
            <div><label for="district">District</label><input id="district" name="district" required placeholder="e.g. Thrissur" autocomplete="address-level2"></div>
            <div><label for="subDistrict">Sub-District / Panchayat</label><input id="subDistrict" name="subDistrict" placeholder="e.g. Chalakudy"></div>
          </div>
          <div><label for="place">Exact Farm / Store Place <span class="muted">(for nearby discovery)</span></label><input id="place" name="place" placeholder="e.g. Athirappilly Rd, Ward 4"></div>
          <div id="farm-row" class="form">
            <div><label for="farmName" id="farm-lbl">Farm name <span class="muted">(optional)</span></label><input id="farmName" name="farmName"></div>
            <div class="two"><div><label for="years">Years experience</label><input id="years" name="yearsFarming" type="number" inputmode="numeric" min="0" max="80" step="1" placeholder="e.g. 12"></div>
            <div><label for="crops" id="crops-lbl">Crop types</label><input id="crops" name="crops" placeholder="Paddy, banana, pepper"></div></div>
          </div>
          <div id="code-row" hidden><label for="officerCode">Krishi Bhavan Officer code</label><input id="officerCode" name="officerCode" placeholder="Ask your department admin"></div>
          <div><label for="email">Email</label><input id="email" name="email" type="email" required autocomplete="email" inputmode="email"></div>
          <div><label for="pw">Password</label><input id="pw" name="password" type="password" minlength="6" required autocomplete="new-password"></div>
          <button class="btn block" type="submit">Create account</button>
          ${online() ? '' : '<p class="small muted">Buyers get a ₳ 1,000 demo wallet credit to test escrow checkout.</p>'}
        </form>
        <p class="muted" style="text-align:center">Already registered? <a href="#/login">Sign in</a></p>
      </div>`;
    $('#roles').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const r = b.dataset.role;
      $('#role').value = r;
      [...$('#roles').children].forEach((x) => x.classList.toggle('active', x === b));
      $('#farm-row').hidden = !['farmer', 'vendor', 'mentor'].includes(r);
      $('#code-row').hidden = r !== 'officer';
      $('#farm-lbl').innerHTML = (r === 'vendor' ? 'Store / Nursery name' : r === 'mentor' ? 'Organization / Farm' : 'Farm name') + ' <span class="muted">(optional)</span>';
      $('#crops-lbl').textContent = r === 'vendor' ? 'Seeds / Equipment sold' : r === 'mentor' ? 'Areas of expertise' : 'Crop types';
    });
    onSubmit($('#f'), async (d) => authDone(await api('/register', { method: 'POST', body: d })));
  },

  async account() {
    const u = state.user;
    if (!u) return (location.hash = '#/login');
    const roleLabel = ROLE_LABEL[u.role] || u.role;
    const showBal = ['farmer', 'vendor'].includes(u.role) || (u.role === 'consumer' && !online());
    view.innerHTML = `
      <div class="card profile"><div class="avatar" aria-hidden="true"${ml(u.name)}>${esc(initial(u.name))}</div>
        <div><h2 style="margin:0"${ml(u.name)}>${esc(u.name)}${u.veteran ? ` ${veteranBadge(u)}` : ''}</h2>
          <div class="muted small">${esc(roleLabel)} · ${esc([u.place, u.subDistrict, u.district].filter(Boolean).join(', '))}</div>
          <div class="muted small">${esc(u.email)}</div></div></div>
      ${showBal ? `<div class="card section balance"><div class="mi">${icon('wallet')}</div><div><div class="muted small">${u.role === 'consumer' ? 'Demo wallet balance' : 'Earnings released from escrow'}</div>
        <div class="price" style="font-size:1.6rem">${money(u.balance)}</div></div></div>` : ''}
      <div class="card flush section menu">
        ${['farmer', 'mentor', 'vendor'].includes(u.role) ? `<a href="#/farmer/${u.id}"><span class="mi">${icon('account')}</span><span>Public profile</span>${icon('chevron', 'chev')}</a>` : ''}
        ${['farmer', 'mentor'].includes(u.role) ? `<a href="#/messages"><span class="mi">${icon('message')}</span><span>Messages</span>${state.community.attention ? `<span class="count">${state.community.attention}</span>` : ''}${icon('chevron', 'chev')}</a>` : ''}
        ${['farmer', 'vendor'].includes(u.role) ? `<a href="#/hub"><span class="mi">${icon('work')}</span><span>Seller &amp; Work Hub</span>${icon('chevron', 'chev')}</a>` : ''}
        ${u.role === 'officer' ? `<a href="#/inbox"><span class="mi">${icon('office')}</span><span>Krishi Bhavan Portal</span>${icon('chevron', 'chev')}</a>` : ''}
        <button id="profile-btn"><span class="mi">${icon('edit')}</span><span>Edit profile &amp; location</span>${icon('chevron', 'chev')}</button>
        <button id="wallet-btn"><span class="mi">${icon('key')}</span><span>Blockchain wallet</span>${icon('chevron', 'chev')}</button>
        <a href="#/ledger"><span class="mi">${icon('ledger')}</span><span>Ledger explorer</span>${icon('chevron', 'chev')}</a>
        <a href="#/knowledge"><span class="mi">${icon('knowledge')}</span><span>Learn Hub</span>${icon('chevron', 'chev')}</a>
        ${state.installEvent ? `<button id="install-btn"><span class="mi">${icon('install')}</span><span>Install app</span>${icon('chevron', 'chev')}</button>` : ''}
        <button id="logout-btn" class="danger"><span class="mi">${icon('logout')}</span><span>Sign out</span>${icon('chevron', 'chev')}</button>
      </div>`;
    $('#logout-btn').addEventListener('click', () => logout());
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
    const curTab = officer && tab === 'directory' ? 'directory' : 'notices';

    view.innerHTML = `
      <div class="page-head"><div><h1>${officer ? 'Krishi Bhavan Official Portal' : 'Krishi Bhavan Inbox'}</h1>
        <p class="muted small">${officer ? `Dashboard, member directory &amp; official notices for ${esc(state.user.district)}.` : `Official updates from Krishi Bhavan, ${esc(state.user.district)}.`}</p></div>
        ${officer ? `<button class="btn fab" id="compose">${icon('edit')}Publish notice / poster</button>` : ''}</div>
      <div id="officer-stats"></div>
      ${officer ? `<nav class="segmented section" aria-label="Portal tabs">
        <a href="#/inbox/notices" class="${curTab === 'notices' ? 'active' : ''}">${icon('inbox')}Published Notices</a>
        <a href="#/inbox/directory" class="${curTab === 'directory' ? 'active' : ''}">${icon('users')}Member Directory</a>
      </nav>` : ''}
      <div id="inbox-body" class="section"></div>`;

    if (officer) {
      api('/officer/stats').then((s) => {
        const el = $('#officer-stats');
        if (!el) return;
        el.innerHTML = `<div class="stats">
          <div class="card stat"><div class="k">Registered farmers</div><div class="v">${s.farmers}</div></div>
          <div class="card stat"><div class="k">Active listings</div><div class="v">${s.activeListings}</div></div>
          <div class="card stat"><div class="k">Notices / Alerts</div><div class="v">${s.notices} (${s.alerts} alert${s.alerts === 1 ? '' : 's'})</div></div>
          <div class="card stat"><div class="k">Vendors &amp; Mentors</div><div class="v">${s.vendors + s.mentors}</div></div>
        </div>`;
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
      view.innerHTML = `<a href="#/knowledge" class="btn secondary small">${icon('back')}Learn Hub</a>
        <article class="card section article">
          <div class="row"><span class="tag ${a.type === 'seed' ? 'amber' : 'blue'}">${a.type === 'seed' ? 'Seed variety' : 'Planting method'}</span>
            ${a.subtype ? `<span class="tag">${esc(a.subtype)}</span>` : ''}<span class="muted small">${esc(a.crop)}</span></div>
          <h1 style="margin-top:.5rem">${esc(a.title)}</h1><p class="muted">${esc(a.summary)}</p>
          ${a.videoUrl ? (navigator.onLine
            ? `<div class="video-box"><iframe src="${esc(a.videoUrl)}" title="${esc(a.videoTitle || a.title)}" loading="lazy" allowfullscreen></iframe></div>`
            : `<div class="banner slim">${icon('video')}<span>Video tutorial (${esc(a.videoTitle || a.title)}) requires an internet connection. Step-by-step guide below works offline.</span></div>`) : ''}
          ${a.steps?.length ? `<h3>Step-by-step guide</h3><ol class="steps-list">${a.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}
          <h3>Detailed notes</h3>
          <ul>${a.body.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
          <p class="small muted">Varieties and practices vary by region and season. Confirm with your local Krishi Bhavan before buying seed or inputs.</p>
        </article>`;
      return;
    }
    let type = '';
    view.innerHTML = `<h1>Learn Hub</h1>
      <p class="muted small">High-yield, hybrid &amp; native seed varieties, and modern planting methods (cached offline once opened).</p>
      <div class="section search">${icon('search')}<input id="kq" type="search" placeholder="Search rice, SRI, drip, IPM, native seeds…" aria-label="Search articles"></div>
      <div class="chips" id="ktabs"><button data-t="" class="active">All</button><button data-t="seed">${icon('seed')}Seed Varieties</button><button data-t="technique">${icon('sliders')}Planting Methods</button></div>
      <div id="klist" class="list two-col section"></div>`;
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
};

// ---------------- components ----------------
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

async function authDone(res) {
  persistSession(res);
  await refreshUser();
  try { state.meta = await api('/meta'); } catch {}
  const admin = res.admin || state.admin;
  toast(`Welcome, ${state.user.name}`);
  if (admin?.isAdmin || state.user?.role === 'admin') {
    location.href = '/admin/dashboard';
    return;
  }
  history.replaceState(null, '', '/');
  location.hash = { farmer: '#/feeds', consumer: '#/market', officer: '#/inbox', vendor: '#/hub', mentor: '#/community' }[state.user.role] || '#/feeds';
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
  const pathRoute = location.pathname.replace(/^\/+|\/+$/g, '');
  let [, name = '', arg] = location.hash.replace(/^#/, '').split('/');
  if (!name) {
    if (['login', 'register', 'forgot-password', 'reset-password'].includes(pathRoute)) {
      name = pathRoute;
    } else {
      name = 'feeds';
    }
  }
  const publicViews = new Set(['login', 'register', 'forgot-password', 'reset-password']);
  if (!state.user && !publicViews.has(name)) {
    history.replaceState(null, '', '/login');
    location.hash = '#/login';
    return;
  }
  const fn = views[name] || views.feeds;
  state.cleanups.splice(0).forEach((f) => f());
  const fresh = view.cloneNode(false);
  view.replaceWith(fresh);
  view = fresh;
  closeModal();
  renderChrome();
  window.scrollTo(0, 0);
  try { await fn(arg && decodeURIComponent(arg)); } catch (e) { view.innerHTML = `<div class="empty card">${esc(e.message)}</div>`; }
  if (['farmer', 'mentor'].includes(state.user?.role)) refreshCommunity().then(renderChrome);
}

window.addEventListener('hashchange', route);
(async () => {
  syncOnline();
  try { state.meta = await api('/meta'); } catch { /* offline: defaults */ }
  await refreshUser();
  const pathRoute = location.pathname.replace(/^\/+|\/+$/g, '');
  if (!state.user && !['register', 'forgot-password', 'reset-password'].includes(pathRoute) && !location.hash.startsWith('#/reset-password') && !location.hash.startsWith('#/register') && !location.hash.startsWith('#/forgot-password')) {
    if (location.pathname !== '/login') history.replaceState(null, '', '/login');
    location.hash = '#/login';
  } else if (state.user && pathRoute === 'login') {
    if (state.admin?.isAdmin || state.user.role === 'admin') {
      location.href = '/admin/dashboard';
      return;
    }
    history.replaceState(null, '', '/');
    location.hash = '#/feeds';
  }
  route();
})();
