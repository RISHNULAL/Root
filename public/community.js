'use strict';
// root community: feeds, forum Q&A, mentorship, seed exchange, directory, and messages.
// Loaded before app.js; uses its helpers ($, esc, api, icon, ml, ...) at call time.

const POST_TYPES = {
  official: ['Krishi Bhavan', 'badge-official', 'office'],
  update: ['Update', 'blue', 'update'],
  seed: ['Seed poster', 'amber', 'seed'],
  method: ['Method', '', 'sliders'],
};
const ROLE_LABEL = { user: 'Member', admin: 'Developer / Admin', farmer: 'Member', consumer: 'Member', officer: 'Krishi Bhavan', mentor: 'Mentor', vendor: 'Member', developer: 'Developer / Admin' };
const THREAD_STATUS = { pending: ['Pending', 'amber'], active: ['Active', ''], declined: ['Declined', 'grey'], cancelled: ['Cancelled', 'grey'], ended: ['Ended', 'grey'] };

function parseYouTubeId(raw) {
  if (!raw || typeof raw !== 'string') return null;
  let u;
  try { u = new URL(raw.trim()); } catch { return null; }
  const host = u.hostname.replace(/^www\.|^m\./, '').toLowerCase();
  let id = null;
  if (host === 'youtu.be') id = u.pathname.slice(1).split('/')[0];
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (u.pathname === '/watch') id = u.searchParams.get('v');
    else {
      const m = u.pathname.match(/^\/(?:shorts|embed|live)\/([^/?#]+)/);
      if (m) id = m[1];
    }
  }
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
}

function youtubeCard(url, title = 'Watch video') {
  const id = parseYouTubeId(url);
  if (!id) return '';
  const watchUrl = `https://www.youtube.com/watch?v=${id}`;
  const thumb = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  return `<div class="yt-card" data-yt-id="${id}">
    <div class="yt-slot">
      <button type="button" class="yt-thumb-wrap" data-yt-play="${id}" aria-label="Play ${esc(title)}">
        <img src="${thumb}" alt="${esc(title)}" loading="lazy" decoding="async">
        <span class="yt-play"><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg></span></span>
      </button>
    </div>
    <div class="yt-bar">
      <span class="yt-label">${icon('video')}${esc(window.rootI18n?.t?.('video_label', 'YouTube Video') || 'YouTube Video')}</span>
      <a class="btn secondary small" href="${esc(watchUrl)}" target="_blank" rel="noopener noreferrer">${esc(window.rootI18n?.t?.('watch_youtube', 'Watch on YouTube') || 'Watch on YouTube')}${icon('external')}</a>
    </div>
  </div>`;
}

function featuredVideosHtml(videos = [], { compact = false, title = 'Curated Agriculture Videos', subtitle = 'Play tutorials directly inside root or watch on YouTube.', canAdd = false } = {}) {
  if (!videos.length && !canAdd) return '';
  const list = compact ? videos.slice(0, 4) : videos;
  return `<section class="featured-videos ${compact ? 'compact' : 'section'}" aria-label="${esc(title)}">
    <div class="fv-head">
      <div>
        <h2>${esc(title)}</h2>
        ${subtitle ? `<p class="muted small" style="margin:.1rem 0 0">${esc(subtitle)}</p>` : ''}
      </div>
      <div class="row" style="gap:.4rem">
        ${canAdd ? `<button type="button" class="btn secondary small" data-add-fvid="1">${icon('plus')}Add video</button>` : ''}
        ${compact ? `<a class="link small" href="#/knowledge">${esc(window.rootI18n?.t?.('see_all', 'See all →') || 'See all →')}</a>` : ''}
      </div>
    </div>
    <div class="fv-grid ${compact ? 'scroller' : ''}">
      ${list.map((v) => `
        <article class="card fv-card">
          ${youtubeCard(v.youtubeUrl || `https://www.youtube.com/watch?v=${v.youtubeId}`, v.title)}
          <div class="fv-body">
            <div class="row spread" style="gap:.35rem">
              <span class="tag">${esc(v.topic || 'Agriculture')}</span>
              ${v.channel ? `<span class="muted small">${esc(v.channel)}</span>` : ''}
            </div>
            <h3>${esc(v.title)}</h3>
          </div>
        </article>`).join('')}
    </div>
  </section>`;
}

function addFeaturedVideoSheet(onDone) {
  openModal(`<h2>Add Featured Agriculture Video</h2>
    <p class="muted small">Paste any YouTube link (watch, youtu.be, or shorts). It appears in Learn Hub and Home.</p>
    <form class="form" id="fvf">
      <div><label for="fv-title">Video title</label><input id="fv-title" name="title" required maxlength="140" placeholder="e.g. Drip Fertigation Setup for Banana"></div>
      <div class="two">
        <div><label for="fv-topic">Topic</label><input id="fv-topic" name="topic" maxlength="40" value="SRI Paddy" placeholder="e.g. Soil Testing"></div>
        <div><label for="fv-chan">Channel / Source <span class="muted">(optional)</span></label><input id="fv-chan" name="channel" maxlength="60" placeholder="e.g. KAU Kerala"></div>
      </div>
      <div><label for="fv-url">YouTube Video URL</label><input id="fv-url" name="youtubeUrl" type="url" required placeholder="https://www.youtube.com/watch?v=..."></div>
      <div id="fv-prev" class="yt-preview-host"></div>
      <button class="btn block" type="submit">${icon('plus')}Save featured video</button>
    </form>`);
  const f = $('#fvf');
  const prev = $('#fv-prev');
  bindYouTubePlayers(prev);
  f.youtubeUrl.addEventListener('input', () => {
    const val = f.youtubeUrl.value.trim();
    const id = parseYouTubeId(val);
    prev.innerHTML = id ? youtubeCard(val, 'Preview') : val ? '<p class="small bad" style="margin:0">Enter a valid YouTube link.</p>' : '';
  });
  onSubmit(f, async (d) => {
    if (!parseYouTubeId(d.youtubeUrl)) throw new Error('Enter a valid YouTube URL');
    const r = await api('/featured-videos', { method: 'POST', body: d });
    state.settings.featuredVideos = r.featuredVideos;
    closeModal(); toast('Featured video added'); onDone?.(r.featuredVideos);
  });
}

const INTEREST_FIELDS = [
  'Paddy', 'Banana', 'Coconut', 'Spices', 'Vegetables', 'Organic',
  'Drip Irrigation', 'Soil Testing', 'Pest Control', 'Polyhouse', 'Dairy', 'Machinery',
];

const prefsStore = (() => {
  const KEY = 'root_prefs';
  const load = () => {
    try { return { interests: [], recentViews: [], searches: [], ...JSON.parse(localStorage.getItem(KEY) || '{}') }; }
    catch { return { interests: [], recentViews: [], searches: [] }; }
  };
  const save = (p) => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch {} };
  return {
    get: load,
    setInterests(list) { const p = load(); p.interests = list; save(p); },
    addView(kind, id, category, tags = []) {
      const p = load();
      p.recentViews = [{ kind, id, category, tags, at: Date.now() }, ...(p.recentViews || []).filter((v) => !(v.kind === kind && v.id === id))].slice(0, 30);
      save(p);
    },
    addSearch(q) {
      const t = String(q || '').trim();
      if (!t) return;
      const p = load();
      p.searches = [t, ...(p.searches || []).filter((x) => x !== t)].slice(0, 15);
      save(p);
    },
    queryParams() {
      const p = load();
      const interests = [...new Set([...(state.user?.interests || []), ...(p.interests || [])])];
      const recentCats = [...new Set((p.recentViews || []).map((v) => v.category).filter(Boolean))].slice(0, 6);
      const out = { personalized: 'true' };
      if (interests.length) out.interests = interests.join(',');
      if (recentCats.length) out.recentCategories = recentCats.join(',');
      return out;
    },
  };
})();

function formatViews(n) {
  const v = Number(n) || 0;
  const tr = window.rootI18n?.t;
  const vw = tr ? tr('views_word', 'views') : 'views';
  const v1 = tr ? tr('view_word', 'view') : 'view';
  const nw = tr ? tr('new_word', 'New') : 'New';
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1).replace(/\.0$/, '')}M ${vw}`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(1).replace(/\.0$/, '')}K ${vw}`;
  return v ? `${v} ${v === 1 ? v1 : vw}` : nw;
}

function trackInteraction(kind, { id = '', category = '', tags = [], q = '' } = {}) {
  if (kind === 'search') prefsStore.addSearch(q);
  else prefsStore.addView(kind, id, category, tags);
  if (!state.token) return;
  if (kind === 'video' && id) {
    api(`/videos/${encodeURIComponent(id)}/view`, { method: 'POST', body: {} }).catch(() => {});
  } else {
    api('/interactions', { method: 'POST', body: { kind, itemId: id, category, tags, q } }).catch(() => {});
  }
}

function isShortVideo(v) {
  return v?.type === 'short' || /\/shorts\//i.test(String(v?.youtubeUrl || ''));
}

function isUploadedVideo(v) {
  return v?.mediaKind === 'upload' || Boolean(v?.videoUrl);
}

function formatCountShort(n) {
  const v = Number(n) || 0;
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(v);
}

function videoAuthorOf(v) {
  if (v?.author?.name) return v.author;
  return {
    id: null,
    name: v?.channelTitle || 'root Creator',
    role: 'farmer',
    district: v?.district || 'Kerala',
    subDistrict: v?.subDistrict || '',
  };
}

function nativePlayerMediaHtml(v) {
  const id = v.videoId || v.youtubeId || parseYouTubeId(v.youtubeUrl || '');
  if (isUploadedVideo(v)) {
    return `<video class="nv-video" src="${esc(v.videoUrl)}" autoplay muted loop playsinline preload="metadata"></video>`;
  }
  const fallbackThumb = `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
  const thumb = v.thumbnail || fallbackThumb;
  return `<img class="yt-inline-thumb" src="${esc(thumb)}" alt="${esc(v.title)}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${fallbackThumb}'">`;
}

const PREVIEW_SECONDS = 60;

// Lightweight playback timestamp tracker shared between Home previews and Learn Hub.
const playbackTimestamps = (() => {
  const mem = {};
  const KEY = 'root_vid_ts';
  try { Object.assign(mem, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* ignore */ }
  let saveTimer = null;
  const flush = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* ignore */ }
    }, 600);
  };
  return {
    get(id) { return Math.max(0, Math.round(Number(mem[id]) || 0)); },
    set(id, sec) {
      if (!id) return;
      mem[id] = Math.max(0, Number(sec) || 0);
      flush();
    },
  };
})();

function formatTimestamp(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

let ytApiPromise = null;
function loadYouTubeAPI() {
  if (window.YT && typeof window.YT.Player === 'function') return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;
  ytApiPromise = new Promise((resolve) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    const timer = setTimeout(() => resolve(null), 5000);
    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(timer);
      if (typeof prevReady === 'function') { try { prevReady(); } catch { /* ignore */ } }
      resolve(window.YT || null);
    };
    if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      s.async = true;
      s.onerror = () => { clearTimeout(timer); resolve(null); };
      document.head.appendChild(s);
    }
  });
  return ytApiPromise;
}

function feedVideoCard(v) {
  const id = v.videoId || v.youtubeId || parseYouTubeId(v.youtubeUrl || '');
  if (!id) return '';
  const isShort = isShortVideo(v);
  const author = videoAuthorOf(v);
  const cat = v.category || v.topic || 'Agriculture';
  const fKey = v.followTargetId || author.id || `ch:${cat.toLowerCase()}`;
  const isSelf = Boolean(state.user && author.id && state.user.id === author.id);
  const loc = [author.subDistrict, author.district].filter(Boolean).join(', ') || 'Kerala';
  const learnHref = `#learn?video=${encodeURIComponent(id)}&t=${playbackTimestamps.get(id)}`;
  return `<article class="card post nv-card ${isShort ? 'is-short' : 'is-video is-preview'}" data-autoplay-card data-preview="${isShort ? '0' : '1'}" data-yt-id="${esc(id)}" data-media-kind="${isUploadedVideo(v) ? 'upload' : 'youtube'}" data-vid-url="${esc(v.videoUrl || '')}" data-vid-id="${esc(id)}" data-vid-cat="${esc(cat)}" data-vid-tags="${esc((v.tags || []).join(','))}">
    <header class="post-head">
      ${avatar(author)}
      <div class="ph-main">
        <div class="ph-name">
          ${author.id ? nameLine(author) : `<span class="who"${ml(author.name)}>${esc(author.name)}</span>`}
          ${roleBadge(author)}
        </div>
        <div class="muted small">${esc(loc)} · ${esc(formatViews(v.views))}</div>
      </div>
      ${!isSelf ? `<button type="button" class="follow-pill ${v.following ? 'is-following' : ''}" data-follow="${esc(fKey)}">${v.following ? 'Following' : 'Follow'}</button>` : ''}
      ${v.canDelete ? `<button type="button" class="icon-btn" data-del-vid="${esc(id)}" aria-label="Delete video">${icon('trash')}</button>` : ''}
    </header>
    <div class="nv-stage ${isShort ? 'is-short' : 'is-video'}">
      <div class="nv-slot ${isShort ? 'is-short' : 'is-video'}">
        <div class="nv-media" data-yt-media>${nativePlayerMediaHtml(v)}</div>
        ${!isShort ? `<span class="nv-preview-badge">Preview · ${formatTimestamp(PREVIEW_SECONDS)}</span>` : ''}
        <button type="button" class="nv-shield" data-nv-toggle aria-label="Play or pause video">
          <span class="nv-pulse" aria-hidden="true">${icon('play')}</span>
        </button>
        ${!isShort ? `<div class="nv-preview-ended" data-preview-ended hidden>
          <span class="nv-pe-label">Preview ended · ${formatTimestamp(PREVIEW_SECONDS)}</span>
          <a class="btn small nv-pe-cta" href="${learnHref}" data-continue-vid="${esc(id)}">Continue Watching in Learn Hub →</a>
          <button type="button" class="nv-pe-replay" data-replay-preview="${esc(id)}">Replay preview</button>
        </div>` : ''}
        <button type="button" class="yt-mute-btn" data-yt-mute="${esc(id)}" aria-pressed="false" aria-label="Unmute video" title="Mute / Unmute">
          ${icon('volumeOff')}
        </button>
        <div class="nv-progress ${isShort ? '' : 'is-live-bar'}" aria-hidden="true"><span data-prog-fill></span></div>
      </div>
    </div>
    <div class="post-actions">
      <button type="button" class="icon-btn like ${v.liked ? 'on' : ''}" data-vlike="${esc(id)}" aria-pressed="${Boolean(v.liked)}" aria-label="Like">${icon('heart')}</button>
      <button type="button" class="icon-btn" data-vcomments="${esc(id)}" aria-label="Comments">${icon('comment')}</button>
      <button type="button" class="icon-btn" data-vshare="${esc(id)}" aria-label="Share">${icon('share')}</button>
      <span class="likes small" data-vlikes="${esc(id)}">${v.likes ? `<b>${v.likes}</b> like${v.likes === 1 ? '' : 's'}` : ''}</span>
      <button type="button" class="icon-btn save ${v.saved ? 'on' : ''}" data-vsave="${esc(id)}" aria-pressed="${Boolean(v.saved)}" aria-label="Save">${icon('bookmark')}</button>
    </div>
    <p class="caption"${ml(v.title)}>
      ${author.id ? `<a class="who" href="#/farmer/${esc(author.id)}">${esc(author.name)}</a>` : `<span class="who">${esc(author.name)}</span>`}
      ${esc(v.title)}
    </p>
    <div class="row spread tags" style="padding:0 1rem .75rem;gap:.5rem">
      <div class="row" style="gap:.35rem">
        <span class="tag grey">#${esc(cat.replace(/\s+/g, ''))}</span>
        ${v.commentCount ? `<button type="button" class="link muted small" data-vcomments="${esc(id)}">${v.commentCount} comment${v.commentCount === 1 ? '' : 's'}</button>` : ''}
      </div>
      ${!isShort ? `<a class="btn small watch-full-btn" href="${learnHref}" data-continue-vid="${esc(id)}">Continue Watching →</a>` : ''}
    </div>
  </article>`;
}

async function videoCommentsSheet(videoId, onCount) {
  const data = await api(`/videos/${encodeURIComponent(videoId)}/comments`);
  const row = (c) => `<li class="c-row" id="vc-${esc(c.id)}">${avatar(c.author, 'sm')}<div class="c-body"><p${ml(c.text)}>${c.author?.id ? `<a class="who" href="#/farmer/${esc(c.author.id)}" data-close${ml(c.author.name)}>${esc(c.author.name)}</a>` : `<b class="who">${esc(c.author?.name || 'Member')}</b>`} ${roleBadge(c.author || {})} ${esc(c.text)}</p>
    <span class="muted small">${ago(c.createdAt)}</span>${c.canDelete ? ` <button class="link muted small" data-del-vc="${esc(c.id)}">Delete</button>` : ''}</div></li>`;
  openModal(`<h2>Comments</h2>
    <ul class="c-list" id="vclist">${data.comments.length ? data.comments.map(row).join('') : '<li class="muted small c-empty">No comments yet. Share a tip or question!</li>'}</ul>
    ${state.user ? `<form class="composer" id="vcf"><textarea name="text" rows="1" maxlength="500" placeholder="Add a comment…" aria-label="Comment" required></textarea>
      <button class="btn small" type="submit" aria-label="Post comment">${icon('send')}</button></form>` : '<a class="btn block secondary" href="#/login" data-close>Sign in to comment</a>'}`, { close: false });
  let count = data.commentCount;
  const list = $('#vclist');
  const sync = () => onCount?.(count);
  list.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-del-vc]'); if (!b || !confirm('Delete this comment?')) return;
    try {
      const r = await api(`/videos/${encodeURIComponent(videoId)}/comments/${encodeURIComponent(b.dataset.delVc)}`, { method: 'DELETE' });
      $(`#vc-${b.dataset.delVc}`)?.remove();
      count = r.commentCount ?? Math.max(0, count - 1);
      sync();
    } catch (err) { toast(err.message, true); }
  });
  const f = $('#vcf');
  if (!f) return;
  autogrow(f.text);
  onSubmit(f, async (d) => {
    const c = await api(`/videos/${encodeURIComponent(videoId)}/comments`, { method: 'POST', body: d });
    list.querySelector('.c-empty')?.remove();
    list.insertAdjacentHTML('beforeend', row(c));
    f.reset(); f.text.style.height = '';
    list.lastElementChild.scrollIntoView({ block: 'nearest' });
    count++; sync();
  });
}

function bindNativePlayers(container, { threshold = 0.55, root = null, videosMap = new Map() } = {}) {
  let activeCard = null;
  let activeYtPlayer = null;
  let activeTick = null;
  let activeElapsed = 0;
  const vc = () => window.videoController || null;
  const isMutedGlobal = () => (vc() ? vc().isMuted() : true);
  const setMutedGlobal = (m) => { if (vc()) vc().setMuted(m); };
  const viewedIds = new Set();
  const ratios = new Map();

  const stopTracking = () => {
    if (activeTick) { clearInterval(activeTick); activeTick = null; }
  };

  const destroyYtPlayer = () => {
    if (activeYtPlayer) {
      try { activeYtPlayer.destroy(); } catch { /* ignore */ }
      activeYtPlayer = null;
    }
  };

  const updateProgressBar = (card, sec) => {
    const fill = card?.querySelector('[data-prog-fill]');
    if (!fill || card?.dataset.preview !== '1') return;
    const pct = Math.min(100, Math.max(0, (sec / PREVIEW_SECONDS) * 100));
    fill.style.width = `${pct}%`;
  };

  const syncContinueLinks = (card, id, sec) => {
    const rounded = Math.max(0, Math.round(sec));
    const href = `#learn?video=${encodeURIComponent(id)}&t=${rounded}`;
    card?.querySelectorAll('[data-continue-vid]').forEach((a) => { a.setAttribute('href', href); });
  };

  const getCardCurrentTime = (card) => {
    if (!card) return 0;
    const id = card.dataset.ytId;
    if (card.dataset.mediaKind === 'upload') {
      const vid = card.querySelector('video');
      if (vid && Number.isFinite(vid.currentTime)) return vid.currentTime;
    } else if (activeCard === card && activeYtPlayer && typeof activeYtPlayer.getCurrentTime === 'function') {
      try {
        const t = Number(activeYtPlayer.getCurrentTime());
        if (Number.isFinite(t) && t >= 0) return t;
      } catch { /* fallback to activeElapsed */ }
    }
    return activeCard === card ? activeElapsed : playbackTimestamps.get(id);
  };

  const postCmd = (iframe, func, args = []) => {
    try {
      iframe?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
    } catch { /* ignore cross-origin postMessage errors */ }
  };

  const syncMuteBtn = (card, muted) => {
    const btn = card?.querySelector('[data-yt-mute]');
    if (!btn) return;
    btn.setAttribute('aria-pressed', String(!muted));
    btn.setAttribute('aria-label', muted ? 'Unmute video' : 'Mute video');
    const target = btn.querySelector('.mute-ico') || btn;
    target.innerHTML = icon(muted ? 'volumeOff' : 'volumeOn');
    btn.classList.toggle('is-unmuted', !muted);
  };

  const showPulse = (card, icoName) => {
    const p = card?.querySelector('.nv-pulse');
    if (!p) return;
    p.innerHTML = icon(icoName);
    p.classList.remove('go');
    void p.offsetWidth;
    p.classList.add('go');
  };

  const restoreCard = (card) => {
    stopTracking();
    const id = card?.dataset.ytId;
    if (id && card?.dataset.preview === '1' && activeCard === card) {
      const cur = getCardCurrentTime(card);
      if (cur > 0) playbackTimestamps.set(id, cur);
    }
    destroyYtPlayer();
    const media = card?.querySelector('[data-yt-media]');
    if (!media) return;
    const kind = card.dataset.mediaKind;
    if (kind === 'upload') {
      const vid = media.querySelector('video');
      if (vid) { vid.pause(); vid.muted = true; }
    } else if (media.dataset.thumbHtml) {
      const oldFrame = media.querySelector('iframe');
      if (oldFrame) postCmd(oldFrame, 'pauseVideo');
      media.innerHTML = media.dataset.thumbHtml;
    }
    const endedEl = card.querySelector('[data-preview-ended]');
    if (endedEl) endedEl.hidden = true;
    card.classList.remove('is-playing', 'is-paused', 'is-preview-done');
    syncMuteBtn(card, true);
  };

  const endPreview = (card) => {
    stopTracking();
    if (!card || activeCard !== card) return;
    const id = card.dataset.ytId;
    playbackTimestamps.set(id, PREVIEW_SECONDS);
    updateProgressBar(card, PREVIEW_SECONDS);
    syncContinueLinks(card, id, PREVIEW_SECONDS);
    const endedEl = card.querySelector('[data-preview-ended]');
    if (card.dataset.mediaKind === 'upload') {
      const vid = card.querySelector('video');
      if (vid) { vid.pause(); vid.muted = true; }
    } else if (activeYtPlayer && typeof activeYtPlayer.pauseVideo === 'function') {
      try { activeYtPlayer.pauseVideo(); activeYtPlayer.mute(); } catch { /* ignore */ }
    } else {
      postCmd(card.querySelector('iframe'), 'pauseVideo');
      postCmd(card.querySelector('iframe'), 'mute');
    }
    syncMuteBtn(card, true);
    card.classList.add('is-paused', 'is-preview-done');
    if (endedEl) endedEl.hidden = false;
  };

  const startTracking = (card) => {
    stopTracking();
    if (!card || card.dataset.preview !== '1') return;
    const id = card.dataset.ytId;
    activeTick = setInterval(() => {
      if (activeCard !== card || card.classList.contains('is-paused')) return;
      let sec = activeElapsed + 0.5;
      if (card.dataset.mediaKind === 'upload') {
        const vid = card.querySelector('video');
        if (vid && Number.isFinite(vid.currentTime)) sec = vid.currentTime;
      } else if (activeYtPlayer && typeof activeYtPlayer.getCurrentTime === 'function') {
        try {
          const ytT = Number(activeYtPlayer.getCurrentTime());
          if (Number.isFinite(ytT) && ytT > 0) sec = ytT;
        } catch { /* keep elapsed fallback */ }
      }
      activeElapsed = sec;
      playbackTimestamps.set(id, sec);
      updateProgressBar(card, sec);
      syncContinueLinks(card, id, sec);
      if (sec >= PREVIEW_SECONDS) endPreview(card);
    }, 500);
  };

  const activateCard = (card) => {
    if (activeCard === card) return;
    if (activeCard) restoreCard(activeCard);
    if (!card) {
      activeCard = null;
      vc()?.setActive(null, null);
      return;
    }
    // Pause & mute every other video/audio track across the entire page before starting newCard.
    vc()?.setActive(card, () => {
      if (activeCard === card) {
        restoreCard(card);
        activeCard = null;
      }
    });
    activeCard = card;
    activeElapsed = 0;
    const id = card.dataset.ytId;
    const media = card.querySelector('[data-yt-media]');
    const isPreview = card.dataset.preview === '1';
    if (!id || !media) return;
    const endedEl = card.querySelector('[data-preview-ended]');
    if (endedEl) endedEl.hidden = true;
    const muted = isMutedGlobal();
    updateProgressBar(card, 0);

    if (card.dataset.mediaKind === 'upload') {
      const vid = media.querySelector('video');
      if (vid) {
        vid.muted = muted;
        if (isPreview) vid.currentTime = 0;
        const p = vid.play();
        if (p && typeof p.catch === 'function') p.catch(() => { vid.muted = true; vid.play().catch(() => {}); });
        if (isPreview && !vid.dataset.prevBound) {
          vid.dataset.prevBound = '1';
          vid.addEventListener('timeupdate', () => {
            if (activeCard !== card || card.dataset.preview !== '1') return;
            activeElapsed = vid.currentTime;
            playbackTimestamps.set(id, vid.currentTime);
            updateProgressBar(card, vid.currentTime);
            syncContinueLinks(card, id, vid.currentTime);
            if (vid.currentTime >= PREVIEW_SECONDS) endPreview(card);
          });
        }
      }
    } else {
      if (!media.dataset.thumbHtml) media.dataset.thumbHtml = media.innerHTML;
      const iframeId = `nv-yt-${Math.random().toString(36).slice(2, 9)}`;
      const originParam = /^https?:/.test(location.origin) ? `&origin=${encodeURIComponent(location.origin)}` : '';
      const rangeParam = isPreview ? `&start=0&end=${PREVIEW_SECONDS}` : `&loop=1&playlist=${encodeURIComponent(id)}`;
      const src = `https://www.youtube.com/embed/${encodeURIComponent(id)}?autoplay=1&mute=1&playsinline=1&controls=0&rel=0&modestbranding=1&iv_load_policy=3&disablekb=1${rangeParam}&enablejsapi=1${originParam}`;
      media.innerHTML = `<iframe id="${iframeId}" src="${src}" title="root video player" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" loading="lazy"></iframe>`;
      const iframe = media.querySelector('iframe');
      iframe?.addEventListener('load', () => {
        if (activeCard === card && !isMutedGlobal()) {
          postCmd(iframe, 'unMute');
          syncMuteBtn(card, false);
        }
      });
      // Wire YouTube IFrame API to read exact player.getCurrentTime() & control mute/pause cleanly
      loadYouTubeAPI().then((YT) => {
        if (!YT || activeCard !== card || !document.getElementById(iframeId)) return;
        try {
          activeYtPlayer = new YT.Player(iframeId, {
            events: {
              onReady: (ev) => {
                if (activeCard !== card) { ev.target.pauseVideo(); ev.target.mute(); return; }
                if (isMutedGlobal()) ev.target.mute();
                else ev.target.unMute();
                ev.target.playVideo();
              },
              onStateChange: (ev) => {
                if (activeCard !== card) return;
                if (ev.data === YT.PlayerState.ENDED && card.dataset.preview === '1') endPreview(card);
              },
            },
          });
        } catch { /* fallback ticker still tracks cleanly */ }
      });
    }
    card.classList.add('is-playing');
    card.classList.remove('is-paused', 'is-preview-done');
    syncMuteBtn(card, muted);
    startTracking(card);
    if (!viewedIds.has(id)) {
      viewedIds.add(id);
      trackInteraction('video', {
        id: card.dataset.vidId || id,
        category: card.dataset.vidCat || '',
        tags: (card.dataset.vidTags || '').split(',').filter(Boolean),
      });
    }
  };

  const replayPreview = (card) => {
    const id = card?.dataset.ytId;
    if (!id) return;
    activeElapsed = 0;
    playbackTimestamps.set(id, 0);
    updateProgressBar(card, 0);
    syncContinueLinks(card, id, 0);
    card.classList.remove('is-preview-done', 'is-paused');
    const endedEl = card.querySelector('[data-preview-ended]');
    if (endedEl) endedEl.hidden = true;
    if (card.dataset.mediaKind === 'upload') {
      const vid = card.querySelector('video');
      if (vid) { vid.currentTime = 0; vid.play().catch(() => {}); }
    } else if (activeYtPlayer && typeof activeYtPlayer.seekTo === 'function') {
      try { activeYtPlayer.seekTo(0, true); activeYtPlayer.playVideo(); } catch { /* ignore */ }
    } else {
      postCmd(card.querySelector('iframe'), 'seekTo', [0, true]);
      postCmd(card.querySelector('iframe'), 'playVideo');
    }
    startTracking(card);
    showPulse(card, 'play');
  };

  const togglePlayPause = (card) => {
    if (activeCard !== card) { activateCard(card); return showPulse(card, 'play'); }
    if (card.classList.contains('is-preview-done')) return replayPreview(card);
    const paused = card.classList.toggle('is-paused');
    if (paused) {
      stopTracking();
      playbackTimestamps.set(card.dataset.ytId, getCardCurrentTime(card));
    } else {
      startTracking(card);
    }
    if (card.dataset.mediaKind === 'upload') {
      const vid = card.querySelector('video');
      if (vid) { if (paused) vid.pause(); else vid.play().catch(() => {}); }
    } else if (activeYtPlayer && typeof activeYtPlayer.pauseVideo === 'function') {
      try { if (paused) activeYtPlayer.pauseVideo(); else activeYtPlayer.playVideo(); } catch { /* ignore */ }
    } else {
      postCmd(card.querySelector('iframe'), paused ? 'pauseVideo' : 'playVideo');
    }
    showPulse(card, paused ? 'pause' : 'play');
  };

  const pickBest = () => {
    let best = null;
    let bestRatio = threshold; // minimum 0.55 visibility required
    for (const [card, ratio] of ratios.entries()) {
      if (!card.isConnected) { ratios.delete(card); continue; }
      if (ratio >= bestRatio) { bestRatio = ratio; best = card; }
    }
    if (best) activateCard(best);
    else if (activeCard) activateCard(null);
  };

  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
      for (const entry of entries) ratios.set(entry.target, entry.intersectionRatio);
      pickBest();
    }, { root, threshold: [0.35, 0.6, 0.85] })
    : null;

  container.addEventListener('click', async (e) => {
    try {
      const replayBtn = e.target.closest('[data-replay-preview]');
      if (replayBtn) {
        const card = replayBtn.closest('[data-autoplay-card]');
        if (card) replayPreview(card);
        return;
      }
      const contLink = e.target.closest('[data-continue-vid]');
      if (contLink) {
        e.preventDefault();
        const vidId = contLink.dataset.continueVid;
        const card = contLink.closest('[data-autoplay-card]');
        const sec = Math.max(0, Math.round(getCardCurrentTime(card) || playbackTimestamps.get(vidId)));
        playbackTimestamps.set(vidId, sec);
        stopTracking();
        if (card?.dataset.mediaKind === 'upload') card.querySelector('video')?.pause();
        else if (activeYtPlayer && typeof activeYtPlayer.pauseVideo === 'function') {
          try { activeYtPlayer.pauseVideo(); } catch { /* ignore */ }
        }
        location.hash = `#learn?video=${encodeURIComponent(vidId)}&t=${sec}`;
        return;
      }
      const shield = e.target.closest('[data-nv-toggle]');
      if (shield) {
        const card = shield.closest('[data-autoplay-card]');
        if (card) togglePlayPause(card);
        return;
      }
      const muteBtn = e.target.closest('[data-yt-mute]');
      if (muteBtn) {
        const card = muteBtn.closest('[data-autoplay-card]');
        if (!card) return;
        const nextMuted = !isMutedGlobal();
        setMutedGlobal(nextMuted);
        if (activeCard !== card) activateCard(card);
        if (card.dataset.mediaKind === 'upload') {
          const vid = card.querySelector('video');
          if (vid) vid.muted = nextMuted;
        } else if (activeYtPlayer && typeof activeYtPlayer.mute === 'function') {
          try { if (nextMuted) activeYtPlayer.mute(); else activeYtPlayer.unMute(); } catch { /* ignore */ }
        } else {
          postCmd(card.querySelector('iframe'), nextMuted ? 'mute' : 'unMute');
        }
        syncMuteBtn(card, nextMuted);
        return;
      }
      const likeBtn = e.target.closest('[data-vlike]');
      if (likeBtn) {
        if (!state.user) return toast('Sign in to like videos');
        const vid = likeBtn.dataset.vlike;
        const r = await api(`/videos/${encodeURIComponent(vid)}/like`, { method: 'POST', body: {} });
        const item = videosMap.get(vid);
        if (item) { item.liked = r.liked; item.likes = r.likes; }
        container.querySelectorAll(`[data-vlike="${vid}"]`).forEach((b) => {
          b.classList.toggle('on', r.liked); b.setAttribute('aria-pressed', String(r.liked));
        });
        container.querySelectorAll(`[data-vlikes="${vid}"]`).forEach((s) => {
          s.innerHTML = r.likes ? `<b>${r.likes}</b> like${r.likes === 1 ? '' : 's'}` : '';
        });
        container.querySelectorAll(`[data-vlike-cnt="${vid}"]`).forEach((s) => { s.textContent = formatCountShort(r.likes); });
        return;
      }
      const saveBtn = e.target.closest('[data-vsave]');
      if (saveBtn) {
        if (!state.user) return toast('Sign in to save videos');
        const vid = saveBtn.dataset.vsave;
        const r = await api(`/videos/${encodeURIComponent(vid)}/save`, { method: 'POST', body: {} });
        const item = videosMap.get(vid);
        if (item) item.saved = r.saved;
        container.querySelectorAll(`[data-vsave="${vid}"]`).forEach((b) => {
          b.classList.toggle('on', r.saved); b.setAttribute('aria-pressed', String(r.saved));
          const sm = b.querySelector('small'); if (sm) sm.textContent = r.saved ? 'Saved' : 'Save';
        });
        toast(r.saved ? 'Saved to your profile' : 'Removed from saved');
        return;
      }
      const cmtBtn = e.target.closest('[data-vcomments]');
      if (cmtBtn) {
        const vid = cmtBtn.dataset.vcomments;
        await videoCommentsSheet(vid, (n) => {
          const item = videosMap.get(vid); if (item) item.commentCount = n;
          container.querySelectorAll(`[data-vcmt-cnt="${vid}"]`).forEach((s) => { s.textContent = formatCountShort(n); });
          container.querySelectorAll(`button[data-vcomments="${vid}"].link`).forEach((b) => { b.textContent = n ? `${n} comment${n === 1 ? '' : 's'}` : ''; });
        });
        return;
      }
      const shareBtn = e.target.closest('[data-vshare]');
      if (shareBtn) {
        const url = `${location.origin}/#/feeds`;
        if (navigator.share) { try { await navigator.share({ title: 'root agriculture video', url }); return; } catch { /* fallback */ } }
        try { await navigator.clipboard.writeText(url); toast('Link copied'); } catch { toast(url); }
        return;
      }
      const followBtn = e.target.closest('[data-follow]');
      if (followBtn) {
        if (!state.user) return toast('Sign in to follow creators');
        const target = followBtn.dataset.follow;
        const r = await api(`/follow/${encodeURIComponent(target)}`, { method: 'POST', body: {} });
        container.querySelectorAll(`[data-follow="${CSS.escape(target)}"]`).forEach((b) => {
          b.classList.toggle('is-following', r.following);
          b.textContent = r.following ? 'Following' : 'Follow';
        });
        toast(r.following ? 'Following creator' : 'Unfollowed');
        return;
      }
      const delBtn = e.target.closest('[data-del-vid]');
      if (delBtn && confirm('Delete this video?')) {
        const vid = delBtn.dataset.delVid;
        await api(`/videos/${encodeURIComponent(vid)}`, { method: 'DELETE' });
        delBtn.closest('[data-autoplay-card]')?.remove();
        toast('Video deleted');
      }
    } catch (err) { toast(err.message, true); }
  });

  const observeAll = () => {
    if (!io) return;
    container.querySelectorAll('[data-autoplay-card]:not([data-observed])').forEach((card) => {
      card.dataset.observed = '1';
      io.observe(card);
    });
  };

  state.cleanups.push(() => {
    stopTracking();
    destroyYtPlayer();
    io?.disconnect();
    if (activeCard) restoreCard(activeCard);
    activeCard = null;
  });

  return { observeAll, activateCard };
}

function videoLibraryCard(v) {
  const ytId = v.videoId || v.youtubeId || parseYouTubeId(v.youtubeUrl || '');
  const url = v.youtubeUrl || (ytId ? `https://www.youtube.com/watch?v=${ytId}` : '');
  const cat = v.category || v.topic || 'Agriculture';
  const chan = v.channelTitle || v.channel || '';
  const reason = v.reason || '';
  const catLbl = window.rootI18n?.catLabel ? window.rootI18n.catLabel(cat) : cat;
  const reasonText = window.rootI18n?.reasonLabel ? window.rootI18n.reasonLabel(reason) : reason;
  const sharedLbl = window.rootI18n?.t ? window.rootI18n.t('shared_tag', 'Shared') : 'Shared';
  return `<article class="card fv-card" data-vid-id="${esc(ytId)}" data-vid-cat="${esc(cat)}" data-vid-tags="${esc((v.tags || []).join(','))}">
    ${youtubeCard(url, v.title)}
    <div class="fv-body">
      ${reason ? `<div class="fv-reason">${icon('award')}<span>${esc(reasonText)}</span></div>` : ''}
      <div class="row spread" style="gap:.35rem;flex-wrap:nowrap">
        <div class="row" style="gap:.3rem;min-width:0">
          <span class="tag">${esc(catLbl)}</span>
          ${v.language === 'ml' ? '<span class="tag blue">ML</span>' : ''}
          ${v.source === 'user' ? `<span class="tag amber">${esc(sharedLbl)}</span>` : ''}
        </div>
        <span class="muted small" style="white-space:nowrap">${formatViews(v.views)}</span>
      </div>
      <h3>${esc(v.title)}</h3>
      ${chan ? `<div class="muted small">${esc(chan)}</div>` : ''}
    </div>
  </article>`;
}

function addVideoLibrarySheet(onDone) {
  if (!state.user) {
    toast('Sign in to share a YouTube video');
    location.hash = '#/login';
    return;
  }
  const fields = state.meta.interestFields?.length ? state.meta.interestFields : INTEREST_FIELDS;
  openModal(`<h2>Add YouTube Video</h2>
    <p class="muted small">Paste any YouTube link (watch, youtu.be, or shorts). Title, channel &amp; thumbnail load automatically via YouTube oEmbed.</p>
    <form class="form" id="vlf">
      <div>
        <label for="vl-url">YouTube Video URL</label>
        <input id="vl-url" name="youtubeUrl" type="url" required placeholder="https://www.youtube.com/watch?v=...">
      </div>
      <div id="vl-status" class="muted small" hidden></div>
      <div id="vl-prev" class="yt-preview-host"></div>
      <div>
        <label for="vl-title">Title <span class="muted">(auto-filled)</span></label>
        <input id="vl-title" name="title" maxlength="180" placeholder="Will auto-fill from YouTube">
      </div>
      <div class="two">
        <div>
          <label for="vl-chan">Channel <span class="muted">(auto-filled)</span></label>
          <input id="vl-chan" name="channelTitle" maxlength="80" placeholder="Will auto-fill">
        </div>
        <div>
          <label for="vl-cat">Field / Category</label>
          <select id="vl-cat" name="category">${fields.map((c) => `<option>${esc(c)}</option>`).join('')}</select>
        </div>
      </div>
      <div>
        <label for="vl-tags">Extra tags <span class="muted">(optional, comma separated)</span></label>
        <input id="vl-tags" name="tags" placeholder="e.g. kerala, malayalam, irrigation">
      </div>
      <button class="btn block" type="submit">${icon('plus')}Save to Video Library</button>
    </form>`);
  const f = $('#vlf');
  const prev = $('#vl-prev');
  const status = $('#vl-status');
  bindYouTubePlayers(prev);
  let lastId = '';
  let lookupTimer;
  f.youtubeUrl.addEventListener('input', () => {
    clearTimeout(lookupTimer);
    const val = f.youtubeUrl.value.trim();
    const ytId = parseYouTubeId(val);
    if (!val) { prev.innerHTML = ''; status.hidden = true; lastId = ''; return; }
    if (!ytId) { prev.innerHTML = ''; status.hidden = false; status.textContent = 'Enter a valid YouTube link (watch, youtu.be, or shorts).'; return; }
    prev.innerHTML = youtubeCard(val, 'Preview');
    if (ytId === lastId) return;
    lastId = ytId;
    status.hidden = false;
    status.textContent = 'Fetching title & channel from YouTube…';
    lookupTimer = setTimeout(async () => {
      try {
        const meta = await api('/videos/oembed?url=' + encodeURIComponent(val));
        if (meta.title && !f.title.value) f.title.value = meta.title;
        if (meta.channelTitle && !f.channelTitle.value) f.channelTitle.value = meta.channelTitle;
        status.textContent = meta.title ? `Found: ${meta.title}` : 'Preview ready — enter a title below.';
      } catch {
        status.textContent = 'Could not fetch metadata automatically — you can type the title below.';
      }
    }, 350);
  });
  onSubmit(f, async (d) => {
    if (!parseYouTubeId(d.youtubeUrl)) throw new Error('Enter a valid YouTube URL');
    const res = await api('/videos', { method: 'POST', body: d });
    closeModal();
    toast(res.duplicate ? 'Video already in library — tags updated!' : 'Added to shared Video Library!');
    onDone?.(res.video);
  });
}

function bindYouTubePlayers(container) {
  container.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-yt-play]');
    if (!btn) return;
    const id = btn.dataset.ytPlay;
    const slot = btn.closest('.yt-slot');
    if (!slot || !id) return;
    const card = btn.closest('[data-vid-id]');
    if (card) {
      trackInteraction('video', {
        id: card.dataset.vidId || id,
        category: card.dataset.vidCat || '',
        tags: (card.dataset.vidTags || '').split(',').filter(Boolean),
      });
    }
    slot.innerHTML = `<div class="yt-embed"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0" title="YouTube video player" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen loading="lazy"></iframe></div>`;
  });
}

const avatar = (u, size = '') => `<span class="av ${size}" aria-hidden="true"${ml(u.name)}>${esc(initial(u.name))}</span>`;
function veteranBadge(u, full = false) {
  const title = `Veteran farmer${u.yearsFarming ? ` · ${u.yearsFarming} years` : ''}`;
  return full ? `<span class="vet">${icon('award')}Veteran farmer</span>` : `<span class="vet-i" title="${title}" aria-label="${title}">${icon('award')}</span>`;
}
function roleBadge(u) {
  if (!u) return '';
  if (u.role === 'officer') return '<span class="tag badge-official">Krishi Bhavan</span>';
  if (u.role === 'admin' || u.role === 'developer') return '<span class="tag badge-official">Admin</span>';
  if (u.is_mentor || u.isMentor || u.role === 'mentor') {
    const scope = u.mentor_scope === 'district' ? 'District Mentor' : 'Panchayath Mentor';
    const title = [scope, u.mentor_specialty].filter(Boolean).join(' · ');
    return `<span class="tag badge-expert" title="${esc(title)}">${icon('award')}Mentor</span>`;
  }
  return '';
}
const nameLine = (u) => `<a class="who" href="#/farmer/${esc(u.id)}" data-close${ml(u.name)}>${esc(u.name)}</a>${u.veteran ? veteranBadge(u) : ''}`;
const isFarmer = () => ['user', 'farmer'].includes(state.user?.role);
const canPostFeed = () => Boolean(state.user);
const canUploadPhotos = () => ['user', 'farmer', 'officer', 'mentor', 'vendor'].includes(state.user?.role);
const locText = (u) => [u.place, u.subDistrict, u.district].filter(Boolean).map(esc).join(', ');
const experience = (u) => [u.yearsFarming != null ? `${u.yearsFarming} yr${u.yearsFarming === 1 ? '' : 's'} exp.` : '', u.subDistrict || u.district].filter(Boolean).map(esc).join(' · ');
const cropChips = (list) => (list || []).map((c) => `<span class="tag grey"${ml(c)}>${esc(c)}</span>`).join('');

// Resize photos on the device so uploads stay small (and HEIC becomes JPEG).
async function preparePhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * scale);
    c.height = Math.round(img.naturalHeight * scale);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    for (const q of [0.82, 0.7, 0.55]) {
      const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', q));
      if (blob && blob.size < 2.3 * 1024 * 1024) return blob;
    }
    throw new Error('Photo is too large');
  } catch (e) {
    throw new Error(e.message === 'Photo is too large' ? e.message : 'Could not read that photo. Try a JPEG or PNG.');
  } finally { URL.revokeObjectURL(url); }
}

async function uploadMedia(blob, contentType = 'image/jpeg') {
  const res = await fetch('/api/uploads', {
    method: 'POST',
    headers: { 'Content-Type': contentType, Authorization: `Bearer ${state.token}` },
    body: blob,
  }).catch(() => { throw new Error(navigator.onLine ? 'Could not reach the server' : 'You are offline'); });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || (res.status === 413 ? 'File is too large' : `Upload failed (${res.status})`));
  return data.url;
}

function photoPicker(root, { max }) {
  const items = [];
  const input = root.querySelector('input[type=file].img-in');
  const grid = root.querySelector('.previews');
  const render = () => {
    grid.innerHTML = items.map((it, i) => `<div class="pv"><img src="${it.url}" alt=""><button type="button" class="pv-x" data-i="${i}" aria-label="Remove photo">${icon('x')}</button></div>`).join('');
    root.querySelector('.pick').hidden = items.length >= max;
    root.dispatchEvent(new Event('photos-changed'));
  };
  input.addEventListener('change', async () => {
    const files = [...input.files].slice(0, max - items.length);
    input.value = '';
    for (const f of files) {
      try { const blob = await preparePhoto(f); items.push({ blob, url: URL.createObjectURL(blob) }); } catch (e) { toast(e.message, true); }
    }
    render();
  });
  grid.addEventListener('click', (e) => {
    const b = e.target.closest('[data-i]'); if (!b) return;
    URL.revokeObjectURL(items[b.dataset.i].url);
    items.splice(Number(b.dataset.i), 1);
    render();
  });
  return {
    count: () => items.length,
    upload: async () => ({
      photos: await Promise.all(items.map((it) => uploadMedia(it.blob, 'image/jpeg'))),
    }),
  };
}

const pickerHtml = (max, label = 'Add photos') => `<div class="picker"><div class="previews"></div>
  <div class="row"><label class="btn secondary small pick">${icon('image')}${label}<input type="file" class="img-in" accept="image/*" ${max > 1 ? 'multiple' : ''} hidden></label></div></div>`;

// ---------------- Krishi Bhavan & farmer merit stories ----------------
const FARMER_MERIT_STORIES = [
  {
    id: 'merit-pm-kisan',
    kind: 'catalog',
    type: 'scheme',
    icon: 'scheme',
    shortLabel: 'PM-KISAN',
    org: 'Govt. of India · MoA&FW',
    kicker: 'Direct Income Support',
    highlight: '₹6,000 / year in 3 instalments',
    title: 'PM-KISAN Samman Nidhi',
    body: 'Direct bank-transfer income support for landholding farmer families. Keep e-KYC and Aadhaar-bank seeding active to avoid missed instalments.',
    eligibility: 'Small & marginal landholding farmer families with verified land records and e-KYC.',
    deadline: 'e-KYC Open',
    district: 'ALL',
    link: 'https://pmkisan.gov.in',
    linkLabel: 'Open PM-KISAN Portal',
  },
  {
    id: 'merit-state-subsidy',
    kind: 'catalog',
    type: 'subsidy',
    icon: 'sliders',
    shortLabel: 'State Subsidies',
    org: 'Kerala Dept. of Agriculture',
    kicker: 'Subsidy Support',
    highlight: 'Up to 50–75% subsidy on micro-irrigation & tools',
    title: 'State Agriculture & Farm Subsidies',
    body: 'Claim financial assistance for drip irrigation, rain shelters, farm machinery, pump sets, and protected vegetable cultivation through your local Krishi Bhavan.',
    eligibility: 'Registered Kerala farmers with land tax receipt & Krishi Bhavan farmer ID.',
    deadline: 'Rolling · 2026–27',
    district: 'ALL',
    link: 'https://keralaagriculture.gov.in',
    linkLabel: 'Explore State Schemes',
  },
  {
    id: 'merit-crop-insurance',
    kind: 'catalog',
    type: 'insurance',
    icon: 'shield',
    shortLabel: 'Crop Insurance',
    org: 'PMFBY · Agriculture Insurance',
    kicker: 'Risk Protection',
    highlight: '1.5%–2% farmer premium for food & oilseed crops',
    title: 'Pradhan Mantri Fasal Bima Yojana',
    body: 'Comprehensive crop insurance against unseasonal rain, floods, drought, and pest damage from sowing to post-harvest losses.',
    eligibility: 'Loanee and non-loanee farmers growing notified crops in their Panchayat.',
    deadline: 'Seasonal Cut-off',
    district: 'ALL',
    link: 'https://pmfby.gov.in',
    linkLabel: 'Check Insurance Portal',
  },
  {
    id: 'merit-best-farmer',
    kind: 'catalog',
    type: 'award',
    icon: 'award',
    shortLabel: 'Farmer Awards',
    org: 'Karshaka Award · Govt. of Kerala',
    kicker: 'State Merit Recognition',
    highlight: 'Cash prizes, state medals & citations',
    title: 'Best Farmer & Karshaka Awards',
    body: 'Annual recognition honouring outstanding paddy, vegetable, spice, dairy, organic, and young agri-innovators across Kerala districts.',
    eligibility: 'Open to individual farmers, SHGs, and collectives nominated via Krishi Bhavan.',
    deadline: 'Annual Nominations',
    district: 'ALL',
    link: 'https://keralaagriculture.gov.in',
    linkLabel: 'View Award Criteria',
  },
  {
    id: 'merit-nabard-kvk',
    kind: 'catalog',
    type: 'grant',
    icon: 'office',
    shortLabel: 'NABARD / KVK',
    org: 'NABARD & Krishi Vigyan Kendra',
    kicker: 'Grants & Training',
    highlight: 'Infra grants for FPOs, storage & value addition',
    title: 'NABARD & KVK Grants',
    body: 'Access capital grants for Farmer Producer Organisations (FPOs), cold storage, drying yards, drone demos, and free KVK hands-on workshops.',
    eligibility: 'FPOs, cooperatives, agri-entrepreneurs & Krishi Vigyan Kendra trainees.',
    deadline: 'Open Applications',
    district: 'ALL',
    link: 'https://www.nabard.org',
    linkLabel: 'Visit NABARD Portal',
  },
  {
    id: 'merit-organic',
    kind: 'catalog',
    type: 'merit',
    icon: 'leaf',
    shortLabel: 'Organic Merits',
    org: 'PKVY · Organic Kerala Mission',
    kicker: 'Certification & Premium',
    highlight: 'Cluster support & free PGS organic certification',
    title: 'Organic Farming Merits & Certification',
    body: 'Transition to chemical-free cultivation with bio-input grants, soil health cards, PGS-India organic labelling, and higher direct-market pricing.',
    eligibility: 'Individual plots or farmer clusters committed to 3-year organic conversion.',
    deadline: 'Open Enrollment',
    district: 'ALL',
    link: 'https://pgsindia-ncof.gov.in',
    linkLabel: 'Learn About Certification',
  },
  {
    id: 'merit-seed-subsidy',
    kind: 'catalog',
    type: 'seed',
    icon: 'seed',
    shortLabel: 'Seed Subsidies',
    org: 'State Seed Authority & KAU',
    kicker: 'Certified Seed Kits',
    highlight: 'Subsidised high-yield & heirloom seed distribution',
    title: 'Seed Subsidies & Native Seed Kits',
    body: 'Collect certified Uma/Jyothi wetland paddy seeds, disease-resistant vegetable hybrids, and conserved native heirloom kits at subsidised rates.',
    eligibility: 'Registered farmers through local Krishi Bhavan and Seed Sellers Corner.',
    deadline: 'Before Season Sowing',
    district: 'ALL',
    link: '#/market',
    linkLabel: 'Open Seed Corner',
    internal: true,
  },
];

function getSeenStoryIds() {
  try { return new Set(JSON.parse(localStorage.getItem('seenStories') || '[]')); } catch { return new Set(); }
}
function saveSeenStoryId(id) {
  try {
    const s = getSeenStoryIds();
    s.add(id);
    localStorage.setItem('seenStories', JSON.stringify([...s].slice(-100)));
  } catch { /* ignore storage errors */ }
}

function buildStoriesList(liveNotices = []) {
  const seen = getSeenStoryIds();
  const pinnedNotice = liveNotices.find((n) => n.pinned) || liveNotices[0];
  const kbFirst = pinnedNotice
    ? {
      ...pinnedNotice,
      kind: 'notice',
      pinnedFirst: true,
      shortLabel: 'Krishi Bhavan',
      org: pinnedNotice.office || 'Krishi Bhavan',
      kicker: NOTICE_LABEL[pinnedNotice.type]?.[0] || 'Official Notice',
      highlight: pinnedNotice.title,
      linkLabel: 'Open Official Link',
      read: Boolean(pinnedNotice.read || seen.has(pinnedNotice.id)),
    }
    : {
      id: 'kb-official-hub',
      kind: 'catalog',
      type: 'scheme',
      icon: 'office',
      pinnedFirst: true,
      shortLabel: 'Krishi Bhavan',
      org: state.user?.district ? `Krishi Bhavan, ${state.user.district}` : 'Kerala Krishi Bhavan Network',
      kicker: 'Official Channel',
      highlight: 'Schemes, weather alerts & local camps',
      title: 'Krishi Bhavan Official Updates',
      body: 'Follow this pinned channel for district weather advisories, subsidy windows, free soil testing camps, and official farmer notices.',
      eligibility: 'All farmers, vendors, and agri-workers in Kerala.',
      deadline: 'Always Active',
      district: state.user?.district || 'ALL',
      link: '#/inbox',
      linkLabel: 'Open Krishi Bhavan Inbox',
      internal: true,
      read: seen.has('kb-official-hub'),
    };

  const extraNotices = liveNotices
    .filter((n) => !pinnedNotice || n.id !== pinnedNotice.id)
    .slice(0, 3)
    .map((n) => ({
      ...n,
      kind: 'notice',
      shortLabel: storyShortLabel(n),
      org: n.office || 'Krishi Bhavan',
      kicker: NOTICE_LABEL[n.type]?.[0] || 'Update',
      highlight: n.title,
      linkLabel: 'Open Official Link',
      read: Boolean(n.read || seen.has(n.id)),
    }));

  const meritStories = FARMER_MERIT_STORIES.map((s) => ({ ...s, read: seen.has(s.id) }));
  return [kbFirst, ...extraNotices, ...meritStories];
}

function storyShortLabel(n) {
  if (n.shortLabel) return n.shortLabel;
  const words = String(n.title || 'Update').replace(/^PM-KISAN:\s*/i, 'PM-KISAN ').split(/\s+/);
  const label = words.slice(0, 2).join(' ');
  return label.length > 13 ? label.slice(0, 12) + '…' : label;
}

function storyIconName(n) {
  if (n.icon) return n.icon;
  return n.type === 'alert' ? 'alert' : n.type === 'scheme' ? 'scheme' : n.type === 'subsidy' ? 'sliders'
    : n.type === 'insurance' ? 'shield' : n.type === 'award' ? 'award' : n.type === 'grant' ? 'office'
    : n.type === 'merit' ? 'leaf' : n.type === 'seed' ? 'seed' : 'office';
}

function storiesBarHtml(stories, { canAdd = false } = {}) {
  if (!stories.length && !canAdd) return '';
  return `<section class="card stories-card" aria-label="Krishi Bhavan and Farmer Stories">
    <div class="stories-head">
      <span>Krishi Bhavan &amp; Farmer Merits</span>
      ${['farmer', 'mentor', 'vendor', 'officer'].includes(state.user?.role) ? '<a href="#/inbox">See all</a>' : ''}
    </div>
    <div class="stories-bar">
      ${canAdd ? `<button type="button" class="story-item add" data-story-add="1">
        <span class="story-ring"><span class="story-inner">${icon('plus')}</span></span>
        <span class="story-label">Add story</span>
      </button>` : ''}
      ${stories.map((n, i) => `
        <button type="button" class="story-item ${n.read ? 'seen' : ''} ${n.pinnedFirst ? 'pinned-first' : ''}" data-story-idx="${i}" aria-label="${esc(n.title)}">
          <span class="story-ring">
            <span class="story-inner ${esc(n.type)}">${n.posterUrl ? `<img src="${esc(n.posterUrl)}" alt="">` : icon(storyIconName(n))}</span>
            ${n.read ? '' : '<span class="story-unread-dot" aria-hidden="true"></span>'}
            ${n.pinnedFirst ? '<span class="story-kb-badge">Official</span>' : ''}
          </span>
          <span class="story-label"${ml(n.shortLabel || n.title)}>${esc(storyShortLabel(n))}</span>
        </button>`).join('')}
    </div>
  </section>`;
}

function openStoryViewer(stories, startIdx = 0, onSeen) {
  const dlg = $('#story-modal');
  if (!dlg || !stories.length) return;
  let idx = Math.max(0, Math.min(startIdx, stories.length - 1));
  let timer = null;

  const stop = () => { clearTimeout(timer); timer = null; };
  const close = () => {
    stop();
    document.removeEventListener('keydown', onKey);
    if (dlg.open) dlg.close();
  };
  const markSeen = (n) => {
    if (!n || n.read) return;
    n.read = true;
    saveSeenStoryId(n.id);
    onSeen?.(idx, n.id);
    if (n.kind === 'notice' && ['farmer', 'mentor', 'vendor'].includes(state.user?.role)) {
      api(`/notices/${n.id}/read`, { method: 'POST' }).then(() => {
        if (state.unread > 0) state.unread--;
        renderChrome();
      }).catch(() => {});
    }
  };
  const render = () => {
    stop();
    const n = stories[idx];
    markSeen(n);
    const scope = n.district === 'ALL' ? 'All Districts · Kerala' : `${n.district} District`;
    const org = n.org || n.office || 'Krishi Bhavan';
    const sub = n.createdAt ? `${n.kicker || 'Update'} · ${ago(n.createdAt)}` : (n.kicker || 'Government & Agri Merit');
    const actionBtn = n.link
      ? (n.internal
        ? `<a class="btn small" href="${esc(n.link)}" data-sclose="1">${esc(n.linkLabel || 'Open')}${icon('chevron')}</a>`
        : `<a class="btn small" href="${esc(n.link)}" target="_blank" rel="noopener noreferrer">${esc(n.linkLabel || 'Open Official Link')}${icon('external')}</a>`)
      : '';
    dlg.innerHTML = `<div class="story-stage">
      <button type="button" class="story-nav prev" data-snav="-1" aria-label="Previous story" ${idx === 0 ? 'disabled' : ''}>${icon('back')}</button>
      <article class="story-frame ${esc(n.type)}">
        <div class="story-progress">${stories.map((_, i) => `<i class="${i < idx ? 'done' : i === idx ? 'now' : ''}"></i>`).join('')}</div>
        <div class="story-top">
          <span class="av sm">${icon(storyIconName(n))}</span>
          <div class="meta"><b>${esc(org)}</b><span>${esc(sub)}</span></div>
          <button type="button" class="story-close" data-sclose="1" aria-label="Close story">${icon('x')}</button>
        </div>
        ${n.posterUrl
          ? `<img class="story-poster" src="${esc(n.posterUrl)}" alt="">`
          : `<div class="story-poster-graphic">
              <div class="pg-ico">${icon(storyIconName(n))}</div>
              <div>
                <div class="pg-kicker">${esc(n.kicker || 'Farmer Merit')}</div>
                <div class="pg-val">${esc(n.highlight || n.title)}</div>
              </div>
            </div>`}
        <div class="story-content">
          <h2${ml(n.title)}>${esc(n.title)}</h2>
          <p${ml(n.body)}>${esc(n.body)}</p>
          ${n.eligibility ? `<p style="font-size:.84rem;opacity:.9"><b>Eligibility:</b> ${esc(n.eligibility)}</p>` : ''}
          <div class="story-meta-row">
            <span class="story-chip">${icon('pin')}${esc(scope)}</span>
            ${n.deadline ? `<span class="story-chip deadline">${icon('clock')}${esc(/^\d{4}-/.test(n.deadline) ? 'Apply by ' + n.deadline : n.deadline)}</span>` : ''}
            ${n.pinnedFirst ? `<span class="story-chip">${icon('pinned')}Pinned · Official</span>` : ''}
          </div>
        </div>
        <div class="story-actions">
          ${actionBtn}
          ${n.kind === 'notice' && ['farmer', 'mentor', 'vendor', 'officer'].includes(state.user?.role)
            ? `<a class="btn small ${actionBtn ? 'ghost-light' : ''}" href="#/inbox" data-sclose="1">${state.user?.role === 'officer' ? 'Officer Dashboard' : 'View in Inbox'}</a>`
            : `<button type="button" class="btn small ${actionBtn ? 'ghost-light' : ''}" data-sclose="1">Close</button>`}
        </div>
      </article>
      <button type="button" class="story-nav next" data-snav="1" aria-label="Next story" ${idx >= stories.length - 1 ? 'disabled' : ''}>${icon('chevron')}</button>
    </div>`;
    timer = setTimeout(() => {
      if (idx < stories.length - 1) { idx++; render(); } else close();
    }, 6500);
  };
  const onKey = (e) => {
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight' && idx < stories.length - 1) { idx++; render(); }
    else if (e.key === 'ArrowLeft' && idx > 0) { idx--; render(); }
  };
  dlg.onclick = (e) => {
    if (e.target.closest('[data-sclose]')) return close();
    const nav = e.target.closest('[data-snav]');
    if (nav) {
      const next = idx + Number(nav.dataset.snav);
      if (next >= 0 && next < stories.length) { idx = next; render(); }
      return;
    }
    if (e.target === dlg || e.target.classList.contains('story-stage')) close();
  };
  dlg.oncancel = (e) => { e.preventDefault(); close(); };
  document.addEventListener('keydown', onKey);
  if (!dlg.open) dlg.showModal();
  render();
}

// ---------------- feed ----------------
function feedMarketCard(p) {
  const thumb = p.photos?.[0]
    ? `<img src="${esc(p.photos[0])}" alt="${esc(p.name)}" loading="lazy">`
    : productEmoji(p);
  return `<article class="card feed-market-card">
    <div class="fm-thumb">${thumb}</div>
    <div class="fm-main">
      <div class="row spread"><span class="tag">${icon('market')}Marketplace</span><span class="muted small">${esc(p.subDistrict || p.district)}</span></div>
      <div class="fm-title"${ml(p.name)}>${esc(p.name)}</div>
      <div class="price">${money(p.price)} <small>/ ${esc(p.unit)} · ${esc(p.farmName || p.farmerName)}</small></div>
    </div>
    <button type="button" class="btn small" data-product="${esc(p.id)}">${state.user?.role === 'consumer' ? 'Buy' : 'View'}</button>
  </article>`;
}

function postCard(p) {
  const [label, color, ico] = POST_TYPES[p.type] || POST_TYPES.update;
  const isOfficial = p.type === 'official' || p.author.role === 'officer';
  const photos = p.photos.length ? `<div class="gallery" data-post="${p.id}">
      <div class="slides">${p.photos.map((src, i) => `<img src="${esc(src)}" alt="Photo ${i + 1} from ${esc(p.author.name)}" loading="lazy" decoding="async">`).join('')}</div>
      ${p.photos.length > 1 ? `<div class="dots">${p.photos.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : ''}
      <span class="burst" aria-hidden="true">${icon('heart')}</span></div>` : '';
  const yt = p.youtubeUrl || (p.youtubeId ? `https://www.youtube.com/watch?v=${p.youtubeId}` : '');
  const video = yt ? youtubeCard(yt, p.text || 'root video update')
    : p.video ? `<div class="post-video-wrap"><video class="post-video" src="${esc(p.video)}" muted loop playsinline preload="metadata" controls></video></div>` : '';
  const showPostMl = Boolean(p.text_ml && window.rootI18n?.getLang() === 'ml');
  const postText = showPostMl ? p.text_ml : p.text;
  return `<article class="card post ${isOfficial ? 'official' : ''}" id="post-${p.id}" data-id="${p.id}">
    <header class="post-head">${avatar(p.author)}
      <div class="ph-main"><div class="ph-name">${nameLine(p.author)}${roleBadge(p.author)}</div>
        <div class="muted small">${esc(locText(p.author) || p.author.district)} · <time datetime="${new Date(p.createdAt).toISOString()}">${ago(p.createdAt)}</time></div></div>
      ${p.pinned ? `<span class="tag badge-official">${icon('pinned')}Pinned</span>` : ''}
      <span class="tag ${color}">${icon(ico)}${label}</span>
      ${p.canDelete ? `<button class="icon-btn" data-del-post="${p.id}" aria-label="Delete post">${icon('trash')}</button>` : ''}</header>
    ${photos}${video}
    <div class="post-actions">
      <button class="icon-btn like ${p.liked ? 'on' : ''}" data-like="${p.id}" aria-pressed="${p.liked}" aria-label="Like">${icon('heart')}</button>
      <button class="icon-btn" data-comments="${p.id}" aria-label="Comments">${icon('comment')}</button>
      <button class="icon-btn" data-share="${p.id}" aria-label="Share post">${icon('share')}</button>
      <span class="likes small" data-likes="${p.id}">${p.likes ? `<b>${p.likes}</b> like${p.likes === 1 ? '' : 's'}` : ''}</span>
      <button class="icon-btn save ${p.bookmarked ? 'on' : ''}" data-save="${p.id}" aria-pressed="${Boolean(p.bookmarked)}" aria-label="Save post">${icon('bookmark')}</button></div>
    ${p.text ? `<p class="caption clamp" data-post-txt data-en-text="${esc(p.text)}" data-ml-text="${esc(p.text_ml || p.text)}"${ml(postText)}><a class="who" href="#/farmer/${esc(p.author.id)}"${ml(p.author.name)}>${esc(p.author.name)}</a> <span class="cap-body">${esc(postText)}</span></p><button class="more" hidden>more</button>${p.text_ml ? `<button type="button" class="lang-swap-link" style="margin:0 1rem .25rem" data-post-swap="1" data-post-state="${showPostMl ? 'ml' : 'en'}">${showPostMl ? 'Show English' : 'മലയാളം കാണുക'}</button>` : ''}` : ''}
    ${p.tags?.length ? `<div class="row tags" style="padding:0 1rem .25rem">${p.tags.map((t) => `<button type="button" class="tag grey link" data-tag="${esc(t)}">#${esc(t)}</button>`).join('')}</div>` : ''}
    <div class="comments-mini">${p.commentCount > p.comments.length ? `<button class="link muted small" data-comments="${p.id}">View all ${p.commentCount} comments</button>` : ''}
      ${p.comments.map((c) => `<p class="cm"${ml(c.text)}><a class="who" href="#/farmer/${esc(c.author.id)}"${ml(c.author.name)}>${esc(c.author.name)}</a> ${esc(c.text)}</p>`).join('')}
      ${state.user ? `<button class="link muted small add-c" data-comments="${p.id}">Add a comment…</button>` : ''}</div>
  </article>`;
}

function bindPosts(container, posts, { onTag } = {}) {
  const byId = (id) => posts.find((p) => p.id === id);
  const setLike = async (id, liked) => {
    if (!state.user) { toast('Sign in to like posts'); return; }
    const p = byId(id); if (!p) return;
    const r = await api(`/posts/${id}/like`, { method: 'POST', body: liked === undefined ? {} : { liked } });
    Object.assign(p, { liked: r.liked, likes: r.likes });
    if (r.liked) trackInteraction('like', { id, category: p.type, tags: p.tags || [] });
    container.querySelectorAll(`[data-like="${id}"]`).forEach((b) => { b.classList.toggle('on', r.liked); b.setAttribute('aria-pressed', r.liked); b.classList.remove('pop'); void b.offsetWidth; if (r.liked) b.classList.add('pop'); });
    container.querySelectorAll(`[data-likes="${id}"]`).forEach((s) => { s.innerHTML = r.likes ? `<b>${r.likes}</b> like${r.likes === 1 ? '' : 's'}` : ''; });
  };
  const toggleSave = async (id) => {
    if (!state.user) { toast('Sign in to save posts'); return; }
    const p = byId(id); if (!p) return;
    const r = await api(`/posts/${id}/bookmark`, { method: 'POST', body: {} });
    p.bookmarked = r.bookmarked;
    if (r.bookmarked) trackInteraction('save', { id, category: p.type, tags: p.tags || [] });
    container.querySelectorAll(`[data-save="${id}"]`).forEach((b) => { b.classList.toggle('on', r.bookmarked); b.setAttribute('aria-pressed', r.bookmarked); });
    toast(r.bookmarked ? 'Post saved' : 'Removed from saved');
  };
  const sharePost = async (id) => {
    const url = `${location.origin}/#/feeds/${id}`;
    if (navigator.share) { try { await navigator.share({ title: 'root update', url }); return; } catch { /* fallback */ } }
    try { await navigator.clipboard.writeText(url); toast('Link copied'); } catch { toast(url); }
  };
  bindYouTubePlayers(container);
  container.addEventListener('click', async (e) => {
    const t = e.target;
    try {
      const prod = t.closest('[data-product]'); if (prod) return await showProduct(prod.dataset.product);
      const like = t.closest('[data-like]'); if (like) return await setLike(like.dataset.like);
      const save = t.closest('[data-save]'); if (save) return await toggleSave(save.dataset.save);
      const sh = t.closest('[data-share]'); if (sh) return await sharePost(sh.dataset.share);
      const cm = t.closest('[data-comments]'); if (cm) return await commentsSheet(cm.dataset.comments, (n) => { const p = byId(cm.dataset.comments); if (p) p.commentCount = n; });
      const tagBtn = t.closest('[data-tag]'); if (tagBtn && onTag) return onTag(tagBtn.dataset.tag);
      const del = t.closest('[data-del-post]');
      if (del && confirm('Delete this post?')) { await api(`/posts/${del.dataset.delPost}`, { method: 'DELETE' }); container.querySelector(`#post-${del.dataset.delPost}`)?.remove(); toast('Post deleted'); return; }
      const more = t.closest('.more');
      if (more) { more.previousElementSibling.classList.remove('clamp'); more.hidden = true; return; }
      const pSwap = t.closest('[data-post-swap]');
      if (pSwap) {
        const art = pSwap.closest('article');
        const cap = art?.querySelector('[data-post-txt]');
        const bodySpan = cap?.querySelector('.cap-body');
        const next = pSwap.dataset.postState === 'ml' ? 'en' : 'ml';
        pSwap.dataset.postState = next;
        pSwap.textContent = next === 'ml' ? 'Show English' : 'മലയാളം കാണുക';
        if (cap && bodySpan) {
          bodySpan.textContent = next === 'ml' ? cap.dataset.mlText : cap.dataset.enText;
          cap.lang = next;
        }
        return;
      }
    } catch (err) { toast(err.message, true); }
  });
  let lastTap = 0;
  container.addEventListener('pointerup', (e) => {
    const g = e.target.closest('.gallery'); if (!g) return;
    const now = Date.now();
    if (now - lastTap < 320) {
      lastTap = 0;
      const burst = g.querySelector('.burst'); burst.classList.remove('go'); void burst.offsetWidth; burst.classList.add('go');
      setLike(g.dataset.post, true).catch((err) => toast(err.message, true));
    } else lastTap = now;
  });
}

async function commentsSheet(postId, onCount) {
  const p = await api(`/posts/${postId}`);
  const row = (c) => `<li class="c-row" id="c-${c.id}">${avatar(c.author, 'sm')}<div class="c-body"><p${ml(c.text)}><a class="who" href="#/farmer/${esc(c.author.id)}" data-close${ml(c.author.name)}>${esc(c.author.name)}</a> ${roleBadge(c.author)} ${esc(c.text)}</p>
    <span class="muted small">${ago(c.createdAt)}</span>${c.canDelete ? ` <button class="link muted small" data-del-c="${c.id}">Delete</button>` : ''}</div></li>`;
  openModal(`<h2>Comments</h2>
    ${p.text ? `<p class="muted small sheet-cap"${ml(p.text)}><b>${esc(p.author.name)}</b> ${esc(p.text)}</p>` : ''}
    <ul class="c-list" id="clist">${p.comments.length ? p.comments.map(row).join('') : '<li class="muted small c-empty">No comments yet. Start the conversation.</li>'}</ul>
    ${state.user ? `<form class="composer" id="cf"><textarea name="text" rows="1" maxlength="500" placeholder="Add a comment…" aria-label="Comment" required></textarea>
      <button class="btn small" type="submit" aria-label="Post comment">${icon('send')}</button></form>` : '<a class="btn block secondary" href="#/login" data-close>Sign in to comment</a>'}`, { close: false });
  let count = p.commentCount;
  const list = $('#clist');
  const sync = () => {
    onCount?.(count);
    document.querySelectorAll(`#post-${postId} .comments-mini`).forEach((el) => {
      const btn = el.querySelector('[data-comments]:not(.add-c)');
      if (btn) btn.textContent = `View all ${count} comments`;
      else if (count > 2) el.insertAdjacentHTML('afterbegin', `<button class="link muted small" data-comments="${postId}">View all ${count} comments</button>`);
    });
  };
  list.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-del-c]'); if (!b || !confirm('Delete this comment?')) return;
    try { await api(`/posts/${postId}/comments/${b.dataset.delC}`, { method: 'DELETE' }); $(`#c-${b.dataset.delC}`)?.remove(); count--; sync(); } catch (err) { toast(err.message, true); }
  });
  const f = $('#cf');
  if (!f) return;
  autogrow(f.text);
  onSubmit(f, async (d) => {
    const c = await api(`/posts/${postId}/comments`, { method: 'POST', body: d });
    list.querySelector('.c-empty')?.remove();
    list.insertAdjacentHTML('beforeend', row(c));
    f.reset(); f.text.style.height = '';
    list.lastElementChild.scrollIntoView({ block: 'nearest' });
    count++; sync();
  });
}

function autogrow(ta) {
  const fit = () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 160) + 'px'; };
  ta.addEventListener('input', fit);
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer: fine)').matches) { e.preventDefault(); ta.form.requestSubmit(); } });
}

function openSignInModal(reason = 'Sign in to post updates, share YouTube links, or upload videos.') {
  openModal(`<h2>Sign in to root</h2>
    <p class="muted small">${esc(reason)}</p>
    <div id="qm-err" class="cm-err" role="alert" hidden></div>
    <form class="form" id="qm-login">
      <div><label for="qm-email">Email</label><input id="qm-email" name="email" type="email" required autocomplete="email" placeholder="farmer@demo.in"></div>
      <div><label for="qm-pass">Password</label><input id="qm-pass" name="password" type="password" required autocomplete="current-password" placeholder="Enter your password"></div>
      <button class="btn block" type="submit">Sign in</button>
    </form>
    <div class="row section" style="gap:.5rem">
      <button type="button" class="btn secondary small" style="flex:1" id="qm-switch">${icon('switch')}Demo Roles</button>
      <a class="btn secondary small" style="flex:1" href="#/register" data-close>Create Account</a>
    </div>`);
  const f = $('#qm-login');
  const errEl = $('#qm-err');
  $('#qm-switch')?.addEventListener('click', () => openSwitchRoleModal());
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    errEl.hidden = true;
    const btn = f.querySelector('[type=submit]');
    const prev = btn.textContent;
    btn.disabled = true; btn.textContent = 'Signing in…';
    try {
      const res = await api('/login', { method: 'POST', body: { email: f.email.value.trim(), password: f.password.value } });
      closeModal();
      await authDone(res);
    } catch (err) {
      errEl.textContent = err.message || 'Sign in failed';
      errEl.hidden = false;
    } finally {
      btn.disabled = false; btn.textContent = prev;
    }
  });
}

async function uploadVideoFile(file) {
  const ct = file.type || (file.name?.toLowerCase().endsWith('.webm') ? 'video/webm' : 'video/mp4');
  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: {
      'Content-Type': ct,
      'X-Filename': file.name || 'video.mp4',
      Authorization: `Bearer ${state.token}`,
    },
    body: file,
  }).catch(() => { throw new Error(navigator.onLine ? 'Could not reach the server' : 'You are offline'); });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || (res.status === 413 ? 'Video is too large (max 25 MB)' : `Upload failed (${res.status})`));
  return data.url;
}

function composeSheet(onDone, { defaultMode } = {}) {
  if (!state.user) {
    openSignInModal('Sign in to create posts, share YouTube links, or upload videos.');
    return;
  }
  const allowPhotos = canUploadPhotos();
  const officer = state.user?.role === 'officer';
  const types = officer ? POST_TYPES : { update: POST_TYPES.update, seed: POST_TYPES.seed, method: POST_TYPES.method };
  const fields = state.meta.interestFields?.length ? state.meta.interestFields : INTEREST_FIELDS;
  let mode = ['post', 'youtube', 'upload'].includes(defaultMode) ? defaultMode : 'post';

  openModal(`<h2>New Post / Video</h2>
    <div class="seg compose-mode-tabs" id="cm-tabs" role="tablist" aria-label="Create type">
      <button type="button" data-cm="post" class="${mode === 'post' ? 'active' : ''}">${icon('image')}Post</button>
      <button type="button" data-cm="youtube" class="${mode === 'youtube' ? 'active' : ''}">${icon('video')}YouTube Link</button>
      <button type="button" data-cm="upload" class="${mode === 'upload' ? 'active' : ''}">${icon('plus')}Upload Video</button>
    </div>

    <div id="cm-post" ${mode === 'post' ? '' : 'hidden'}>
      <form class="form section" id="postf" novalidate>
        <div class="cm-err" id="postf-err" role="alert" hidden></div>
        <div class="seg" role="radiogroup" aria-label="Post type">${Object.entries(types).map(([k, [l, , ico]], i) => `<label><input type="radio" name="type" value="${k}" ${(officer ? k === 'official' : i === 0) ? 'checked' : ''}><span>${icon(ico)}${l}</span></label>`).join('')}</div>
        ${window.rootI18n
          ? window.rootI18n.bilingualInputHtml({ label: 'Post text', name: 'text', mlName: 'text_ml', placeholder: 'Share a crop update, seed poster, or method…', maxlength: 2200, textarea: true })
          : '<textarea name="text" maxlength="2200" placeholder="Share a crop update, seed poster, or method… · കൃഷിയിടത്തിലെ വിശേഷങ്ങൾ…" aria-label="Post text" style="min-height:110px"></textarea>'}
        <div><label for="ptags">Tags <span class="muted">(optional, comma separated)</span></label><input id="ptags" name="tags" placeholder="e.g. paddy, organic, subsidy"></div>
        ${officer ? '<label class="check"><input type="checkbox" name="pinned" checked> Pin official update to top of Home</label>' : ''}
        ${allowPhotos ? pickerHtml(4, 'Add photos') : '<p class="muted small" style="margin:0">Tip: switch to <b>YouTube Link</b> or <b>Upload Video</b> above to share videos on Home.</p>'}
        <button class="btn block" type="submit">${icon('send')}<span>Share post</span></button>
      </form>
    </div>

    <div id="cm-youtube" ${mode === 'youtube' ? '' : 'hidden'}>
      <form class="form section" id="ytf" novalidate>
        <div class="cm-err" id="ytf-err" role="alert" hidden></div>
        <p class="muted small" style="margin:0">Paste any <code>youtube.com/watch?v=</code>, <code>youtu.be/</code>, or <code>youtube.com/shorts/</code> URL. It plays inline on <b>Home</b> and <b>Learn Hub</b>.</p>
        <div><label for="cm-yt-url">YouTube Link</label><input id="cm-yt-url" name="youtubeUrl" type="url" inputmode="url" placeholder="https://www.youtube.com/watch?v=..."></div>
        <div id="cm-yt-status" class="muted small" hidden></div>
        <div id="cm-yt-prev" class="yt-preview-host"></div>
        <div><label for="cm-yt-title">Caption / Title <span class="muted">(auto-filled)</span></label><input id="cm-yt-title" name="title" maxlength="180" placeholder="Auto-filled from link"></div>
        <div class="two">
          <div><label for="cm-yt-cat">Category</label><select id="cm-yt-cat" name="category">${fields.map((c) => `<option>${esc(c)}</option>`).join('')}</select></div>
          <div><label for="cm-yt-type">Aspect ratio</label><select id="cm-yt-type" name="type"><option value="auto">Auto</option><option value="video">Landscape (16:9)</option><option value="short">Vertical (9:16)</option></select></div>
        </div>
        <div><label for="cm-yt-tags">Tags <span class="muted">(optional, comma separated)</span></label><input id="cm-yt-tags" name="tags" placeholder="e.g. paddy, kerala, organic"></div>
        <button class="btn block" type="submit">${icon('send')}<span>Publish Video</span></button>
      </form>
    </div>

    <div id="cm-upload" ${mode === 'upload' ? '' : 'hidden'}>
      <form class="form section" id="upvf" novalidate>
        <div class="cm-err" id="upvf-err" role="alert" hidden></div>
        <p class="muted small" style="margin:0">Upload an <b>MP4</b> or <b>WebM</b> video (max 25 MB). Plays natively inline on <b>Home</b> with autoplay, mute &amp; loop.</p>
        <label class="upload-drop" id="upv-drop">
          <input type="file" id="upv-file" accept="video/mp4,video/webm,.mp4,.webm" hidden>
          <span class="mi">${icon('video')}</span>
          <b id="upv-label">Choose MP4 or WebM video</b>
          <span class="muted small">MP4 or WebM · up to 25 MB</span>
        </label>
        <div id="upv-prev" hidden><video id="upv-video" class="nv-preview-vid" autoplay muted loop playsinline controls></video></div>
        <div><label for="upv-title">Caption / Title</label><input id="upv-title" name="title" maxlength="180" placeholder="e.g. Drip fertigation setup in my banana plot"></div>
        <div class="two">
          <div><label for="upv-cat">Category</label><select id="upv-cat" name="category">${fields.map((c) => `<option>${esc(c)}</option>`).join('')}</select></div>
          <div><label for="upv-type">Aspect ratio</label><select id="upv-type" name="type"><option value="video">Landscape (16:9)</option><option value="short">Vertical (9:16)</option></select></div>
        </div>
        <div><label for="upv-tags">Tags <span class="muted">(optional, comma separated)</span></label><input id="upv-tags" name="tags" placeholder="e.g. organic, harvest"></div>
        <button class="btn block" type="submit">${icon('send')}<span>Upload &amp; Publish</span></button>
      </form>
    </div>`);

  const showErr = (el, msg) => { if (!el) return; el.textContent = msg; el.hidden = !msg; };
  const setBusy = (btn, busy, label) => {
    if (!btn) return;
    btn.disabled = busy;
    btn.classList.toggle('is-loading', busy);
    const span = btn.querySelector('span');
    if (span) span.textContent = label;
  };
  const setMode = (next) => {
    mode = next;
    document.querySelectorAll('#cm-tabs button').forEach((b) => b.classList.toggle('active', b.dataset.cm === next));
    $('#cm-post').hidden = next !== 'post';
    $('#cm-youtube').hidden = next !== 'youtube';
    $('#cm-upload').hidden = next !== 'upload';
  };
  $('#cm-tabs')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cm]');
    if (b) setMode(b.dataset.cm);
  });

  // Post form
  const pf = $('#postf');
  if (pf) {
    window.rootI18n?.bindAllBilingualGroups(pf);
    const errEl = $('#postf-err');
    const pickerEl = pf.querySelector('.picker');
    const picker = pickerEl ? photoPicker(pickerEl, { max: 4 }) : null;
    pf.text.addEventListener('input', () => { if (ML_RE.test(pf.text.value)) pf.text.setAttribute('lang', 'ml'); else pf.text.removeAttribute('lang'); });
    pf.addEventListener('submit', async (e) => {
      e.preventDefault();
      showErr(errEl, '');
      const text = pf.text.value;
      const text_ml = pf.text_ml ? pf.text_ml.value.trim() : '';
      if (!text.trim() && !(picker?.count())) return showErr(errEl, 'Write something or add a photo before posting.');
      const btn = pf.querySelector('[type=submit]');
      setBusy(btn, true, picker?.count() ? 'Uploading photos…' : 'Posting…');
      try {
        const up = picker ? await picker.upload() : { photos: [] };
        const res = await api('/posts', {
          method: 'POST',
          body: { type: pf.type.value, text, text_ml, tags: pf.tags.value, pinned: Boolean(pf.pinned?.checked), photos: up.photos },
        });
        closeModal();
        toast('Posted to Feeds');
        onDone?.({ kind: 'post', post: res });
      } catch (err) {
        showErr(errEl, err.message || 'Could not publish post.');
      } finally {
        setBusy(btn, false, 'Share post');
      }
    });
  }

  // YouTube link form
  const yf = $('#ytf');
  if (yf) {
    const errEl = $('#ytf-err');
    const prev = $('#cm-yt-prev');
    const st = $('#cm-yt-status');
    let lastId = '', timer;
    yf.youtubeUrl.addEventListener('input', () => {
      clearTimeout(timer);
      showErr(errEl, '');
      const val = yf.youtubeUrl.value.trim();
      const id = parseYouTubeId(val);
      if (!val) { prev.innerHTML = ''; st.hidden = true; lastId = ''; return; }
      if (!id) { prev.innerHTML = ''; st.hidden = false; st.textContent = 'Enter a valid youtube.com/watch?v=, youtu.be/, or youtube.com/shorts/ URL.'; return; }
      const isShort = /\/shorts\//i.test(val);
      st.textContent = isShort ? 'Vertical video detected — ready to post.' : 'Fetching video details…';
      st.hidden = false;
      prev.innerHTML = `<div class="nv-prev-thumb ${isShort ? 'is-short' : ''}"><img src="https://img.youtube.com/vi/${id}/hqdefault.jpg" alt="Preview"></div>`;
      if (id === lastId) return;
      lastId = id;
      timer = setTimeout(async () => {
        try {
          const meta = await api('/videos/oembed?url=' + encodeURIComponent(val));
          if (meta.title && !yf.title.value) yf.title.value = meta.title;
          st.textContent = meta.title ? `Video ready: ${meta.title}` : 'Preview ready — add a caption below.';
        } catch {
          st.textContent = 'Preview ready — add a caption below.';
        }
      }, 300);
    });
    yf.addEventListener('submit', async (e) => {
      e.preventDefault();
      showErr(errEl, '');
      const val = yf.youtubeUrl.value.trim();
      if (!val) return showErr(errEl, 'Paste a YouTube URL first.');
      if (!parseYouTubeId(val)) return showErr(errEl, 'Invalid YouTube link. Use youtube.com/watch?v=..., youtu.be/..., or youtube.com/shorts/...');
      const finalType = yf.type.value === 'auto' ? (/\/shorts\//i.test(val) ? 'short' : 'video') : yf.type.value;
      const btn = yf.querySelector('[type=submit]');
      setBusy(btn, true, 'Publishing video…');
      try {
        const res = await api('/videos', {
          method: 'POST',
          body: { youtubeUrl: val, title: yf.title.value.trim(), category: yf.category.value, type: finalType, tags: yf.tags.value },
        });
        closeModal();
        toast('Video published to Home!');
        onDone?.({ kind: 'video', video: res.video, postId: res.postId });
      } catch (err) {
        showErr(errEl, err.message || 'Could not publish YouTube video.');
      } finally {
        setBusy(btn, false, 'Publish Video');
      }
    });
  }

  // Video file upload form
  const uf = $('#upvf');
  if (uf) {
    const errEl = $('#upvf-err');
    let selectedFile = null;
    let objUrl = '';
    const fileIn = $('#upv-file');
    fileIn.addEventListener('change', () => {
      showErr(errEl, '');
      const file = fileIn.files?.[0];
      if (!file) return;
      if (!['video/mp4', 'video/webm'].includes(file.type) && !/\.(mp4|webm)$/i.test(file.name)) {
        fileIn.value = '';
        selectedFile = null;
        return showErr(errEl, 'Only MP4 (.mp4) or WebM (.webm) video files are supported.');
      }
      if (file.size > 25 * 1024 * 1024) {
        fileIn.value = '';
        selectedFile = null;
        return showErr(errEl, `File is ${(file.size / 1048576).toFixed(1)} MB — max allowed size is 25 MB.`);
      }
      selectedFile = file;
      if (objUrl) URL.revokeObjectURL(objUrl);
      objUrl = URL.createObjectURL(file);
      $('#upv-label').textContent = `${file.name} (${(file.size / 1048576).toFixed(1)} MB)`;
      $('#upv-video').src = objUrl;
      $('#upv-prev').hidden = false;
    });
    uf.addEventListener('submit', async (e) => {
      e.preventDefault();
      showErr(errEl, '');
      if (!selectedFile) return showErr(errEl, 'Choose an MP4 or WebM video file first.');
      const title = uf.title.value.trim();
      if (!title) return showErr(errEl, 'Enter a short caption or title for your video.');
      const btn = uf.querySelector('[type=submit]');
      setBusy(btn, true, `Uploading ${(selectedFile.size / 1048576).toFixed(1)} MB…`);
      try {
        const videoUrl = await uploadVideoFile(selectedFile);
        setBusy(btn, true, 'Publishing to feed…');
        const res = await api('/videos', {
          method: 'POST',
          body: { videoUrl, title, category: uf.category.value, type: uf.type.value, tags: uf.tags.value },
        });
        closeModal();
        toast('Video uploaded to Home!');
        onDone?.({ kind: 'video', video: res.video, postId: res.postId });
      } catch (err) {
        showErr(errEl, err.message || 'Video upload failed. Please try again.');
      } finally {
        setBusy(btn, false, 'Upload & Publish');
        if (objUrl) URL.revokeObjectURL(objUrl);
      }
    });
  }
}

async function feedView(container, { author, postId, savedOnly = false } = {}) {
  if (postId) {
    const p = await api(`/posts/${encodeURIComponent(postId)}`);
    container.innerHTML = `<a class="btn secondary small" href="#/feeds">${icon('back')}All Feeds</a><div id="posts" class="feed section"></div>`;
    const list = container.querySelector('#posts');
    list.innerHTML = postCard(p);
    bindPosts(list, [p]);
    return;
  }
  let type = '', saved = Boolean(savedOnly), tag = '', next = null, posts = [];
  // Default Home to All Kerala, while boosting user's district/sub-district to the top.
  let district = '', subDistrict = '';
  let manualRegion = false;
  const userDist = state.user?.district || '';
  const userSub = state.user?.subDistrict || '';
  let stories = [], featuredProducts = [], feedVideos = [];
  const videosMap = new Map();
  let nativeCtl = null;

  if (!author && !savedOnly) {
    container.innerHTML = `
      <div id="stories-host"></div>
      <div class="feed-toolbar">
        <div class="filter-bar">
          <select id="fd" aria-label="Filter by district"></select>
          <select id="fsd" aria-label="Filter by sub-district"></select>
        </div>
        <div class="chips" id="ptype">
          <button data-t="" class="active">All</button>
          <button data-t="official">${icon('office')}Krishi Bhavan</button>
          <button data-t="update">Crop Updates</button>
          <button data-t="seed">Seed Posters</button>
          <button data-t="method">Methods</button>
          ${state.user ? `<button data-saved="1">${icon('bookmark')}Saved</button>` : ''}
        </div>
      </div>
      ${state.user ? `<button class="card compose-prompt compact" id="compose">${avatar(state.user)}<span class="muted">${state.user.role === 'officer' ? 'Publish an official Krishi Bhavan update or story…' : 'Share a harvest update, photo, or video…'}</span>${icon('video')}</button>` : ''}
      <div id="active-tag" class="section" hidden></div>
      <div id="posts" class="feed section"></div>
      <div id="kerala-fallback" class="feed section" hidden></div>
      <div id="more-wrap" class="more-wrap"></div>`;
    const fdEl = container.querySelector('#fd');
    const fsdEl = container.querySelector('#fsd');
    const loadStoriesForRegion = async (distVal) => {
      let liveNotices = [];
      try {
        const qs = distVal ? `?district=${encodeURIComponent(distVal)}` : '';
        liveNotices = await api('/stories' + qs);
      } catch { /* keep catalog stories on offline */ }
      stories = buildStoriesList(liveNotices);
      const sh = container.querySelector('#stories-host');
      if (sh) sh.innerHTML = storiesBarHtml(stories, { canAdd: state.user?.role === 'officer' });
    };
    const sh = container.querySelector('#stories-host');
    if (sh) {
      sh.addEventListener('click', (e) => {
        if (e.target.closest('[data-story-add]')) return (location.hash = '#/inbox');
        const btn = e.target.closest('[data-story-idx]');
        if (btn) openStoryViewer(stories, Number(btn.dataset.storyIdx), (seenIdx) => {
          sh.querySelector(`[data-story-idx="${seenIdx}"]`)?.classList.add('seen');
        });
      });
    }
    if (window.bindDistrictPair) {
      window.bindDistrictPair(fdEl, fsdEl, {
        initialDistrict: '',
        initialSubDistrict: '',
        extraDistricts: state.meta.districts || [],
        allOption: true,
        onChange: (dVal, sVal) => {
          const distChanged = dVal !== district;
          district = dVal;
          subDistrict = sVal;
          manualRegion = Boolean(district || subDistrict);
          if (distChanged) loadStoriesForRegion(district || userDist);
          load(true);
        },
      });
    }
    try {
      const [sList, pList, vRes] = await Promise.all([
        api('/stories' + (userDist ? `?district=${encodeURIComponent(userDist)}` : '')),
        api('/products'),
        api('/videos?' + new URLSearchParams({
          limit: '20',
          ...prefsStore.queryParams(),
          ...(userDist && { boostDistrict: userDist }),
          ...(userSub && { boostSubDistrict: userSub }),
        })),
      ]);
      featuredProducts = pList.slice(0, 3);
      feedVideos = vRes.videos || [];
      feedVideos.forEach((v) => videosMap.set(v.videoId, v));
      stories = buildStoriesList(sList);
      if (sh) sh.innerHTML = storiesBarHtml(stories, { canAdd: state.user?.role === 'officer' });
    } catch {
      stories = buildStoriesList([]);
      if (sh) sh.innerHTML = storiesBarHtml(stories, { canAdd: state.user?.role === 'officer' });
    }
    nativeCtl = bindNativePlayers(container, { threshold: 0.55, videosMap });
  } else container.innerHTML = '<div id="posts" class="feed"></div><div id="more-wrap" class="more-wrap"></div>';

  const list = container.querySelector('#posts');
  const fallbackWrap = container.querySelector('#kerala-fallback');
  const moreWrap = container.querySelector('#more-wrap');
  const tagBanner = container.querySelector('#active-tag');

  const renderInterleaved = (postItems, videoItems) => {
    const out = [];
    // Avoid showing the same video twice if a mirrored post already carries it
    const shownVidIds = new Set(postItems.map((p) => p.youtubeId || p.videoId || p.video).filter(Boolean));
    const freshVids = videoItems.filter((v) => !shownVidIds.has(v.videoId) && !shownVidIds.has(v.videoUrl));
    let vi = 0;
    const maxLen = Math.max(postItems.length, 0);
    for (let i = 0; i < maxLen; i++) {
      out.push(postCard(postItems[i]));
      // Interleave a native-feel video card after every 1–2 posts
      if (!author && !saved && !type && !tag && vi < freshVids.length && (i === 0 || i % 2 === 1)) {
        out.push(feedVideoCard(freshVids[vi++]));
      }
      if (!author && !saved && !type && !tag && featuredProducts.length && (i === 2 || i === 6)) {
        const prod = featuredProducts[Math.floor(i / 3) % featuredProducts.length];
        if (prod) out.push(feedMarketCard(prod));
      }
    }
    // Append remaining videos seamlessly inside the main vertical feed stream
    if (!author && !saved && !type && !tag && !next) {
      while (vi < freshVids.length) {
        out.push(feedVideoCard(freshVids[vi++]));
      }
    }
    return out.join('');
  };

  const load = async (reset) => {
    if (reset) {
      next = null; posts.length = 0; list.innerHTML = '';
      if (fallbackWrap) { fallbackWrap.hidden = true; fallbackWrap.innerHTML = ''; }
    }
    const q = state.feedQuery || '';
    const useBoost = !author && !saved && !manualRegion;
    const params = new URLSearchParams({
      ...(type && { type }), ...(author && { author }), ...(saved && { saved: '1' }),
      ...(tag && { tag }), ...(district && { district }), ...(subDistrict && { subDistrict }),
      ...(useBoost && userDist && { boostDistrict: userDist }),
      ...(useBoost && userSub && { boostSubDistrict: userSub }),
      ...(q && { q }), ...(next && { before: next }), limit: 8,
    });
    const r = await api('/posts?' + params);
    const startIdx = posts.length;
    posts.push(...r.posts);
    next = r.next;

    if (reset) {
      const vidsToMix = (!author && !saved && !type && !tag && !q && !manualRegion) ? feedVideos : [];
      list.innerHTML = renderInterleaved(posts, vidsToMix);
      if (manualRegion && !q && !type && !saved && !tag && fallbackWrap && posts.length < 3) {
        try {
          const allR = await api('/posts?' + new URLSearchParams({ limit: '6', ...(userDist && { boostDistrict: userDist }) }));
          const seenIds = new Set(posts.map((p) => p.id));
          const extraPosts = (allR.posts || []).filter((p) => !seenIds.has(p.id));
          const fbItems = renderInterleaved(extraPosts, feedVideos.slice(0, 6));
          if (fbItems) {
            fallbackWrap.hidden = false;
            fallbackWrap.innerHTML = `<div class="kerala-divider"><span>More across Kerala</span><button type="button" class="link small" id="clr-region">Show All</button></div>${fbItems}`;
            bindPosts(fallbackWrap, extraPosts, { onTag: () => {} });
            fallbackWrap.querySelector('#clr-region')?.addEventListener('click', () => {
              district = ''; subDistrict = ''; manualRegion = false;
              const fd = container.querySelector('#fd'), fsd = container.querySelector('#fsd');
              if (fd && fsd && window.bindDistrictPair) { fd.value = ''; window.populateSubDistricts(fsd, '', { allowAll: true }); }
              load(true);
            });
          }
        } catch { /* ignore */ }
      }
    } else {
      const html = r.posts.map((p, idx) => {
        const absIdx = startIdx + idx;
        return postCard(p) + (absIdx === 7 && featuredProducts[1] ? feedMarketCard(featuredProducts[1]) : '');
      }).join('');
      list.insertAdjacentHTML('beforeend', html);
    }

    if (!posts.length) {
      if (saved || author || q || tag) {
        list.innerHTML = `<div class="empty card"><span class="big">${icon('feed')}</span>${saved ? 'No saved posts yet.' : author ? 'No posts yet.' : 'No posts match your search yet.'}</div>`;
      } else if (manualRegion) {
        const placeLabel = esc([subDistrict, district].filter(Boolean).join(', '));
        list.innerHTML = `<div class="card region-note"><span>No posts in <b>${placeLabel}</b> yet — showing more across Kerala below.</span></div>`;
      } else if (feedVideos.length) {
        list.innerHTML = feedVideos.map(feedVideoCard).join('');
      } else {
        list.innerHTML = `<div class="empty card"><span class="big">${icon('feed')}</span>No posts yet. Be the first to share!</div>`;
      }
    }
    nativeCtl?.observeAll();
    list.querySelectorAll('.slides:not([data-b])').forEach((sl) => { sl.dataset.b = 1; sl.addEventListener('scroll', () => { const i = Math.round(sl.scrollLeft / sl.clientWidth); sl.parentElement.querySelectorAll('.dots i').forEach((d, j) => d.classList.toggle('on', i === j)); }, { passive: true }); });
    requestAnimationFrame(() => list.querySelectorAll('.caption.clamp').forEach((c) => { if (c.scrollHeight > c.clientHeight + 2) c.nextElementSibling.hidden = false; }));
    moreWrap.innerHTML = next ? '<button class="btn secondary small" id="more">Load more</button>' : '';
  };
  bindPosts(list, posts, {
    onTag: (t) => {
      tag = t;
      if (tagBanner) {
        tagBanner.hidden = false;
        tagBanner.innerHTML = `<span class="tag">#${esc(tag)}</span> <button class="link small" id="clr-tag">Clear tag</button>`;
        tagBanner.querySelector('#clr-tag').addEventListener('click', () => { tag = ''; tagBanner.hidden = true; load(true); });
      }
      load(true).catch((err) => toast(err.message, true));
    },
  });
  moreWrap.addEventListener('click', (e) => { if (e.target.closest('#more')) load().catch((err) => toast(err.message, true)); });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => { if (es[0].isIntersecting && next) load().catch(() => {}); }, { rootMargin: '400px' });
    io.observe(moreWrap);
    state.cleanups.push(() => io.disconnect());
  }
  container.querySelector('#compose')?.addEventListener('click', () => composeSheet((created) => {
    if (created?.video?.videoId) {
      feedVideos = [created.video, ...feedVideos.filter((x) => x.videoId !== created.video.videoId)];
      videosMap.set(created.video.videoId, created.video);
    }
    load(true);
  }));
  if (!author && !savedOnly) {
    const onSearch = () => load(true).catch((err) => toast(err.message, true));
    state.onFeedSearch = onSearch;
    state.cleanups.push(() => { if (state.onFeedSearch === onSearch) state.onFeedSearch = null; });
  }
  container.querySelector('#ptype')?.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.saved) { saved = true; type = ''; } else { saved = false; type = b.dataset.t || ''; }
    [...b.parentElement.children].forEach((x) => x.classList.toggle('active', x === b));
    load(true).catch((err) => toast(err.message, true));
  });
  await load(true);
}

// ---------------- forum Q&A ----------------
function forumTopicCard(t) {
  const isQA = t.channel === 'officer-qa';
  return `<article class="card forum-card" data-topic="${t.id}">
    <div class="row spread">
      <div class="row" style="gap:.35rem">
        ${isQA ? `<span class="tag badge-official">${icon('office')}Ask Officer / Expert</span>` : `<span class="tag">Discussion</span>`}
        ${t.resolved ? `<span class="tag badge-expert">${icon('check')}Resolved</span>` : ''}
      </div>
      <span class="muted small">${ago(t.updatedAt)}</span>
    </div>
    <h3 style="margin:.15rem 0 0"${ml(t.title)}>${esc(t.title)}</h3>
    <p class="muted small clamp" style="margin:0"${ml(t.body)}>${esc(t.body)}</p>
    <div class="row spread muted small" style="margin-top:.2rem">
      <span>${esc(t.author.name)} · ${esc([t.subDistrict, t.district].filter(Boolean).join(', '))}</span>
      <span>${icon('comment')} ${t.replyCount} repl${t.replyCount === 1 ? 'y' : 'ies'}</span>
    </div>
  </article>`;
}

async function openTopicSheet(tid, onChange) {
  const t = await api(`/forum/${tid}`);
  const row = (r) => `<li class="c-row">${avatar(r.author, 'sm')}<div class="c-body">
    <div class="row" style="gap:.35rem"><a class="who" href="#/farmer/${esc(r.author.id)}" data-close>${esc(r.author.name)}</a>${roleBadge(r.author)}<span class="muted small">${ago(r.createdAt)}</span></div>
    <p${ml(r.text)}>${esc(r.text)}</p></div></li>`;
  openModal(`
    <div class="row spread"><span class="tag ${t.channel === 'officer-qa' ? 'badge-official' : ''}">${t.channel === 'officer-qa' ? 'Ask Officer / Expert' : 'Discussion'}</span>
      ${t.resolved ? '<span class="tag badge-expert">Resolved</span>' : ''}</div>
    <h2 style="margin-top:.5rem"${ml(t.title)}>${esc(t.title)}</h2>
    <div class="muted small">${esc(t.author.name)} · ${esc([t.subDistrict, t.district].filter(Boolean).join(', '))} · ${when(t.createdAt)}</div>
    <p class="section" style="white-space:pre-line"${ml(t.body)}>${esc(t.body)}</p>
    ${t.canManage ? `<div class="row"><button class="btn secondary small" id="res-btn">${icon('check')}${t.resolved ? 'Reopen' : 'Mark resolved'}</button></div>` : ''}
    <h3 class="section">Replies (${t.replies.length})</h3>
    <ul class="c-list" id="rlist">${t.replies.length ? t.replies.map(row).join('') : '<li class="muted small r-empty">No replies yet. Share your experience or advice!</li>'}</ul>
    ${state.user ? `<form class="composer" id="rf"><textarea name="text" rows="1" maxlength="1500" placeholder="Write a helpful reply…" required></textarea>
      <button class="btn small" type="submit" aria-label="Reply">${icon('send')}</button></form>` : '<a class="btn block secondary section" href="#/login" data-close>Sign in to reply</a>'}`, { close: false });
  $('#res-btn')?.addEventListener('click', async () => {
    await api(`/forum/${tid}/resolve`, { method: 'POST', body: {} });
    closeModal(); onChange?.();
  });
  const f = $('#rf');
  if (!f) return;
  autogrow(f.text);
  onSubmit(f, async (d) => {
    const r = await api(`/forum/${tid}/replies`, { method: 'POST', body: d });
    $('#rlist').querySelector('.r-empty')?.remove();
    $('#rlist').insertAdjacentHTML('beforeend', row(r));
    f.reset(); f.text.style.height = '';
    onChange?.();
  });
}

function newTopicSheet(onDone) {
  openModal(`<h2>Start a discussion</h2>
    <form class="form" id="tf">
      <div class="seg" role="radiogroup" aria-label="Channel">
        <label><input type="radio" name="channel" value="general" checked><span>${icon('forum')}General Group</span></label>
        <label><input type="radio" name="channel" value="officer-qa"><span>${icon('office')}Ask Officer / Expert</span></label>
      </div>
      <div><label for="ftitle">Question or topic</label><input id="ftitle" name="title" required maxlength="140" placeholder="e.g. Yellow leaf curl in chilli seedlings"></div>
      <div><label for="fbody">Details</label><textarea id="fbody" name="body" required maxlength="3000" placeholder="Crop stage, weather, what you have tried…"></textarea></div>
      <div class="two">
        <div><label for="fdist">District</label><input id="fdist" name="district" value="${esc(state.user?.district || '')}" required maxlength="60"></div>
        <div><label for="fsdist">Sub-District / Panchayat</label><input id="fsdist" name="subDistrict" value="${esc(state.user?.subDistrict || '')}" maxlength="80"></div>
      </div>
      <button class="btn block" type="submit">${icon('send')}Post to Forum</button>
    </form>`);
  onSubmit($('#tf'), async (d) => { await api('/forum', { method: 'POST', body: d }); closeModal(); toast('Posted to forum'); onDone?.(); });
}

async function forumView(container) {
  let channel = '', district = '', subDistrict = '';
  const ds = state.meta.districts || [];
  const sds = state.meta.subDistricts || [];
  container.innerHTML = `
    <div class="row spread">
      <div class="chips" id="fch" style="margin:0"><button data-c="" class="active">All</button><button data-c="officer-qa">${icon('office')}Ask Officer / Expert</button><button data-c="general">Group Discussions</button></div>
      ${state.user ? `<button class="btn small" id="new-topic">${icon('plus')}Ask / Discuss</button>` : '<a class="btn secondary small" href="#/login">Sign in to post</a>'}
    </div>
    <div class="section search">${icon('search')}<input id="forq" type="search" placeholder="Search questions, crops or district…" aria-label="Search forum"></div>
    <div class="filter-bar">
      <select id="ford" aria-label="Filter by district"><option value="">All districts</option>${ds.map((d) => `<option value="${esc(d)}">${esc(d)}</option>`).join('')}</select>
      <select id="forsd" aria-label="Filter by sub-district"><option value="">All sub-districts</option>${sds.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join('')}</select>
    </div>
    <div id="forlist" class="list two-col section"></div>`;
  const list = container.querySelector('#forlist');
  const load = async () => {
    const q = container.querySelector('#forq').value;
    const items = await api('/forum?' + new URLSearchParams({ ...(channel && { channel }), ...(district && { district }), ...(subDistrict && { subDistrict }), ...(q && { q }) }));
    list.innerHTML = items.length ? items.map(forumTopicCard).join('') : `<div class="empty card" style="grid-column:1/-1"><span class="big">${icon('forum')}</span>No discussions match yet.</div>`;
  };
  container.querySelector('#new-topic')?.addEventListener('click', () => newTopicSheet(load));
  container.querySelector('#fch').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    channel = b.dataset.c;
    [...b.parentElement.children].forEach((x) => x.classList.toggle('active', x === b));
    load();
  });
  let t;
  container.querySelector('#forq').addEventListener('input', () => { clearTimeout(t); t = setTimeout(load, 250); });
  container.querySelector('#ford').addEventListener('change', (e) => { district = e.target.value; load(); });
  container.querySelector('#forsd').addEventListener('change', (e) => { subDistrict = e.target.value; load(); });
  list.addEventListener('click', (e) => {
    const card = e.target.closest('[data-topic]');
    if (card) openTopicSheet(card.dataset.topic, load).catch((err) => toast(err.message, true));
  });
  await load();
}

// ---------------- mentorship ----------------
function mentorCard(m) {
  let action = '';
  if (isFarmer()) {
    if (m.request?.status === 'active') action = `<a class="btn small" href="#/messages/${m.request.threadId}">${icon('message')}Message</a>`;
    else if (m.request?.status === 'pending') action = `<a class="btn secondary small" href="#/messages/${m.request.threadId}">${icon('clock')}Requested</a>`;
    else if (m.slots > 0) action = `<button class="btn small" data-request="${m.id}">${icon('mentor')}Request mentor</button>`;
    else action = '<button class="btn secondary small" disabled>No slots right now</button>';
  } else if (!state.user) action = '<a class="btn secondary small" href="#/login">Sign in to request</a>';
  return `<article class="card mentor">
    <div class="m-head">${avatar(m, 'lg')}<div class="ph-main"><div class="ph-name">${nameLine(m)}${roleBadge(m)}</div>
      <div class="muted small">${experience(m)}</div>
      <div class="small ${m.slots ? 'ok' : 'muted'}">${m.slots ? `${m.slots} of ${m.capacity} mentee slot${m.capacity === 1 ? '' : 's'} open` : 'All slots taken'}</div></div></div>
    ${m.note ? `<p class="m-note"${ml(m.note)}>${esc(m.note)}</p>` : ''}
    ${m.topics.length ? `<div class="row tags">${m.topics.map((t) => `<span class="tag"${ml(t)}>${esc(t)}</span>`).join('')}</div>` : ''}
    ${action ? `<div class="actions">${action}</div>` : ''}</article>`;
}

function requestMentorSheet(m, onDone) {
  openModal(`<div class="row" style="flex-wrap:nowrap">${avatar(m, 'lg')}<div><h2 style="margin:0"${ml(m.name)}>Ask ${esc(m.name)} to mentor you</h2><div class="muted small">${experience(m)}</div></div></div>
    <form class="form section" id="mrf"><div><label for="mrm">Introduce yourself</label>
      <textarea id="mrm" name="message" maxlength="1000" required placeholder="What do you grow, and what would you like help with?"></textarea></div>
      <button class="btn block" type="submit">${icon('send')}Send request</button></form>`);
  onSubmit($('#mrf'), async (d) => {
    const t = await api(`/mentors/${m.id}/request`, { method: 'POST', body: d });
    closeModal(); toast('Request sent. You can chat once they accept.'); onDone?.(t);
  });
}

function mentorSettingsSheet(me, onDone) {
  openModal(`<h2>Mentor farmers</h2>
    <p class="muted small">Share your farming & technical expertise. Beginners can request you, and you choose whom to accept.</p>
    <form class="form" id="msf">
      <label class="check"><input type="checkbox" name="open" ${me.open ? 'checked' : ''}> Open to new mentees</label>
      <div><label for="mtp">Topics you can help with</label><input id="mtp" name="topics" value="${esc(me.topics.join(', '))}" placeholder="Pepper, drip irrigation, organic pest control"></div>
      <div><label for="mnt">Short note</label><textarea id="mnt" name="note" maxlength="300" style="min-height:72px" placeholder="How you like to help">${esc(me.note)}</textarea></div>
      <div><label for="mcap">Mentee slots</label><input id="mcap" name="capacity" type="number" min="1" max="10" step="1" inputmode="numeric" value="${me.capacity}"></div>
      <button class="btn block" type="submit">Save</button></form>`);
  onSubmit($('#msf'), async (d) => { await api('/mentors/me', { method: 'PUT', body: d }); closeModal(); toast(d.open ? 'You are listed as a mentor' : 'Mentor settings saved'); onDone?.(); });
}

async function mentorsView(container) {
  const ds = state.meta.districts || [];
  let district = '';
  container.innerHTML = `<div id="mine"></div>
    <div class="section search">${icon('search')}<input id="mq" type="search" placeholder="Search by crop, district or name" aria-label="Search mentors"></div>
    <div class="filter-bar"><select id="md" aria-label="Filter mentors by district"><option value="">All districts</option>${ds.map((d) => `<option value="${esc(d)}">${esc(d)}</option>`).join('')}</select></div>
    <div id="mlist" class="list two-col section"></div>`;
  const mine = container.querySelector('#mine');
  const renderMine = async () => {
    if (!['farmer', 'mentor'].includes(state.user?.role)) { mine.innerHTML = ''; return; }
    const [me, threads] = await Promise.all([api('/mentors/me'), api('/threads')]);
    const ms = threads.filter((t) => t.kind === 'mentorship' && ['pending', 'active'].includes(t.status));
    const row = (t) => `<a class="t-row" href="#/messages/${t.id}">${avatar(t.other, 'sm')}<span class="t-main"><b${ml(t.other.name)}>${esc(t.other.name)}</b>
      <span class="muted small">${t.role === 'owner' ? 'Mentee' : 'Mentor'}${t.status === 'pending' ? (t.role === 'owner' ? ' · wants your help' : ' · request sent') : ''}</span></span>
      ${t.status === 'pending' ? `<span class="tag amber">Pending</span>` : ''}${t.unread ? `<span class="count">${t.unread}</span>` : ''}${icon('chevron', 'chev')}</a>`;
    let offer;
    if (me.eligible) {
      offer = me.open
        ? `<div class="row spread"><div><b>You’re mentoring</b><div class="muted small">${me.active} of ${me.capacity} slots used</div></div><button class="btn secondary small" id="msettings">${icon('edit')}Edit</button></div>`
        : `<div class="row spread"><div><b>Share your experience</b><div class="muted small">Offer 1-on-1 guidance to beginners.</div></div><button class="btn small" id="msettings">${icon('mentor')}Offer to mentor</button></div>`;
    } else {
      offer = `<div class="muted small">Mentors are veteran farmers (${me.veteranYears}+ yrs) or registered Experts. Find one below and ask for guidance.${state.user.yearsFarming == null ? ' <a href="#" id="addexp">Add your experience</a>' : ''}</div>`;
    }
    mine.innerHTML = `<div class="card mine-card">${offer}${ms.length ? `<div class="t-list">${ms.map(row).join('')}</div>` : ''}</div>`;
    mine.querySelector('#msettings')?.addEventListener('click', () => mentorSettingsSheet(me, () => { renderMine(); load(); }));
    mine.querySelector('#addexp')?.addEventListener('click', (e) => { e.preventDefault(); editProfileSheet(() => renderMine()); });
  };
  let mentors = [];
  const list = container.querySelector('#mlist');
  const load = async () => {
    mentors = await api('/mentors?' + new URLSearchParams({ q: container.querySelector('#mq').value, ...(district && { district }) }));
    list.innerHTML = mentors.length ? mentors.map(mentorCard).join('') : `<div class="empty card" style="grid-column:1/-1"><span class="big">${icon('mentor')}</span>No mentors match yet.</div>`;
  };
  let t;
  container.querySelector('#mq').addEventListener('input', () => { clearTimeout(t); t = setTimeout(load, 250); });
  container.querySelector('#md').addEventListener('change', (e) => { district = e.target.value; load(); });
  list.addEventListener('click', (e) => {
    const b = e.target.closest('[data-request]'); if (!b) return;
    requestMentorSheet(mentors.find((m) => m.id === b.dataset.request), () => { load(); renderMine(); refreshCommunity().then(renderChrome); });
  });
  await Promise.all([renderMine(), load()]);
}

// ---------------- nearby directory ----------------
async function directoryView(container) {
  let role = '', district = state.user?.district || '', subDistrict = '';
  const ds = state.meta.districts || [];
  const sds = state.meta.subDistricts || [];
  container.innerHTML = `
    <div class="search">${icon('search')}<input id="dq" type="search" placeholder="Search farmers, mentors, vendors, crops or place…" aria-label="Search directory"></div>
    <div class="filter-bar">
      <select id="drole" aria-label="Role"><option value="">All roles</option><option value="farmer">Farmers</option><option value="mentor">Experts / Mentors</option><option value="vendor">Seed &amp; Agri Vendors</option><option value="officer">Krishi Bhavan</option></select>
      <select id="ddist" aria-label="District"><option value="">All districts</option>${ds.map((d) => `<option value="${esc(d)}" ${d === district ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select>
      <select id="dsdist" aria-label="Sub-District"><option value="">All sub-districts</option>${sds.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join('')}</select>
    </div>
    <div id="dirlist" class="list two-col section"></div>`;
  const list = container.querySelector('#dirlist');
  const load = async () => {
    const q = container.querySelector('#dq').value;
    const rows = await api('/directory?' + new URLSearchParams({ ...(role && { role }), ...(district && { district }), ...(subDistrict && { subDistrict }), ...(q && { q }) }));
    list.innerHTML = rows.length ? rows.map((u) => `
      <article class="card">
        <div class="m-head">${avatar(u, 'lg')}<div class="ph-main">
          <div class="ph-name">${['farmer', 'mentor', 'vendor'].includes(u.role) ? nameLine(u) : `<b${ml(u.name)}>${esc(u.name)}</b>`}${roleBadge(u)}</div>
          <div class="muted small">${esc(ROLE_LABEL[u.role] || u.role)}${u.farmName ? ` · ${esc(u.farmName)}` : ''}</div>
          <div class="muted small">${icon('pin')} ${esc(locText(u) || u.district)}</div>
        </div></div>
        ${u.crops?.length ? `<div class="row tags">${cropChips(u.crops)}</div>` : ''}
        ${u.bio ? `<p class="small clamp" style="margin:.45rem 0 0">${esc(u.bio)}</p>` : ''}
      </article>`).join('') : `<div class="empty card" style="grid-column:1/-1"><span class="big">${icon('users')}</span>No members found in this area.</div>`;
  };
  let t;
  container.querySelector('#dq').addEventListener('input', () => { clearTimeout(t); t = setTimeout(load, 250); });
  container.querySelector('#drole').addEventListener('change', (e) => { role = e.target.value; load(); });
  container.querySelector('#ddist').addEventListener('change', (e) => { district = e.target.value; load(); });
  container.querySelector('#dsdist').addEventListener('change', (e) => { subDistrict = e.target.value; load(); });
  await load();
}

// ---------------- seed exchange ----------------
function seedCard(s) {
  let action = '';
  if (s.mine) {
    action = `${s.pendingRequests ? `<a class="btn small" href="#/messages">${icon('message')}${s.pendingRequests} request${s.pendingRequests === 1 ? '' : 's'}</a>` : ''}
      <button class="btn secondary small" data-toggle-seed="${s.id}" data-status="${s.status}">${s.status === 'open' ? `${icon('check')}Mark as done` : `${icon('show')}Reopen`}</button>`;
  } else if (isFarmer()) {
    if (s.request) action = `<a class="btn secondary small" href="#/messages/${s.request.threadId}">${icon(s.request.status === 'active' ? 'message' : 'clock')}${s.request.status === 'active' ? 'Message' : 'Requested'}</a>`;
    else action = `<button class="btn small" data-req-seed="${s.id}">${icon(s.mode === 'swap' ? 'swap' : 'gift')}${s.mode === 'swap' ? 'Offer a swap' : 'Request seeds'}</button>`;
  } else if (!state.user) action = '<a class="btn secondary small" href="#/login">Sign in to request</a>';
  return `<article class="card seed ${s.status}">
    <div class="s-top"><div class="s-img s-ph">${icon('seed')}</div>
      <div class="ph-main"><h3${ml(s.crop + s.variety)}>${esc(s.crop)}${s.variety ? ` <span class="muted">· ${esc(s.variety)}</span>` : ''}</h3>
        <div class="row tags">${s.mode === 'swap' ? `<span class="tag blue">${icon('swap')}Swap</span>` : `<span class="tag">${icon('gift')}Free</span>`}<span class="tag grey"${ml(s.quantity)}>${esc(s.quantity)}</span>${harvestTag(s.harvestDate)}${s.status === 'closed' ? '<span class="tag grey">Done</span>' : ''}</div>
        <div class="muted small s-owner">${avatar(s.owner, 'xs')}${nameLine(s.owner)} · ${esc(s.district)} · ${ago(s.createdAt)}</div></div></div>
    ${s.mode === 'swap' && s.wants ? `<p class="small s-wants"${ml(s.wants)}><b>Wants:</b> ${esc(s.wants)}</p>` : ''}
    ${s.description ? `<p class="small clamp"${ml(s.description)}>${esc(s.description)}</p>` : ''}
    ${action ? `<div class="actions">${action}</div>` : ''}</article>`;
}

function seedFormSheet(onDone) {
  openModal(`<h2>Share surplus seeds</h2><p class="muted small">Give them away or swap with farmers nearby.</p>
    <form class="form" id="sf">
      <div class="seg" role="radiogroup" aria-label="Exchange type"><label><input type="radio" name="mode" value="give" checked><span>${icon('gift')}Give away</span></label><label><input type="radio" name="mode" value="swap"><span>${icon('swap')}Swap</span></label></div>
      <div class="two"><div><label for="scrop">Crop</label><input id="scrop" name="crop" required maxlength="60" placeholder="Paddy / നെല്ല്"></div>
        <div><label for="svar">Variety</label><input id="svar" name="variety" maxlength="80" placeholder="e.g. Uma"></div></div>
      <div><label for="sqty">Quantity</label><input id="sqty" name="quantity" required maxlength="40" placeholder="e.g. 2 kg, 50 seedlings"></div>
      <div id="wants-row" hidden><label for="swants">What would you like in exchange?</label><input id="swants" name="wants" maxlength="160" placeholder="e.g. any cowpea variety"></div>
      ${harvestInput()}
      <div><label for="sdesc">Details <span class="muted">(optional)</span></label><textarea id="sdesc" name="description" maxlength="600" style="min-height:72px" placeholder="Germination, storage, how you grew them"></textarea></div>
      <button class="btn block" type="submit">List seeds</button></form>`);
  const f = $('#sf');
  f.addEventListener('change', (e) => { if (e.target.name === 'mode') { const swap = e.target.value === 'swap'; $('#wants-row').hidden = !swap; f.wants.required = swap; } });
  onSubmit(f, async (d) => {
    await api('/seeds', { method: 'POST', body: d });
    closeModal(); toast('Seeds listed'); onDone?.();
  });
}

function seedRequestSheet(s, onDone) {
  const swap = s.mode === 'swap';
  openModal(`<h2${ml(s.crop)}>${swap ? 'Offer a swap' : 'Request seeds'}: ${esc(s.crop)}${s.variety ? ` · ${esc(s.variety)}` : ''}</h2>
    <p class="muted small">${esc(s.quantity)} from ${esc(s.owner.name)}, ${esc(s.district)}${swap && s.wants ? `. Wants: ${esc(s.wants)}` : ''}</p>
    <form class="form" id="srf">
      ${swap ? '<div><label for="soff">What you can give in exchange</label><input id="soff" name="offer" required maxlength="160" placeholder="e.g. Kanakamani cowpea, 250 g"></div>' : ''}
      <div><label for="smsg">Message</label><textarea id="smsg" name="message" required maxlength="1000" placeholder="How much you need and how you could collect them"></textarea></div>
      <button class="btn block" type="submit">${icon('send')}Send request</button></form>`);
  onSubmit($('#srf'), async (d) => { await api(`/seeds/${s.id}/request`, { method: 'POST', body: d }); closeModal(); toast('Request sent'); onDone?.(); });
}

async function seedsView(container, { owner } = {}) {
  let mode = '', seeds = [];
  container.innerHTML = owner ? '<div id="slist" class="list two-col"></div>' : `
    ${isFarmer() ? `<button class="card compose-prompt" id="addseed"><span class="mi">${icon('seed')}</span><span class="muted">Have surplus seeds? Give away or swap…</span>${icon('plus')}</button>` : ''}
    <div class="section search">${icon('search')}<input id="sq" type="search" placeholder="Search crop, variety or district" aria-label="Search seeds"></div>
    <div class="chips" id="smode">${[['', 'All'], ['give', 'Free'], ['swap', 'Swap']].map(([v, l]) => `<button data-m="${v}" class="${v ? '' : 'active'}">${l}</button>`).join('')}</div>
    <div id="smine"></div><div id="slist" class="list two-col section"></div>`;
  const list = container.querySelector('#slist');
  const load = async () => {
    const q = container.querySelector('#sq')?.value || '';
    seeds = await api('/seeds?' + new URLSearchParams({ ...(mode && { mode }), ...(q && { q }), ...(owner && { owner }) }));
    const mineList = !owner && isFarmer() ? await api(`/seeds?owner=${state.user.id}`) : [];
    const others = owner ? seeds : seeds.filter((s) => !s.mine);
    const smine = container.querySelector('#smine');
    if (smine) smine.innerHTML = mineList.length ? `<h2 class="section">Your listings</h2><div class="list two-col">${mineList.map(seedCard).join('')}</div><h2 class="section">From other farmers</h2>` : '';
    seeds = [...others, ...mineList];
    list.innerHTML = others.length ? others.map(seedCard).join('') : `<div class="empty card" style="grid-column:1/-1"><span class="big">${icon('seed')}</span>No seed listings ${owner ? 'yet' : 'match'}.</div>`;
  };
  container.addEventListener('click', async (e) => {
    try {
      const r = e.target.closest('[data-req-seed]'); if (r) return seedRequestSheet(seeds.find((s) => s.id === r.dataset.reqSeed), load);
      const tg = e.target.closest('[data-toggle-seed]');
      if (tg) { await api(`/seeds/${tg.dataset.toggleSeed}`, { method: 'PATCH', body: { status: tg.dataset.status === 'open' ? 'closed' : 'open' } }); toast(tg.dataset.status === 'open' ? 'Marked as done' : 'Listing reopened'); return load(); }
      if (e.target.closest('#addseed')) return seedFormSheet(load);
    } catch (err) { toast(err.message, true); }
  });
  let t;
  container.querySelector('#sq')?.addEventListener('input', () => { clearTimeout(t); t = setTimeout(load, 250); });
  container.querySelector('#smode')?.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    mode = b.dataset.m;
    [...b.parentElement.children].forEach((x) => x.classList.toggle('active', x === b));
    load();
  });
  await load();
}

// ---------------- profile editing ----------------
function editProfileSheet(onDone) {
  const u = state.user;
  const hasFarm = ['user', 'farmer', 'mentor', 'vendor'].includes(u.role);
  openModal(`<h2>Edit profile</h2>
    <form class="form" id="epf">
      <div><label for="ep-name">Name</label><input id="ep-name" name="name" required maxlength="80" value="${esc(u.name)}" autocomplete="name"></div>
      <div class="two">
        <div><label for="ep-d">District</label><select id="ep-d" name="district" required></select></div>
        <div><label for="ep-sd">Sub-District / Block</label><select id="ep-sd" name="subDistrict" disabled><option value="">Select district first</option></select></div>
      </div>
      <div><label for="ep-pl">Place / Locality</label><input id="ep-pl" name="place" maxlength="100" value="${esc(u.place || '')}" placeholder="Exact village, junction, or ward"></div>
      ${hasFarm ? `<div><label for="ep-farm">${u.role === 'vendor' ? 'Store / Nursery name' : 'Farm name'}</label><input id="ep-farm" name="farmName" maxlength="80" value="${esc(u.farmName || '')}"></div>
      <div class="two"><div><label for="ep-y">Years experience</label><input id="ep-y" name="yearsFarming" type="number" inputmode="numeric" min="0" max="80" step="1" value="${u.yearsFarming ?? ''}"></div>
        <div><label for="ep-c">${u.role === 'vendor' ? 'Specialties' : 'Main crops'}</label><input id="ep-c" name="crops" value="${esc((u.crops || []).join(', '))}" placeholder="Paddy, banana"></div></div>
      <p class="muted small" style="margin:-.4rem 0 0">Farmers with 10+ years get a Veteran badge and can mentor.</p>
      <div><label for="ep-bio">About you</label><textarea id="ep-bio" name="bio" maxlength="400" style="min-height:80px" placeholder="What you grow or offer">${esc(u.bio || '')}</textarea></div>` : ''}
      <button class="btn block" type="submit">Save profile</button></form>`);
  window.bindDistrictPair?.($('#ep-d'), $('#ep-sd'), {
    initialDistrict: u.district || '',
    initialSubDistrict: u.subDistrict || '',
    extraDistricts: state.meta.districts || [],
  });
  onSubmit($('#epf'), async (d) => {
    await api('/me/profile', { method: 'PATCH', body: d });
    await refreshUser();
    closeModal(); toast('Profile saved'); onDone?.();
  });
}

// ---------------- messages ----------------
const eventText = (m, t, meId) => {
  const who = m.event.by === meId ? 'You' : t.other.name;
  return { accepted: `${who} accepted the request`, declined: `${who} declined the request`, cancelled: `${who} cancelled the request`, ended: `${who} ended this ${t.kind === 'mentorship' ? 'mentorship' : 'exchange'}` }[m.event.type] || '';
};

function threadRow(t) {
  const [label, color] = THREAD_STATUS[t.status];
  const last = t.last ? (t.last.event ? eventText(t.last, t, state.user.id) : `${t.last.from === state.user.id ? 'You: ' : ''}${t.last.text}`) : '';
  return `<a class="card t-card ${t.unread ? 'unread' : ''}" href="#/messages/${t.id}">${avatar(t.other)}
    <span class="t-main"><span class="row spread"><b${ml(t.other.name)}>${esc(t.other.name)}</b><span class="muted small">${t.last ? ago(t.last.at) : ''}</span></span>
      <span class="small t-ctx">${icon(t.kind === 'mentorship' ? 'mentor' : 'seed')}<span class="t-title"${ml(t.context.title)}>${esc(t.context.title)}</span>${t.status !== 'active' ? `<span class="tag ${color}">${label}</span>` : ''}</span>
      <span class="muted small t-last"${ml(last)}>${esc(last)}</span></span>${t.unread ? `<span class="count">${t.unread}</span>` : ''}</a>`;
}

async function threadView(id) {
  let t = await api(`/threads/${id}`);
  const me = state.user.id;
  let lastAt = 0;
  const bubble = (m) => m.event
    ? `<li class="ev">${esc(eventText(m, t, me))}</li>`
    : `<li class="msg ${m.from === me ? 'me' : ''}"><p${ml(m.text)}>${esc(m.text)}</p><time>${when(m.at)}</time></li>`;
  const banner = () => {
    const name = esc(t.other.name);
    if (t.status === 'pending' && t.role === 'owner') return `<div class="banner"><p>${t.kind === 'mentorship' ? `${name} would like you to mentor them.` : `${name} would like your seeds.`}</p>
      <div class="row"><button class="btn small" data-act="accept">${icon('check')}Accept</button><button class="btn danger small" data-act="decline">${icon('x')}Decline</button></div></div>`;
    if (t.status === 'pending') return `<div class="banner"><p>Waiting for ${name} to accept. You can chat once they do.</p><button class="btn secondary small" data-act="cancel">Cancel request</button></div>`;
    if (t.status === 'active') return `<div class="banner slim"><span class="small muted">${t.kind === 'mentorship' ? (t.role === 'owner' ? 'You are mentoring ' + name : name + ' is your mentor') : 'Arrange the handover here'}</span>
      <button class="link small" data-act="end">${t.kind === 'mentorship' ? 'End mentorship' : 'Mark exchange done'}</button></div>`;
    return `<div class="banner slim"><span class="small muted">This conversation is closed.</span></div>`;
  };
  view.innerHTML = `<div class="chat">
    <header class="chat-head"><a class="icon-btn" href="#/messages" aria-label="Back to messages">${icon('back')}</a>${avatar(t.other)}
      <div class="ph-main"><a class="who" href="#/farmer/${esc(t.other.id)}"${ml(t.other.name)}>${esc(t.other.name)}</a>${t.other.veteran ? veteranBadge(t.other) : ''}
        <div class="muted small"${ml(t.context.title)}>${esc(t.context.title)}${t.offer ? ` · offers <span${ml(t.offer)}>${esc(t.offer)}</span>` : ''}</div></div></header>
    <div id="banner">${banner()}</div>
    <ol class="msgs" id="msgs"></ol>
    ${['active', 'pending'].includes(t.status) ? `<form class="composer chat-compose" id="mf"><textarea name="text" rows="1" maxlength="1000" placeholder="${t.status === 'active' ? 'Message…' : 'Waiting for them to accept'}" aria-label="Message" required ${t.status === 'active' ? '' : 'disabled'}></textarea>
      <button class="btn small" type="submit" aria-label="Send" ${t.status === 'active' ? '' : 'disabled'}>${icon('send')}</button></form>` : ''}</div>`;
  const msgs = $('#msgs');
  const append = (list) => {
    if (!list.length) return;
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 80;
    msgs.insertAdjacentHTML('beforeend', list.map(bubble).join(''));
    lastAt = list[list.length - 1].at;
    if (atBottom || list.some((m) => m.from === me)) window.scrollTo(0, document.documentElement.scrollHeight);
  };
  append(t.messages);
  window.scrollTo(0, document.documentElement.scrollHeight);
  refreshCommunity().then(renderChrome);
  const poll = setInterval(async () => {
    if (document.hidden) return;
    try {
      const r = await api(`/threads/${id}?after=${lastAt}`);
      append(r.messages);
      if (r.status !== t.status) { t = r; route(); }
    } catch { /* offline: try again next tick */ }
  }, 4000);
  state.cleanups.push(() => clearInterval(poll));
  $('#banner').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const ask = { decline: 'Decline this request?', cancel: 'Cancel your request?', end: t.kind === 'mentorship' ? 'End this mentorship?' : 'Mark this exchange as done?' }[b.dataset.act];
    if (ask && !confirm(ask)) return;
    try { await api(`/threads/${id}/${b.dataset.act}`, { method: 'POST', body: {} }); route(); } catch (err) { toast(err.message, true); }
  });
  const f = $('#mf');
  if (f && t.status === 'active') {
    autogrow(f.text);
    onSubmit(f, async (d) => {
      const m = await api(`/threads/${id}/messages`, { method: 'POST', body: d });
      f.reset(); f.text.style.height = '';
      append([m]);
    });
  }
}

// ---------------- Profile 3-column grid (Posts | Saved) ----------------
function openVideoPreviewModal(v) {
  const id = v.videoId || '';
  const body = v.videoUrl
    ? `<video class="nv-preview-vid" src="${esc(v.videoUrl)}" autoplay muted loop playsinline controls style="max-height:70vh"></video>`
    : `<div class="yt-embed"><iframe src="https://www.youtube.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&modestbranding=1" title="${esc(v.title)}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`;
  openModal(`<h2${ml(v.title)}>${esc(v.title)}</h2>${body}<div class="row spread section" style="margin-top:.65rem"><span class="tag">${esc(v.category || 'Agriculture')}</span><span class="muted small">${esc(formatViews(v.views))}</span></div>`);
}

async function renderProfileMediaGrid(host, { userId, tab = 'posts', isOwn = false } = {}) {
  host.innerHTML = '<div class="muted small" style="padding:1.25rem;text-align:center">Loading…</div>';
  if (tab === 'saved') {
    if (!isOwn) { host.innerHTML = '<div class="empty">Saved items are private.</div>'; return; }
    const [pRes, vRes] = await Promise.all([
      api('/posts?saved=1&limit=30'),
      api('/videos?saved=1&limit=48'),
    ]);
    const vids = vRes.videos || [];
    const vidsById = new Map(vids.map((v) => [v.videoId, v]));
    const tiles = [
      ...vids.map((v) => ({
        isVideo: true,
        vid: v.videoId,
        label: v.title,
        media: v.videoUrl
          ? `<video src="${esc(v.videoUrl)}" muted playsinline preload="metadata"></video>`
          : `<img src="${esc(v.thumbnail || `https://img.youtube.com/vi/${v.videoId}/hqdefault.jpg`)}" alt="${esc(v.title)}" loading="lazy">`,
        stat: v.likes,
      })),
      ...(pRes.posts || []).map((p) => ({
        isVideo: false,
        href: `#/feeds/${esc(p.id)}`,
        label: p.text || 'Saved post',
        media: p.photos?.[0]
          ? `<img src="${esc(p.photos[0])}" alt="" loading="lazy">`
          : `<div class="ig-text-tile">${esc((p.text || 'Saved post').slice(0, 90))}</div>`,
        stat: p.likes,
      })),
    ];
    host.innerHTML = tiles.length
      ? `<div class="ig-grid">${tiles.map((t) => (t.isVideo
        ? `<button type="button" class="ig-tile" data-open-vid="${esc(t.vid)}" aria-label="${esc(t.label)}">${t.media}<span class="ig-badge">${icon('video')}</span><span class="ig-overlay"><span>${icon('heart')}${formatCountShort(t.stat)}</span></span></button>`
        : `<a class="ig-tile" href="${t.href}" aria-label="${esc(t.label)}">${t.media}<span class="ig-overlay"><span>${icon('heart')}${formatCountShort(t.stat)}</span></span></a>`)).join('')}</div>`
      : `<div class="empty"><span class="big">${icon('bookmark')}</span>No saved posts or videos yet.</div>`;
    host.querySelector('.ig-grid')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-open-vid]');
      if (btn && vidsById.has(btn.dataset.openVid)) openVideoPreviewModal(vidsById.get(btn.dataset.openVid));
    });
    return;
  }

  // Posts tab (3-column grid mixing photo/text posts + videos)
  const [pRes, vRes] = await Promise.all([
    api('/posts?' + new URLSearchParams({ author: userId, limit: '30' })),
    api('/videos?' + new URLSearchParams({ author: userId, limit: '30' })),
  ]);
  const vidsById = new Map((vRes.videos || []).map((v) => [v.videoId, v]));
  const postVidIds = new Set((pRes.posts || []).map((p) => p.youtubeId || p.video).filter(Boolean));
  const combined = [
    ...(pRes.posts || []).map((p) => ({ at: p.createdAt, kind: 'post', p })),
    ...(vRes.videos || []).filter((v) => !postVidIds.has(v.videoId) && !postVidIds.has(v.videoUrl)).map((v) => ({ at: v.createdAt, kind: 'video', v })),
  ].sort((a, b) => b.at - a.at);

  if (!combined.length) {
    host.innerHTML = `<div class="empty"><span class="big">${icon('image')}</span>No posts yet.${isOwn ? '<button type="button" class="btn secondary small section" id="ig-empty-add">+ New Video / Post</button>' : ''}</div>`;
    host.querySelector('#ig-empty-add')?.addEventListener('click', () => composeSheet(() => renderProfileMediaGrid(host, { userId, tab, isOwn })));
    return;
  }
  host.innerHTML = `<div class="ig-grid">${combined.map((item) => {
    if (item.kind === 'video') {
      const v = item.v;
      const thumb = v.videoUrl
        ? `<video src="${esc(v.videoUrl)}" muted playsinline preload="metadata"></video>`
        : `<img src="${esc(v.thumbnail || `https://img.youtube.com/vi/${v.videoId}/hqdefault.jpg`)}" alt="${esc(v.title)}" loading="lazy">`;
      return `<button type="button" class="ig-tile" data-open-vid="${esc(v.videoId)}" aria-label="${esc(v.title)}">${thumb}<span class="ig-badge">${icon('video')}</span><span class="ig-overlay"><span>${icon('play')}${formatCountShort(v.views)}</span></span></button>`;
    }
    const p = item.p;
    const isVid = Boolean(p.video || p.youtubeId);
    const media = p.photos?.[0]
      ? `<img src="${esc(p.photos[0])}" alt="" loading="lazy">`
      : p.video
        ? `<video src="${esc(p.video)}" muted playsinline preload="metadata"></video>`
        : p.youtubeId
          ? `<img src="https://img.youtube.com/vi/${esc(p.youtubeId)}/hqdefault.jpg" alt="" loading="lazy">`
          : `<div class="ig-text-tile">${esc((p.text || 'Update').slice(0, 90))}</div>`;
    return `<a class="ig-tile" href="#/feeds/${esc(p.id)}" aria-label="${esc(p.text || 'Post')}">${media}${isVid ? `<span class="ig-badge">${icon('video')}</span>` : ''}<span class="ig-overlay"><span>${icon('heart')}${formatCountShort(p.likes)}</span></span></a>`;
  }).join('')}</div>`;
  host.querySelector('.ig-grid')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-open-vid]');
    if (btn && vidsById.has(btn.dataset.openVid)) openVideoPreviewModal(vidsById.get(btn.dataset.openVid));
  });
}

// ---------------- 2-pane Community Chat & Group Hub ----------------
function fmtDateDivider(ts) {
  const d = new Date(ts);
  const now = new Date();
  const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  if (sameDay(d, now)) return 'Today';
  const y = new Date(now); y.setDate(now.getDate() - 1);
  if (sameDay(d, y)) return 'Yesterday';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric' });
}

function fmtMsgTime(ts) {
  return new Date(ts).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

async function openNewGroupModal(onCreated) {
  if (!state.user) return openSignInModal('Sign in to create a farmer group.');
  let farmers = [];
  try { farmers = await api('/community/farmers'); } catch { /* empty */ }
  const districts = state.meta.districts || [];
  openModal(`<h2>New Farmer Group</h2>
    <p class="muted small" style="margin:-.25rem 0 .75rem">Create a group for crop advice, seed sharing, or local Krishi Bhavan updates.</p>
    <div id="ng-err" class="cm-err" role="alert" hidden></div>
    <form class="form" id="ngf">
      <div><label for="ng-name">Group name</label><input id="ng-name" name="name" required maxlength="80" placeholder="e.g. Chalakudy Paddy Farmers"></div>
      <div class="two">
        <div><label for="ng-crop">Crop focus</label><input id="ng-crop" name="cropFocus" maxlength="40" placeholder="e.g. Paddy, Organic"></div>
        <div><label for="ng-dist">District scope</label><select id="ng-dist" name="district"><option value="ALL">All Kerala</option>${districts.map((d) => `<option value="${esc(d)}" ${d === state.user.district ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select></div>
      </div>
      <div><label for="ng-sub">Sub-District / Block <span class="muted">(optional)</span></label><input id="ng-sub" name="subDistrict" maxlength="80" value="${esc(state.user.subDistrict || '')}" placeholder="e.g. Kondotty, Chalakudy"></div>
      <div><label for="ng-desc">Description</label><textarea id="ng-desc" name="description" maxlength="300" style="min-height:66px" placeholder="What is this group about?"></textarea></div>
      <div>
        <label>Add farmers &amp; mentors <span class="muted">(${farmers.length} available)</span></label>
        <div class="member-pick-list">
          ${farmers.length ? farmers.map((f) => `
            <label class="member-pick-row">
              <input type="checkbox" name="memberIds" value="${esc(f.id)}">
              ${avatar(f, 'sm')}
              <span class="mp-info"><b>${esc(f.name)}</b><small>${esc(ROLE_LABEL[f.role] || f.role)} · ${esc([f.subDistrict, f.district].filter(Boolean).join(', '))}</small></span>
            </label>`).join('') : '<div class="muted small" style="padding:.5rem">No other farmers registered yet.</div>'}
        </div>
      </div>
      <button class="btn block" type="submit">${icon('plus')}<span>Create Group</span></button>
    </form>`);
  const f = $('#ngf');
  const errEl = $('#ng-err');
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    errEl.hidden = true;
    const name = f.name.value.trim();
    if (!name) { errEl.textContent = 'Enter a group name.'; errEl.hidden = false; return; }
    const memberIds = [...f.querySelectorAll('input[name="memberIds"]:checked')].map((i) => i.value);
    const btn = f.querySelector('[type=submit]');
    btn.disabled = true; btn.querySelector('span').textContent = 'Creating…';
    try {
      const g = await api('/community/groups', {
        method: 'POST',
        body: {
          name,
          cropFocus: f.cropFocus.value.trim(),
          district: f.district.value,
          subDistrict: f.subDistrict.value.trim(),
          description: f.description.value.trim(),
          memberIds,
        },
      });
      closeModal();
      toast(`Created "${g.name}"`);
      onCreated?.(g);
    } catch (err) {
      errEl.textContent = err.message || 'Could not create group.';
      errEl.hidden = false;
    } finally {
      btn.disabled = false; btn.querySelector('span').textContent = 'Create Group';
    }
  });
}

async function openGroupInfoModal(groupId, onUpdated) {
  const g = await api(`/community/groups/${encodeURIComponent(groupId)}`);
  const existingIds = new Set((g.members || []).map((m) => m.id));
  let candidates = [];
  if (state.user) {
    try { candidates = (await api('/community/farmers')).filter((f) => !existingIds.has(f.id)); } catch { /* ignore */ }
  }
  const canRemoveOthers = g.myRole === 'admin' || state.user?.role === 'officer';
  const scope = g.district === 'ALL' ? 'All Kerala' : [g.subDistrict, g.district].filter(Boolean).join(', ');
  openModal(`<h2>${esc(g.name)}</h2>
    <div class="row" style="gap:.4rem;margin-bottom:.5rem">
      ${g.cropFocus ? `<span class="tag">${esc(g.cropFocus)}</span>` : ''}
      <span class="tag grey">${icon('pin')}${esc(scope)}</span>
      <span class="tag grey">${g.memberCount} member${g.memberCount === 1 ? '' : 's'}</span>
    </div>
    ${g.description ? `<p class="muted small" style="margin:.25rem 0 .85rem">${esc(g.description)}</p>` : ''}
    <h3 style="margin:.5rem 0 .35rem;font-size:.9rem">Members</h3>
    <div class="member-pick-list" id="gi-members">
      ${(g.members || []).map((m) => `
        <div class="member-pick-row">
          ${avatar(m, 'sm')}
          <span class="mp-info"><b>${esc(m.name)}</b> ${m.groupRole === 'admin' ? '<span class="tag badge-expert">Admin</span>' : ''} ${roleBadge(m)}<small>${esc([m.subDistrict, m.district].filter(Boolean).join(', '))}</small></span>
          ${state.user && (canRemoveOthers && m.id !== state.user.id) ? `<button type="button" class="link small danger" data-rm-mem="${esc(m.id)}">Remove</button>` : ''}
        </div>`).join('')}
    </div>
    ${state.user && candidates.length ? `
      <div class="section" style="margin-top:.85rem">
        <label for="gi-add-sel">Add a farmer to this group</label>
        <div class="row" style="gap:.45rem">
          <select id="gi-add-sel" style="flex:1">${candidates.map((c) => `<option value="${esc(c.id)}">${esc(c.name)} · ${esc(c.district)}</option>`).join('')}</select>
          <button type="button" class="btn small" id="gi-add-btn">${icon('plus')}Add</button>
        </div>
      </div>` : ''}
    <div class="row section" style="gap:.5rem;margin-top:1rem">
      ${!state.user ? `<button type="button" class="btn block" id="gi-signin">Sign in to join</button>`
        : g.isMember ? `<button type="button" class="btn danger small" id="gi-leave">Leave Group</button>`
        : `<button type="button" class="btn small" id="gi-join">${icon('plus')}Join Group</button>`}
    </div>`);
  $('#gi-signin')?.addEventListener('click', () => openSignInModal('Sign in to join this farmer group.'));
  $('#gi-add-btn')?.addEventListener('click', async () => {
    const uid = $('#gi-add-sel')?.value;
    if (!uid) return;
    try {
      const updated = await api(`/community/groups/${encodeURIComponent(groupId)}/members`, { method: 'POST', body: { userId: uid } });
      toast('Member added');
      onUpdated?.(updated);
      openGroupInfoModal(groupId, onUpdated);
    } catch (err) { toast(err.message, true); }
  });
  $('#gi-join')?.addEventListener('click', async () => {
    try {
      const updated = await api(`/community/groups/${encodeURIComponent(groupId)}/members`, { method: 'POST', body: {} });
      toast(`Joined ${g.name}`);
      onUpdated?.(updated);
      closeModal();
    } catch (err) { toast(err.message, true); }
  });
  $('#gi-leave')?.addEventListener('click', async () => {
    if (!confirm(`Leave "${g.name}"?`)) return;
    try {
      const updated = await api(`/community/groups/${encodeURIComponent(groupId)}/members/${encodeURIComponent(state.user.id)}`, { method: 'DELETE' });
      toast('Left group');
      onUpdated?.(updated);
      closeModal();
    } catch (err) { toast(err.message, true); }
  });
  $('#gi-members')?.addEventListener('click', async (e) => {
    const rm = e.target.closest('[data-rm-mem]'); if (!rm) return;
    try {
      const updated = await api(`/community/groups/${encodeURIComponent(groupId)}/members/${encodeURIComponent(rm.dataset.rmMem)}`, { method: 'DELETE' });
      toast('Member removed');
      onUpdated?.(updated);
      openGroupInfoModal(groupId, onUpdated);
    } catch (err) { toast(err.message, true); }
  });
}

async function communityChatHub(container, initialTab = 'chats') {
  let tab = ['chats', 'requests', 'farmers'].includes(initialTab) ? initialTab : (state.user ? 'chats' : 'farmers');
  let searchQ = '';
  let filterDistrict = '';
  let filterPanchayath = '';
  let conversations = [];
  let incomingReqs = [];
  let outgoingReqs = [];
  let farmers = [];
  let active = null; // { kind: 'direct', id, other, title, subtitle, scope }
  let activeMessages = [];
  let lastMsgAt = 0;
  let pollTimer = null;

  const distNames = window.keralaDistrictNames ? window.keralaDistrictNames() : [];

  container.innerHTML = `<div class="comm-shell" id="comm-shell">
    <aside class="comm-left" aria-label="Community connections and chats">
      <div class="comm-left-head">
        <div>
          <h1>Community</h1>
          <div class="comm-utils">
            <a href="#/community/forum">Forum Q&amp;A</a>
            <a href="#/community/mentors">Mentors</a>
            <a href="#/community/seeds">Seeds</a>
          </div>
        </div>
      </div>
      <div class="comm-tabs" id="comm-tabs" role="tablist">
        <button type="button" data-ctab="chats" class="${tab === 'chats' ? 'active' : ''}">Chats</button>
        <button type="button" data-ctab="requests" class="${tab === 'requests' ? 'active' : ''}">Requests<span class="comm-req-badge" id="comm-req-badge" hidden>0</span></button>
        <button type="button" data-ctab="farmers" class="${tab === 'farmers' ? 'active' : ''}">Find Farmers</button>
      </div>
      <div class="comm-search">
        ${icon('search')}
        <input id="comm-q" type="search" placeholder="Search name, district, or panchayath..." aria-label="Search farmers or chats">
      </div>
      <div class="comm-loc-filters" id="comm-loc-filters" ${tab === 'farmers' ? '' : 'hidden'}>
        <select id="comm-fdist" aria-label="Filter by district">
          <option value="">All districts</option>
          ${distNames.map((d) => `<option value="${esc(d)}">${esc(d)}</option>`).join('')}
        </select>
        <select id="comm-fpanch" aria-label="Filter by panchayath" disabled>
          <option value="">All panchayaths</option>
        </select>
      </div>
      <div class="comm-list" id="comm-list"></div>
    </aside>
    <section class="comm-right" id="comm-right" aria-label="Active conversation">
      <div class="comm-empty">
        <span class="big">${icon('forum')}</span>
        <b>Connect with real farmers</b>
        <p class="muted small">Follow farmers, mentors, or officers in your Panchayath. Once they accept your request, direct chat opens right here.</p>
      </div>
    </section>
  </div>`;

  const shell = $('#comm-shell', container);
  const listEl = $('#comm-list', container);
  const rightEl = $('#comm-right', container);
  const badgeEl = $('#comm-req-badge', container);
  const locBar = $('#comm-loc-filters', container);
  const fDist = $('#comm-fdist', container);
  const fPanch = $('#comm-fpanch', container);

  const stopPoll = () => { if (pollTimer) { clearInterval(pollTimer); pollTimer = null; } };
  state.cleanups.push(stopPoll);

  const updateBadge = () => {
    if (!badgeEl) return;
    const n = incomingReqs.length;
    badgeEl.hidden = !n;
    badgeEl.textContent = n > 9 ? '9+' : String(n);
  };

  const loadLists = async () => {
    const fParams = new URLSearchParams();
    if (searchQ) fParams.set('q', searchQ);
    if (filterDistrict) fParams.set('district', filterDistrict);
    if (filterPanchayath) fParams.set('panchayath', filterPanchayath);
    const cQs = searchQ ? `?q=${encodeURIComponent(searchQ)}` : '';

    const [fList, cList, reqData] = await Promise.all([
      api('/community/farmers' + (fParams.toString() ? `?${fParams}` : '')).catch(() => []),
      state.user ? api('/community/conversations' + cQs).catch(() => []) : Promise.resolve([]),
      state.user ? api('/community/requests').catch(() => ({ incoming: [], outgoing: [] })) : Promise.resolve({ incoming: [], outgoing: [] }),
    ]);
    farmers = Array.isArray(fList) ? fList : [];
    conversations = Array.isArray(cList) ? cList : [];
    incomingReqs = Array.isArray(reqData?.incoming) ? reqData.incoming : [];
    outgoingReqs = Array.isArray(reqData?.outgoing) ? reqData.outgoing : [];
    updateBadge();
    renderLeftList();
  };

  const renderLeftList = () => {
    if (tab === 'chats') {
      if (!state.user) {
        listEl.innerHTML = `<div class="comm-list-empty"><p class="muted small">Sign in to view your accepted connections and direct chats.</p><button type="button" class="btn small" id="cl-signin">Sign in</button></div>`;
        listEl.querySelector('#cl-signin')?.addEventListener('click', () => openAuthModal({ authTab: 'login' }));
        return;
      }
      if (!conversations.length) {
        listEl.innerHTML = `<div class="comm-list-empty"><p class="muted small">No chats yet — follow a farmer and start chatting once they accept.</p><button type="button" class="btn small" id="cl-find">Find Farmers</button></div>`;
        listEl.querySelector('#cl-find')?.addEventListener('click', () => switchTab('farmers'));
        return;
      }
      listEl.innerHTML = conversations.map((c) => {
        const on = active?.kind === 'direct' && active.id === c.id;
        const preview = c.lastMessage?.text || 'Connected — say hello!';
        return `<button type="button" class="comm-row ${on ? 'active' : ''}" data-open-conv="${esc(c.id)}">
          ${avatar(c.other)}
          <span class="cr-main">
            <span class="cr-top"><b${ml(c.other.name)}>${esc(c.other.name)}</b>${roleBadge(c.other)}<time>${c.lastMessage ? ago(c.lastMessage.at) : ''}</time></span>
            <span class="cr-sub"><span class="cr-prev">${esc(preview)}</span>${c.unread ? `<span class="count">${c.unread}</span>` : ''}</span>
          </span>
        </button>`;
      }).join('');
      return;
    }

    if (tab === 'requests') {
      if (!state.user) {
        listEl.innerHTML = `<div class="comm-list-empty"><p class="muted small">Sign in to manage follow and chat requests.</p><button type="button" class="btn small" id="cl-signin-r">Sign in</button></div>`;
        listEl.querySelector('#cl-signin-r')?.addEventListener('click', () => openAuthModal({ authTab: 'login' }));
        return;
      }
      if (!incomingReqs.length && !outgoingReqs.length) {
        listEl.innerHTML = `<div class="comm-list-empty"><p class="muted small">No pending requests right now.</p><button type="button" class="btn secondary small" id="cl-find-r">Find Farmers</button></div>`;
        listEl.querySelector('#cl-find-r')?.addEventListener('click', () => switchTab('farmers'));
        return;
      }
      const incHtml = incomingReqs.length ? `<div class="comm-sec-label">Incoming Requests (${incomingReqs.length})</div>` + incomingReqs.map((r) => `
        <div class="comm-row comm-req-row">
          ${avatar(r.user)}
          <span class="cr-main">
            <span class="cr-top"><b${ml(r.user.name)}>${esc(r.user.name)}</b>${roleBadge(r.user)}</span>
            <span class="cr-meta">${esc([r.user.panchayath || r.user.subDistrict, r.user.district].filter(Boolean).join(', ') || 'Kerala')}</span>
            <span class="comm-req-actions">
              <button type="button" class="btn small comm-accept-btn" data-req-act="accept" data-req-id="${esc(r.id)}">Accept</button>
              <button type="button" class="btn secondary small" data-req-act="decline" data-req-id="${esc(r.id)}">Decline</button>
            </span>
          </span>
        </div>`).join('') : '';
      const outHtml = outgoingReqs.length ? `<div class="comm-sec-label">Sent Requests (${outgoingReqs.length})</div>` + outgoingReqs.map((r) => `
        <div class="comm-row farmer-row">
          ${avatar(r.user)}
          <span class="cr-main">
            <span class="cr-top"><b${ml(r.user.name)}>${esc(r.user.name)}</b>${roleBadge(r.user)}</span>
            <span class="cr-meta">${esc([r.user.panchayath || r.user.subDistrict, r.user.district].filter(Boolean).join(', ') || 'Kerala')}</span>
          </span>
          <span class="comm-pill-requested">Requested</span>
        </div>`).join('') : '';
      listEl.innerHTML = incHtml + outHtml;
      return;
    }

    // Find Farmers
    if (!farmers.length) {
      listEl.innerHTML = `<div class="comm-list-empty"><p class="muted small">No registered farmers match your filter.</p></div>`;
      return;
    }
    listEl.innerHTML = farmers.map((f) => {
      const st = f.connectionStatus || 'none';
      let actionBtn = `<button type="button" class="btn small comm-follow-btn" data-follow-user="${esc(f.id)}">Follow</button>`;
      if (st === 'pending_sent') {
        actionBtn = `<button type="button" class="comm-pill-requested" disabled>Requested</button>`;
      } else if (st === 'pending_received') {
        actionBtn = `<button type="button" class="btn small comm-accept-btn" data-req-act="accept" data-req-id="${esc(f.connectionId)}">Accept</button>`;
      } else if (st === 'accepted') {
        actionBtn = `<button type="button" class="btn secondary small" data-dm-user="${esc(f.id)}">Message</button>`;
      }
      return `<div class="comm-row farmer-row">
        ${avatar(f)}
        <span class="cr-main">
          <span class="cr-top"><b${ml(f.name)}>${esc(f.name)}</b>${roleBadge(f)}</span>
          <span class="cr-meta">${esc([f.panchayath || f.subDistrict, f.district].filter(Boolean).join(', ') || 'Kerala')}</span>
          ${f.crops?.length ? `<span class="cr-crops">${f.crops.slice(0, 3).map((c) => `<span class="tag grey">${esc(c)}</span>`).join('')}</span>` : ''}
        </span>
        ${actionBtn}
      </div>`;
    }).join('');
  };

  const renderMessagesHtml = () => {
    let lastDay = '';
    const me = state.user?.id;
    return activeMessages.map((m) => {
      const day = fmtDateDivider(m.at);
      const sep = day !== lastDay ? `<div class="comm-date-sep"><span>${esc(day)}</span></div>` : '';
      lastDay = day;
      if (m.system || !m.senderId) {
        return `${sep}<div class="comm-sys-msg">${esc(m.text)}</div>`;
      }
      const mine = Boolean(me && m.senderId === me);
      return `${sep}<div class="comm-msg-row ${mine ? 'mine' : 'theirs'}">
        <div class="comm-bubble ${mine ? 'mine' : 'theirs'} ${m.pending ? 'pending' : ''}">
          <p${ml(m.text)}>${esc(m.text)}</p>
          <time>${m.pending ? 'Sending…' : fmtMsgTime(m.at)}</time>
        </div>
      </div>`;
    }).join('');
  };

  const scrollStreamBottom = () => {
    const s = rightEl.querySelector('#comm-stream');
    if (s) s.scrollTop = s.scrollHeight;
  };

  const renderActiveWindow = () => {
    if (!active) return;
    shell.classList.add('chat-open');
    const other = active.other || { name: active.title };
    rightEl.innerHTML = `
      <header class="comm-head">
        <button type="button" class="icon-btn comm-back" id="comm-back" aria-label="Back to list">${icon('back')}</button>
        ${avatar(other)}
        <div class="ch-main">
          <b>${esc(active.title)} ${roleBadge(other)}</b>
          <span>${esc(active.subtitle)}</span>
        </div>
        ${other.id ? `<a class="btn secondary small ch-prof-link" href="#/farmer/${esc(other.id)}">View Profile</a>` : ''}
      </header>
      <div class="comm-stream" id="comm-stream">
        ${activeMessages.length ? renderMessagesHtml() : '<div class="comm-stream-empty muted small">You are now connected! Say hello to start the conversation.</div>'}
      </div>
      <form class="comm-composer" id="comm-form">
        <textarea id="comm-input" rows="1" maxlength="1500" placeholder="Message ${esc(active.title)}…" aria-label="Type a message"></textarea>
        <button type="submit" class="btn small comm-send" aria-label="Send message">${icon('send')}</button>
      </form>`;

    scrollStreamBottom();
    rightEl.querySelector('#comm-back')?.addEventListener('click', () => {
      shell.classList.remove('chat-open');
      stopPoll();
    });

    const input = rightEl.querySelector('#comm-input');
    const form = rightEl.querySelector('#comm-form');
    const fit = () => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 120) + 'px'; };
    input.addEventListener('input', fit);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        form.requestSubmit();
      }
    });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!state.user) return openAuthModal({ authTab: 'login' });
      const text = input.value.trim();
      if (!text) return;
      input.value = '';
      fit();
      const tempId = 'tmp_' + Date.now();
      const optMsg = { id: tempId, senderId: state.user.id, sender: state.user, text, at: Date.now(), pending: true };
      activeMessages.push(optMsg);
      const stream = rightEl.querySelector('#comm-stream');
      if (stream) { stream.innerHTML = renderMessagesHtml(); scrollStreamBottom(); }
      try {
        const saved = await api(`/community/conversations/${encodeURIComponent(active.id)}/messages`, { method: 'POST', body: { text } });
        const idx = activeMessages.findIndex((m) => m.id === tempId);
        if (idx !== -1) activeMessages[idx] = saved;
        lastMsgAt = Math.max(lastMsgAt, saved.at || 0);
        if (stream) { stream.innerHTML = renderMessagesHtml(); scrollStreamBottom(); }
        loadLists();
        refreshCommunity().then(renderChrome);
      } catch (err) {
        activeMessages = activeMessages.filter((m) => m.id !== tempId);
        if (stream) stream.innerHTML = renderMessagesHtml();
        input.value = text;
        fit();
        toast(err.message || 'Failed to send message', true);
      }
    });
  };

  const startPolling = () => {
    stopPoll();
    pollTimer = setInterval(async () => {
      if (document.hidden || !active) return;
      try {
        const res = await api(`/community/conversations/${encodeURIComponent(active.id)}/messages?after=${lastMsgAt}`);
        const fresh = (res.messages || []).filter((m) => !activeMessages.some((x) => x.id === m.id));
        if (fresh.length) {
          activeMessages.push(...fresh);
          lastMsgAt = Math.max(lastMsgAt, ...fresh.map((m) => m.at || 0));
          const stream = rightEl.querySelector('#comm-stream');
          if (stream) { stream.innerHTML = renderMessagesHtml(); scrollStreamBottom(); }
          loadLists();
        }
      } catch { /* silent poll retry */ }
    }, 4000);
  };

  const openConversation = async (cid) => {
    if (!state.user) return openAuthModal({ authTab: 'login' });
    stopPoll();
    try {
      const res = await api(`/community/conversations/${encodeURIComponent(cid)}/messages`);
      const c = res.conversation;
      active = {
        kind: 'direct',
        id: c.id,
        other: c.other,
        title: c.other.name,
        subtitle: [c.other.panchayath || c.other.subDistrict, c.other.district].filter(Boolean).join(', ') || (ROLE_LABEL[c.other.role] || c.other.role),
        scope: c.other.district || '',
      };
      activeMessages = res.messages || [];
      lastMsgAt = activeMessages.length ? activeMessages[activeMessages.length - 1].at : 0;
      renderActiveWindow();
      renderLeftList();
      startPolling();
      refreshCommunity().then(renderChrome);
    } catch (err) { toast(err.message, true); }
  };

  const switchTab = (next) => {
    tab = next;
    container.querySelectorAll('#comm-tabs button').forEach((b) => b.classList.toggle('active', b.dataset.ctab === next));
    if (locBar) locBar.hidden = next !== 'farmers';
    renderLeftList();
  };

  container.querySelector('#comm-tabs')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ctab]');
    if (b) switchTab(b.dataset.ctab);
  });

  fDist?.addEventListener('change', () => {
    filterDistrict = fDist.value;
    filterPanchayath = '';
    const list = window.keralaSubDistricts ? window.keralaSubDistricts(filterDistrict) : [];
    fPanch.innerHTML = `<option value="">All panchayaths</option>${list.map((p) => `<option value="${esc(p)}">${esc(p)}</option>`).join('')}`;
    fPanch.disabled = !filterDistrict;
    loadLists();
  });
  fPanch?.addEventListener('change', () => {
    filterPanchayath = fPanch.value;
    loadLists();
  });

  let qt;
  container.querySelector('#comm-q')?.addEventListener('input', (e) => {
    clearTimeout(qt);
    searchQ = e.target.value.trim();
    qt = setTimeout(() => loadLists(), 200);
  });

  listEl.addEventListener('click', async (e) => {
    const cBtn = e.target.closest('[data-open-conv]');
    if (cBtn) return openConversation(cBtn.dataset.openConv);

    const followBtn = e.target.closest('[data-follow-user]');
    if (followBtn) {
      if (!state.user) return openAuthModal({ authTab: 'login', notice: 'Sign in to follow and connect with farmers.' });
      followBtn.disabled = true;
      try {
        const res = await api('/community/follow', { method: 'POST', body: { targetUserId: followBtn.dataset.followUser } });
        if (res.status === 'accepted' && res.conversation) {
          toast('Connected! Direct chat unlocked.');
          switchTab('chats');
          await loadLists();
          await openConversation(res.conversation.id);
        } else {
          toast('Follow request sent!');
          await loadLists();
        }
        refreshCommunity().then(renderChrome);
      } catch (err) {
        followBtn.disabled = false;
        toast(err.message, true);
      }
      return;
    }

    const reqBtn = e.target.closest('[data-req-act]');
    if (reqBtn) {
      if (!state.user) return openAuthModal({ authTab: 'login' });
      const action = reqBtn.dataset.reqAct;
      reqBtn.disabled = true;
      try {
        const res = await api(`/community/requests/${encodeURIComponent(reqBtn.dataset.reqId)}/respond`, { method: 'POST', body: { action } });
        if (action === 'accept' && res.conversation) {
          toast('Connection accepted — chat opened!');
          switchTab('chats');
          await loadLists();
          await openConversation(res.conversation.id);
        } else {
          toast('Request declined');
          await loadLists();
        }
        refreshCommunity().then(renderChrome);
      } catch (err) {
        reqBtn.disabled = false;
        toast(err.message, true);
      }
      return;
    }

    const dmBtn = e.target.closest('[data-dm-user]');
    if (dmBtn) {
      if (!state.user) return openAuthModal({ authTab: 'login' });
      try {
        const conv = await api('/community/conversations', { method: 'POST', body: { userId: dmBtn.dataset.dmUser } });
        switchTab('chats');
        await loadLists();
        await openConversation(conv.id);
      } catch (err) { toast(err.message, true); }
    }
  });

  await loadLists();
  // Auto-open the most recent real accepted chat on desktop if one exists.
  if (window.innerWidth >= 768 && !active && tab === 'chats' && conversations.length) {
    await openConversation(conversations[0].id);
  }
}

// ---------------- views ----------------
const communityViews = {
  async feeds(postId) {
    if (postId) return feedView(view, { postId });
    view.innerHTML = `<div id="feed-host"></div>`;
    await feedView($('#feed-host'));
  },

  async community(tab = 'chats') {
    if (['forum', 'mentors', 'seeds', 'directory'].includes(tab)) {
      const subTabs = [['chats', 'Chats', 'message'], ['forum', 'Forum Q&A', 'forum'], ['mentors', 'Mentors', 'mentor'], ['seeds', 'Seed Exchange', 'seed'], ['directory', 'Nearby', 'users']];
      view.innerHTML = `<div class="page-head"><div><h1>Community</h1><p class="muted small">Ask officers &amp; experts, find nearby farmers, and swap seeds.</p></div></div>
        <nav class="segmented" aria-label="Community sections">${subTabs.map(([k, l, ico]) => `<a href="#/community/${k}" class="${k === tab ? 'active' : ''}" ${k === tab ? 'aria-current="page"' : ''}>${icon(ico)}${l}</a>`).join('')}</nav>
        <div id="ctab" class="section"></div>`;
      const c = $('#ctab');
      if (tab === 'mentors') await mentorsView(c);
      else if (tab === 'seeds') await seedsView(c);
      else if (tab === 'directory') await directoryView(c);
      else await forumView(c);
      return;
    }
    await communityChatHub(view, tab);
  },

  async messages(id) {
    if (!state.user) return (location.hash = '#/login');
    if (id) return threadView(id);
    await communityChatHub(view, 'chats');
  },

  async farmer(id) {
    const p = await api(`/farmers/${encodeURIComponent(id)}`);
    const own = state.user?.id === p.id;
    let tab = 'posts';
    view.innerHTML = `<article class="card prof">
      <div class="prof-top">${avatar(p, 'xl')}<div class="stats-inline">
        ${[[p.stats.posts, 'post', 'posts'], [p.stats.listings, 'listing', 'listings'], [p.stats.seeds, 'seed', 'seeds'], [p.stats.mentees, 'mentee', 'mentees']].map(([n, one, many]) => `<div><b>${n}</b><span>${n === 1 ? one : many}</span></div>`).join('')}</div></div>
      <h1 class="prof-name"${ml(p.name)}>${esc(p.name)}</h1>
      <div class="row" style="gap:.4rem;margin-top:.25rem">${p.veteran ? veteranBadge(p, true) : ''}${roleBadge(p)}</div>
      <div class="muted small"${ml(p.farmName)}>${[p.farmName, locText(p) || p.district].filter(Boolean).map(esc).join(' · ')}</div>
      <div class="small prof-exp">${p.yearsFarming != null ? `<b>${p.yearsFarming}</b> year${p.yearsFarming === 1 ? '' : 's'} experience` : '<span class="muted">Experience not added yet</span>'}</div>
      ${p.crops.length ? `<div class="row tags">${cropChips(p.crops)}</div>` : ''}
      ${p.bio ? `<p class="prof-bio"${ml(p.bio)}>${esc(p.bio)}</p>` : ''}
      ${p.mentor ? `<div class="mentor-strip">${icon('mentor')}<span>Mentoring${p.mentor.topics.length ? `: <span${ml(p.mentor.topics.join())}>${esc(p.mentor.topics.join(', '))}</span>` : ''}</span></div>` : ''}
      <div class="actions">${own ? `<button class="btn small" id="prof-new-vid">${icon('plus')}New Video / Post</button><button class="btn secondary small" id="editp">${icon('edit')}Edit profile</button>` : `<button class="btn small" id="prof-msg">${icon('message')}Message</button>`}
        ${!own && p.mentor && isFarmer() ? `<button class="btn secondary small" id="reqm">${icon('mentor')}Request mentor</button>` : ''}</div></article>
      <nav class="ig-tabs section" id="ptabs">${[['posts', 'Posts', 'feed'], ...(own ? [['saved', 'Saved', 'bookmark']] : []), ['produce', 'Listings', 'market'], ['seeds', 'Seeds', 'seed']].map(([k, l, ico]) => `<button data-t="${k}" class="${k === tab ? 'active' : ''}">${icon(ico)}${l}</button>`).join('')}</nav>
      <div id="ptab" class="section"></div>`;
    $('#editp')?.addEventListener('click', () => editProfileSheet(() => route()));
    $('#prof-new-vid')?.addEventListener('click', () => composeSheet(() => show()));
    $('#prof-msg')?.addEventListener('click', async () => {
      if (!state.user) return openSignInModal('Sign in to message this farmer.');
      try {
        await api('/community/conversations', { method: 'POST', body: { userId: p.id } });
        location.hash = '#/community/chats';
      } catch (err) { toast(err.message, true); }
    });
    $('#reqm')?.addEventListener('click', async () => {
      const m = (await api('/mentors')).find((x) => x.id === p.id);
      if (!m) return toast('This mentor is not taking mentees right now', true);
      if (m.request) { location.hash = `#/messages/${m.request.threadId}`; return; }
      requestMentorSheet(m, (t) => { location.hash = `#/messages/${t.id}`; });
    });
    const show = async () => {
      const c = $('#ptab');
      if (tab === 'posts' || tab === 'saved') {
        await renderProfileMediaGrid(c, { userId: p.id, tab, isOwn: own });
      } else if (tab === 'seeds') {
        await seedsView(c, { owner: p.id });
      } else {
        const list = (await api(`/products?farmer=${p.id}`)).filter((x) => x.active && x.stock > 0);
        c.innerHTML = `<div class="grid">${list.length ? list.map(productCard).join('') : `<div class="empty card" style="grid-column:1/-1"><span class="big">${icon('market')}</span>No listings right now.</div>`}</div>`;
        c.querySelector('.grid').addEventListener('click', (e) => { const b = e.target.closest('[data-product]'); if (b) showProduct(b.dataset.product).catch((err) => toast(err.message, true)); });
      }
    };
    $('#ptabs').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      tab = b.dataset.t;
      [...b.parentElement.children].forEach((x) => x.classList.toggle('active', x === b));
      const c = $('#ptab'); const fresh = c.cloneNode(false); c.replaceWith(fresh);
      show().catch((err) => toast(err.message, true));
    });
    await show();
  },
};
