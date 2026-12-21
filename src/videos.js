'use strict';
// Shared agriculture YouTube video library, oEmbed metadata lookup,
// user interaction tracking, and lightweight Instagram-style ranking.

const { parseYouTubeId } = require('./community');

const INTEREST_FIELDS = [
  'Paddy',
  'Banana',
  'Coconut',
  'Spices',
  'Vegetables',
  'Organic',
  'Drip Irrigation',
  'Soil Testing',
  'Pest Control',
  'Polyhouse',
  'Dairy',
  'Machinery',
];

const ML_SCRIPT_RE = /[\u0D00-\u0D7F]/;
const MAX_RECENT_VIEWS = 40;
const MAX_SEARCHES = 25;

const norm = (v) => String(v || '').trim().toLowerCase();

function detectLanguage(text) {
  const s = String(text || '');
  return ML_SCRIPT_RE.test(s) || /\bmalayalam\b/i.test(s) ? 'ml' : 'en';
}

const crypto = require('crypto');
const UPLOAD_VID_RE = /^\/uploads\/(?:[0-9]{10,16}-[A-Za-z0-9._-]{1,80}|[a-f0-9]{24})\.(mp4|webm)$/;

function detectVideoType(raw = {}) {
  if (raw.type === 'short' || raw.type === 'video') return raw.type;
  return /\/shorts\//i.test(String(raw.youtubeUrl || raw.url || '')) ? 'short' : 'video';
}

function normalizeVideo(raw, { source = 'seed', addedBy = 'system' } = {}) {
  const videoUrl = raw.videoUrl && UPLOAD_VID_RE.test(String(raw.videoUrl)) ? String(raw.videoUrl) : '';
  const isUpload = Boolean(videoUrl);
  const ytId = isUpload
    ? (String(raw.videoId || '').trim() || `up_${crypto.createHash('sha1').update(videoUrl).digest('hex').slice(0, 12)}`)
    : (raw.videoId || raw.youtubeId || parseYouTubeId(raw.youtubeUrl || raw.url || ''));
  if (!ytId) return null;
  if (!isUpload && !/^[A-Za-z0-9_-]{11}$/.test(ytId)) return null;
  const type = detectVideoType(raw);
  const title = String(raw.title || (type === 'short' ? 'Agriculture Reel' : 'Agriculture Video')).trim().slice(0, 180);
  const channelTitle = String(raw.channelTitle || raw.channel || (isUpload ? 'Community Creator' : 'YouTube')).trim().slice(0, 80);
  const category = String(raw.category || raw.topic || 'Paddy').trim().slice(0, 40) || 'Paddy';
  const tags = Array.isArray(raw.tags)
    ? [...new Set(raw.tags.map((t) => String(t || '').trim().toLowerCase()).filter(Boolean))].slice(0, 12)
    : [...new Set([category.toLowerCase(), ...String(raw.tags || '').split(',').map((t) => t.trim().toLowerCase()).filter(Boolean)])].slice(0, 12);
  if (!tags.includes(category.toLowerCase())) tags.unshift(category.toLowerCase());
  const language = raw.language === 'ml' || raw.language === 'en' ? raw.language : detectLanguage(title);
  const youtubeUrl = isUpload
    ? ''
    : (type === 'short' ? `https://www.youtube.com/shorts/${ytId}` : `https://www.youtube.com/watch?v=${ytId}`);
  return {
    videoId: ytId,
    type,
    mediaKind: isUpload ? 'upload' : 'youtube',
    ...(isUpload && { videoUrl }),
    youtubeUrl,
    title,
    channelTitle,
    thumbnail: raw.thumbnail || (isUpload ? '' : `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`),
    category,
    tags,
    language,
    source: raw.source || source,
    addedBy: raw.addedBy || addedBy,
    ...(raw.district && { district: String(raw.district).slice(0, 60) }),
    ...(raw.subDistrict && { subDistrict: String(raw.subDistrict).slice(0, 80) }),
    likes: Array.isArray(raw.likes) ? raw.likes : [],
    saves: Array.isArray(raw.saves) ? raw.saves : [],
    comments: Array.isArray(raw.comments) ? raw.comments : [],
    views: Math.max(0, Number(raw.views) || 0),
    createdAt: Number(raw.createdAt) || Date.now(),
  };
}

function upsertVideos(db, incoming, { source = 'seed', addedBy = 'system' } = {}) {
  const existing = db.videos;
  const byId = new Map(existing.map((v) => [v.videoId, v]));
  let added = 0;
  let updated = 0;
  for (const item of incoming || []) {
    const clean = normalizeVideo(item, { source, addedBy });
    if (!clean) continue;
    const prev = byId.get(clean.videoId);
    if (prev) {
      prev.type = clean.type;
      prev.youtubeUrl = clean.youtubeUrl;
      prev.views = Math.max(prev.views || 0, clean.views || 0);
      if (!prev.thumbnail || clean.source === 'seed') prev.thumbnail = clean.thumbnail;
      if (!prev.title || prev.title === 'Agriculture Video' || clean.title !== 'Agriculture Video') prev.title = clean.title;
      if (!prev.channelTitle || prev.channelTitle === 'YouTube' || clean.channelTitle !== 'YouTube') prev.channelTitle = clean.channelTitle;
      if (clean.tags.length) prev.tags = [...new Set([...(prev.tags || []), ...clean.tags])].slice(0, 12);
      updated++;
    } else {
      existing.push(clean);
      byId.set(clean.videoId, clean);
      added++;
    }
  }
  return { added, updated, total: existing.length };
}

async function fetchYouTubeOEmbed(videoId, { fetchImpl = fetch, timeoutMs = 6000 } = {}) {
  const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;
  const endpoint = `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`;
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const res = await fetchImpl(endpoint, { signal: ac.signal });
    if (!res.ok) return null;
    const data = await res.json();
    return {
      videoId,
      youtubeUrl: watchUrl,
      title: String(data.title || '').trim().slice(0, 180),
      channelTitle: String(data.author_name || '').trim().slice(0, 80),
      thumbnail: data.thumbnail_url || `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
      language: detectLanguage(data.title),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function getBucket(db, userId) {
  if (!userId) return { recentViews: [], searches: [], likedTags: {}, savedTags: {} };
  const map = db.interactions;
  if (!map[userId]) {
    map[userId] = { recentViews: [], searches: [], likedTags: {}, savedTags: {} };
  }
  return map[userId];
}

function recordInteraction(db, userId, { kind, itemId = '', category = '', tags = [], q = '' } = {}) {
  if (!userId) return;
  const b = getBucket(db, userId);
  const now = Date.now();
  const cleanTags = [...new Set([category, ...(Array.isArray(tags) ? tags : [])].map(norm).filter(Boolean))].slice(0, 10);
  if (kind === 'search') {
    const query = String(q || '').trim().slice(0, 80);
    if (!query) return;
    b.searches = [{ q: query.toLowerCase(), at: now }, ...(b.searches || []).filter((s) => s.q !== query.toLowerCase())].slice(0, MAX_SEARCHES);
    return;
  }
  if (kind === 'like') {
    for (const t of cleanTags) b.likedTags[t] = (b.likedTags[t] || 0) + 1;
    return;
  }
  if (kind === 'save') {
    for (const t of cleanTags) b.savedTags[t] = (b.savedTags[t] || 0) + 1;
    return;
  }
  // Default: view interaction (video / post / guide)
  b.recentViews = [
    { kind: kind || 'video', id: String(itemId || ''), category: String(category || ''), tags: cleanTags, at: now },
    ...(b.recentViews || []).filter((v) => !(v.kind === (kind || 'video') && v.id === String(itemId || ''))),
  ].slice(0, MAX_RECENT_VIEWS);
}

function buildInterestProfile(user, bucket, { extraInterests = [], extraRecent = [] } = {}) {
  const weights = new Map();
  const recentLabels = new Map(); // normalized tag -> display label from recent views
  const add = (tag, w) => {
    const k = norm(tag);
    if (!k) return;
    weights.set(k, (weights.get(k) || 0) + w);
  };

  // 1. Explicit profile interests & farm crops
  const userInterests = [...(user?.interests || []), ...(user?.crops || []), ...extraInterests];
  for (const t of userInterests) add(t, 12);

  // 2. Recency-weighted recent views (client + server)
  const now = Date.now();
  const allRecent = [...(bucket?.recentViews || []), ...extraRecent].slice(0, MAX_RECENT_VIEWS);
  allRecent.forEach((rv, idx) => {
    const ageHours = Math.max(0, (now - (rv.at || now)) / 36e5);
    const decay = Math.exp(-ageHours / 96) * Math.max(0.35, 1 - idx * 0.04);
    const cat = norm(rv.category);
    if (cat) {
      add(cat, 18 * decay);
      if (!recentLabels.has(cat) && rv.category) recentLabels.set(cat, rv.category);
    }
    for (const t of rv.tags || []) add(t, 10 * decay);
  });

  // 3. Likes, saves & searches
  for (const [t, count] of Object.entries(bucket?.likedTags || {})) add(t, Math.min(20, count * 4));
  for (const [t, count] of Object.entries(bucket?.savedTags || {})) add(t, Math.min(24, count * 5));
  for (const s of (bucket?.searches || []).slice(0, 8)) {
    for (const w of String(s.q || '').split(/\s+/)) if (w.length >= 3) add(w, 6);
  }

  let topInterest = null;
  let topScore = 0;
  for (const [k, v] of weights.entries()) {
    if (v > topScore) { topScore = v; topInterest = recentLabels.get(k) || k; }
  }
  return { weights, recentLabels, topInterest, hasSignal: weights.size > 0, district: norm(user?.district), subDistrict: norm(user?.subDistrict) };
}

function scoreVideo(v, profile, now) {
  const haystack = [v.category, ...(v.tags || []), v.title, v.channelTitle].map(norm);
  let matchScore = 0;
  let reason = '';
  let bestHitWeight = 0;

  for (const [tag, w] of profile.weights.entries()) {
    const exactCat = norm(v.category) === tag;
    const tagHit = (v.tags || []).some((t) => norm(t) === tag || norm(t).includes(tag));
    const titleHit = !exactCat && !tagHit && haystack.some((h) => h.includes(tag));
    const hit = exactCat ? w * 1.45 : tagHit ? w * 1.15 : titleHit ? w * 0.7 : 0;
    if (hit > 0) {
      matchScore += hit;
      if (hit > bestHitWeight) {
        bestHitWeight = hit;
        if (profile.recentLabels.has(tag)) reason = `Because you watched ${profile.recentLabels.get(tag)}`;
        else reason = `Matches ${v.category}`;
      }
    }
  }

  const ageDays = Math.max(0, (now - (v.createdAt || now)) / 864e5);
  const freshness = Math.max(0, 12 - ageDays * 0.4);
  const popularity = Math.min(18, Math.log10((v.views || 0) + 1) * 5);
  const localBoost = v.language === 'ml' ? 3 : 0;
  const districtBoost = profile.district && norm(v.district) === profile.district ? 22 : 0;
  const subBoost = profile.subDistrict && norm(v.subDistrict) === profile.subDistrict ? 14 : 0;

  return {
    score: matchScore + freshness + popularity + localBoost + districtBoost + subBoost,
    matched: matchScore > 0,
    reason,
  };
}

function rankVideos(videos, profile, { discoveryRatio = 0.2 } = {}) {
  const now = Date.now();
  const scored = videos.map((v) => ({ v, ...scoreVideo(v, profile, now) }));
  if (!profile.hasSignal) {
    return scored
      .sort((a, b) => (b.v.views - a.v.views) || (b.v.createdAt - a.v.createdAt))
      .map(({ v }) => ({ ...v, reason: v.source === 'user' ? 'Community pick' : '' }));
  }
  const relevant = scored.filter((x) => x.matched).sort((a, b) => b.score - a.score);
  const discovery = scored.filter((x) => !x.matched).sort((a, b) => b.score - a.score);
  const step = Math.max(2, Math.round(1 / Math.max(0.05, discoveryRatio)));
  const out = [];
  let ri = 0;
  let di = 0;
  while (ri < relevant.length || di < discovery.length) {
    if (di < discovery.length && (ri === relevant.length || (out.length > 0 && (out.length + 1) % step === 0))) {
      out.push({ ...discovery[di].v, reason: discovery[di].v.source === 'user' ? 'Fresh community video' : 'Discover' });
      di++;
    } else if (ri < relevant.length) {
      out.push({ ...relevant[ri].v, reason: relevant[ri].reason });
      ri++;
    }
  }
  return out;
}

function scorePost(p, profile, now) {
  let score = 0;
  if (p.pinned) score += 80;
  if (p.type === 'official') score += 28;
  const author = p.author || {};
  if (profile.district && norm(author.district) === profile.district) score += 22;
  if (profile.subDistrict && norm(author.subDistrict) === profile.subDistrict) score += 16;
  const tags = (p.tags || []).map(norm);
  const text = norm(p.text);
  for (const [tag, w] of profile.weights.entries()) {
    if (tags.some((t) => t === tag || t.includes(tag))) score += w * 1.1;
    else if (text.includes(tag)) score += w * 0.55;
  }
  const ageHours = Math.max(0, (now - (p.createdAt || now)) / 36e5);
  const freshness = Math.max(0, 20 - ageHours * 0.15);
  const engage = Math.min(18, (p.likes || 0) * 1.5 + (p.commentCount || 0) * 2.5);
  return score + freshness + engage;
}

function registerVideos({ route, db, HttpError, str, need, id, card, takePhotos, userById, getPosts }) {
  const splitList = (raw) => String(raw || '').split(',').map((s) => s.trim()).filter(Boolean);
  const makeId = id || (() => Math.random().toString(36).slice(2, 12));
  const followKeyFor = (v) => (v.addedBy && v.addedBy !== 'system' && userById(v.addedBy) ? v.addedBy : `ch:${norm(v.channelTitle || v.videoId)}`);
  const isFollowing = (viewer, targetId) => Boolean(viewer && (db.follows[viewer.id] || []).includes(targetId));
  const followerCount = (targetId) => Object.values(db.follows).reduce((n, arr) => n + (Array.isArray(arr) && arr.includes(targetId) ? 1 : 0), 0);
  const commentView = (c, viewer, v) => {
    const cu = userById(c.authorId);
    return {
      id: c.id,
      text: c.text,
      createdAt: c.createdAt,
      author: card ? card(cu) : { id: cu?.id || null, name: cu?.name || 'Member', role: cu?.role || null, district: cu?.district || '' },
      canDelete: Boolean(viewer && (viewer.id === c.authorId || viewer.id === v.addedBy || ['officer', 'developer'].includes(viewer.role))),
    };
  };
  const videoView = (v, viewer, { allComments = false } = {}) => {
    const owner = v.addedBy && v.addedBy !== 'system' ? userById(v.addedBy) : null;
    const author = owner && card
      ? card(owner)
      : {
        id: null,
        name: v.channelTitle || 'root Creator',
        role: 'farmer',
        district: v.district || 'Kerala',
        subDistrict: v.subDistrict || '',
        place: '',
        farmName: '',
        yearsFarming: null,
        crops: [],
        veteran: false,
      };
    const likesArr = Array.isArray(v.likes) ? v.likes : [];
    const savesArr = Array.isArray(v.saves) ? v.saves : [];
    const commentsArr = Array.isArray(v.comments) ? v.comments : [];
    const fKey = followKeyFor(v);
    return {
      videoId: v.videoId,
      type: v.type || (/\/shorts\//i.test(String(v.youtubeUrl || '')) ? 'short' : 'video'),
      mediaKind: v.mediaKind || (v.videoUrl ? 'upload' : 'youtube'),
      ...(v.videoUrl && { videoUrl: v.videoUrl }),
      youtubeUrl: v.youtubeUrl || '',
      title: v.title,
      channelTitle: v.channelTitle,
      thumbnail: v.thumbnail || (v.videoUrl ? '' : `https://img.youtube.com/vi/${v.videoId}/hqdefault.jpg`),
      category: v.category,
      tags: v.tags || [],
      language: v.language || 'en',
      source: v.source || 'seed',
      addedBy: v.addedBy || 'system',
      district: v.district || author.district || '',
      subDistrict: v.subDistrict || author.subDistrict || '',
      author,
      followTargetId: fKey,
      following: isFollowing(viewer, fKey),
      followers: followerCount(fKey),
      views: Math.max(0, Number(v.views) || 0),
      likes: likesArr.length,
      liked: Boolean(viewer && likesArr.includes(viewer.id)),
      saved: Boolean(viewer && savesArr.includes(viewer.id)),
      commentCount: commentsArr.length,
      comments: (allComments ? commentsArr : commentsArr.slice(-2)).map((c) => commentView(c, viewer, v)),
      canDelete: Boolean(viewer && (viewer.id === v.addedBy || ['officer', 'developer'].includes(viewer.role))),
      reason: v.reason || '',
      createdAt: Number(v.createdAt) || Date.now(),
    };
  };
  const findVideo = (vid) => {
    const v = db.videos.find((x) => x.videoId === vid);
    if (!v) throw new HttpError(404, 'Video not found');
    return v;
  };

  route('GET', '/api/videos', ({ user, query }) => {
    const page = Math.max(1, Number(query.get('page')) || 1);
    const limit = Math.min(48, Math.max(1, Number(query.get('limit')) || 12));
    const category = String(query.get('category') || '').trim();
    const typeFilter = String(query.get('type') || '').trim();
    const authorFilter = String(query.get('author') || '').trim();
    const savedOnly = query.get('saved') === '1' || query.get('saved') === 'true';
    const language = String(query.get('language') || '').trim();
    const q = norm(query.get('q'));
    const personalized = query.get('personalized') === 'true' || query.get('personalized') === '1';

    let list = db.videos.slice();
    if (typeFilter === 'short' || typeFilter === 'video') {
      list = list.filter((v) => (v.type || (/\/shorts\//i.test(String(v.youtubeUrl || '')) ? 'short' : 'video')) === typeFilter);
    }
    if (authorFilter) {
      list = list.filter((v) => v.addedBy === authorFilter);
    }
    if (savedOnly) {
      list = list.filter((v) => user && Array.isArray(v.saves) && v.saves.includes(user.id));
    }
    if (category) {
      const cat = norm(category);
      list = list.filter((v) => norm(v.category) === cat || (v.tags || []).some((t) => norm(t) === cat));
    }
    if (language === 'ml' || language === 'en') {
      list = list.filter((v) => v.language === language);
    }
    if (q) {
      list = list.filter((v) =>
        norm(v.title).includes(q) ||
        norm(v.channelTitle).includes(q) ||
        norm(v.category).includes(q) ||
        (v.tags || []).some((t) => norm(t).includes(q))
      );
    }

    const bucket = user ? getBucket(db, user.id) : null;
    const extraInterests = splitList(query.get('interests'));
    const extraRecent = splitList(query.get('recentCategories')).map((c, i) => ({
      category: c,
      tags: [norm(c)],
      at: Date.now() - i * 36e5,
    }));
    const profile = buildInterestProfile(user, bucket, { extraInterests, extraRecent });
    const boostDistrict = norm(query.get('boostDistrict'));
    const boostSubDistrict = norm(query.get('boostSubDistrict'));
    if (boostDistrict && !profile.district) profile.district = boostDistrict;
    if (boostSubDistrict && !profile.subDistrict) profile.subDistrict = boostSubDistrict;

    if (personalized) {
      list = rankVideos(list, profile);
    } else {
      list = list
        .sort((a, b) => (b.createdAt - a.createdAt) || (b.views - a.views))
        .map((v) => ({ ...v, reason: '' }));
    }

    const total = list.length;
    const start = (page - 1) * limit;
    const slice = list.slice(start, start + limit).map((v) => videoView(v, user));
    const categories = [...new Set([...INTEREST_FIELDS, ...db.videos.map((v) => v.category).filter(Boolean)])];

    return {
      body: {
        videos: slice,
        total,
        page,
        limit,
        hasMore: start + slice.length < total,
        categories,
        interestFields: INTEREST_FIELDS,
        personalized: personalized && profile.hasSignal,
        topInterest: profile.topInterest,
      },
    };
  });

  route('GET', '/api/videos/oembed', async ({ query }) => {
    const rawUrl = str(query.get('url'), 'YouTube URL', { max: 300 });
    const ytId = parseYouTubeId(rawUrl);
    if (!ytId) throw new HttpError(400, 'Enter a valid YouTube link (watch, youtu.be, or shorts)');
    const meta = await fetchYouTubeOEmbed(ytId);
    return {
      body: meta || {
        videoId: ytId,
        youtubeUrl: `https://www.youtube.com/watch?v=${ytId}`,
        title: '',
        channelTitle: '',
        thumbnail: `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`,
        language: 'en',
        oembedFallback: true,
      },
    };
  });

  route('POST', '/api/videos', async ({ user, body }) => {
    need(user);
    const category = str(body.category || 'Paddy', 'Category', { max: 40 });
    const uploadedRaw = body.videoUrl ? str(body.videoUrl, 'Video URL', { max: 200 }) : '';

    // Mode 1: Direct uploaded MP4 / WebM video file
    if (uploadedRaw) {
      if (!UPLOAD_VID_RE.test(uploadedRaw)) throw new HttpError(400, 'Upload the video file first');
      if (takePhotos) takePhotos(user, [uploadedRaw], 1, { allowVideo: true });
      const vidId = `up_${crypto.createHash('sha1').update(uploadedRaw).digest('hex').slice(0, 12)}`;
      const title = str(body.title, 'Caption / Title', { max: 180, required: false }) || `${user.name}'s video`;
      const type = body.type === 'video' ? 'video' : 'short';
      const video = normalizeVideo({
        videoId: vidId,
        type,
        mediaKind: 'upload',
        videoUrl: uploadedRaw,
        title,
        channelTitle: user.name || 'Member',
        thumbnail: '',
        category,
        tags: [category, ...splitList(body.tags)],
        language: body.language || detectLanguage(title),
        source: 'user',
        addedBy: user.id,
        district: user.district || '',
        subDistrict: user.subDistrict || '',
        views: 0,
        createdAt: Date.now(),
      }, { source: 'user', addedBy: user.id });
      db.videos.unshift(video);
      // Mirror into posts collection so it appears immediately in Home / Feed & Profile.
      const postRec = {
        id: makeId(),
        authorId: user.id,
        type: 'update',
        text: title,
        photos: [],
        video: uploadedRaw,
        tags: video.tags.slice(0, 6),
        videoId: video.videoId,
        likes: [],
        comments: [],
        createdAt: video.createdAt,
      };
      db.posts.push(postRec);
      recordInteraction(db, user.id, { kind: 'video', itemId: video.videoId, category, tags: video.tags });
      db.save();
      return { status: 201, body: { video: videoView(video, user), postId: postRec.id, duplicate: false } };
    }

    // Mode 2: YouTube link (watch?v=, youtu.be/, or shorts/)
    const rawUrl = str(body.youtubeUrl || body.url, 'YouTube URL', { max: 300 });
    const ytId = parseYouTubeId(rawUrl);
    if (!ytId) throw new HttpError(400, 'Enter a valid YouTube link (watch, youtu.be, or shorts)');
    const type = /\/shorts\//i.test(rawUrl) ? 'short' : (body.type === 'short' ? 'short' : 'video');
    const existing = db.videos.find((v) => v.videoId === ytId);
    if (existing) {
      if (category && norm(existing.category) !== norm(category)) {
        existing.tags = [...new Set([...(existing.tags || []), norm(category)])].slice(0, 12);
      }
      let existingPost = db.posts.find((p) => p.youtubeId === ytId && p.authorId === user.id);
      if (!existingPost) {
        existingPost = {
          id: makeId(),
          authorId: user.id,
          type: 'update',
          text: str(body.title, 'Title', { max: 180, required: false }) || existing.title,
          photos: [],
          youtubeUrl: existing.youtubeUrl,
          youtubeId: ytId,
          tags: existing.tags.slice(0, 6),
          videoId: ytId,
          likes: [],
          comments: [],
          createdAt: Date.now(),
        };
        db.posts.push(existingPost);
      }
      db.save();
      return { status: 200, body: { video: videoView(existing, user), postId: existingPost.id, duplicate: true } };
    }

    let title = str(body.title, 'Title', { max: 180, required: false });
    let channelTitle = str(body.channelTitle || body.channel, 'Channel', { max: 80, required: false });
    let thumbnail = `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`;
    if (!title || !channelTitle) {
      const meta = await fetchYouTubeOEmbed(ytId);
      if (meta) {
        if (!title) title = meta.title;
        if (!channelTitle) channelTitle = meta.channelTitle;
        if (meta.thumbnail) thumbnail = meta.thumbnail;
      }
    }
    const video = normalizeVideo({
      videoId: ytId,
      type,
      youtubeUrl: rawUrl,
      title: title || (type === 'short' ? 'Agriculture Reel' : 'Farmer Shared Agriculture Video'),
      channelTitle: channelTitle || user.name || 'Community Member',
      thumbnail,
      category,
      tags: [category, ...splitList(body.tags)],
      language: body.language || detectLanguage(title),
      source: 'user',
      addedBy: user.id,
      district: user.district || '',
      subDistrict: user.subDistrict || '',
      views: 0,
      createdAt: Date.now(),
    }, { source: 'user', addedBy: user.id });

    db.videos.unshift(video);
    const postRec = {
      id: makeId(),
      authorId: user.id,
      type: 'update',
      text: video.title,
      photos: [],
      youtubeUrl: video.youtubeUrl,
      youtubeId: ytId,
      tags: video.tags.slice(0, 6),
      videoId: ytId,
      likes: [],
      comments: [],
      createdAt: video.createdAt,
    };
    db.posts.push(postRec);
    recordInteraction(db, user.id, { kind: 'video', itemId: ytId, category, tags: video.tags });
    db.save();
    return { status: 201, body: { video: videoView(video, user), postId: postRec.id, duplicate: false } };
  });

  route('POST', '/api/videos/:videoId/view', ({ user, params }) => {
    const v = findVideo(params.videoId);
    v.views = (Number(v.views) || 0) + 1;
    if (user) recordInteraction(db, user.id, { kind: 'video', itemId: v.videoId, category: v.category, tags: v.tags });
    db.save();
    return { body: { ok: true, views: v.views } };
  });

  route('POST', '/api/videos/:videoId/like', ({ user, params, body }) => {
    need(user);
    const v = findVideo(params.videoId);
    if (!Array.isArray(v.likes)) v.likes = [];
    const has = v.likes.includes(user.id);
    const want = typeof body.liked === 'boolean' ? body.liked : !has;
    if (want && !has) {
      v.likes.push(user.id);
      recordInteraction(db, user.id, { kind: 'like', itemId: v.videoId, category: v.category, tags: v.tags });
    }
    if (!want && has) v.likes.splice(v.likes.indexOf(user.id), 1);
    db.save();
    return { body: { liked: want, likes: v.likes.length } };
  });

  route('POST', '/api/videos/:videoId/save', ({ user, params, body }) => {
    need(user);
    const v = findVideo(params.videoId);
    if (!Array.isArray(v.saves)) v.saves = [];
    const has = v.saves.includes(user.id);
    const want = typeof body.saved === 'boolean' ? body.saved : !has;
    if (want && !has) {
      v.saves.push(user.id);
      recordInteraction(db, user.id, { kind: 'save', itemId: v.videoId, category: v.category, tags: v.tags });
    }
    if (!want && has) v.saves.splice(v.saves.indexOf(user.id), 1);
    db.save();
    return { body: { saved: want, saves: v.saves.length } };
  });

  route('GET', '/api/videos/:videoId/comments', ({ user, params }) => {
    const v = findVideo(params.videoId);
    const comments = (Array.isArray(v.comments) ? v.comments : []).map((c) => commentView(c, user, v));
    return { body: { videoId: v.videoId, commentCount: comments.length, comments } };
  });

  route('POST', '/api/videos/:videoId/comments', ({ user, params, body }) => {
    need(user);
    const v = findVideo(params.videoId);
    if (!Array.isArray(v.comments)) v.comments = [];
    const c = { id: makeId(), authorId: user.id, text: str(body.text, 'Comment', { max: 500 }), createdAt: Date.now() };
    v.comments.push(c);
    db.save();
    return { status: 201, body: commentView(c, user, v) };
  });

  route('DELETE', '/api/videos/:videoId/comments/:cid', ({ user, params }) => {
    need(user);
    const v = findVideo(params.videoId);
    if (!Array.isArray(v.comments)) v.comments = [];
    const idx = v.comments.findIndex((c) => c.id === params.cid);
    if (idx === -1) throw new HttpError(404, 'Comment not found');
    const c = v.comments[idx];
    if (c.authorId !== user.id && v.addedBy !== user.id && !['officer', 'developer'].includes(user.role)) {
      throw new HttpError(403, 'You cannot delete this comment');
    }
    v.comments.splice(idx, 1);
    db.save();
    return { body: { ok: true, commentCount: v.comments.length } };
  });

  route('DELETE', '/api/videos/:videoId', ({ user, params }) => {
    need(user);
    const v = findVideo(params.videoId);
    if (v.addedBy !== user.id && !['officer', 'developer'].includes(user.role)) {
      throw new HttpError(403, 'You can only delete your own videos');
    }
    db.videos.splice(db.videos.indexOf(v), 1);
    db.save();
    return { body: { ok: true } };
  });

  route('POST', '/api/follow/:targetId', ({ user, params }) => {
    need(user);
    const targetId = str(params.targetId, 'Target', { max: 120 });
    const arr = (db.follows[user.id] = Array.isArray(db.follows[user.id]) ? db.follows[user.id] : []);
    const has = arr.includes(targetId);
    if (has) arr.splice(arr.indexOf(targetId), 1);
    else arr.push(targetId);
    db.save();
    return { body: { following: !has, followers: followerCount(targetId) } };
  });

  route('POST', '/api/interactions', ({ user, body }) => {
    need(user);
    const kind = str(body.kind || 'view', 'Kind', { max: 20 });
    if (!['video', 'post', 'guide', 'search', 'like', 'save'].includes(kind)) {
      throw new HttpError(400, 'Unknown interaction kind');
    }
    recordInteraction(db, user.id, {
      kind,
      itemId: body.id || body.itemId || '',
      category: body.category || '',
      tags: Array.isArray(body.tags) ? body.tags : splitList(body.tags),
      q: body.q || '',
    });
    db.save();
    return { body: { ok: true } };
  });

  route('PUT', '/api/me/interests', ({ user, body }) => {
    need(user);
    const raw = Array.isArray(body.interests) ? body.interests : splitList(body.interests);
    const clean = [];
    for (const item of raw) {
      const t = str(String(item || ''), 'Interest', { max: 40, required: false });
      if (t && !clean.some((x) => norm(x) === norm(t))) clean.push(t);
    }
    if (clean.length > 15) throw new HttpError(400, 'Up to 15 interested fields allowed');
    user.interests = clean;
    db.save();
    return { body: { interests: user.interests } };
  });

  route('GET', '/api/feed', ({ user, query }) => {
    const bucket = user ? getBucket(db, user.id) : null;
    const extraInterests = splitList(query.get('interests'));
    const extraRecent = splitList(query.get('recentCategories')).map((c, i) => ({
      category: c,
      tags: [norm(c)],
      at: Date.now() - i * 36e5,
    }));
    const profile = buildInterestProfile(user, bucket, { extraInterests, extraRecent });
    const limitPosts = Math.min(30, Math.max(1, Number(query.get('limit')) || 12));
    const limitVideos = Math.min(24, Math.max(1, Number(query.get('videoLimit')) || 12));

    const allPosts = getPosts(user, query);
    const now = Date.now();
    const rankedPosts = allPosts
      .map((p) => ({ p, score: scorePost(p, profile, now) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limitPosts)
      .map((x) => x.p);

    const rankedVids = rankVideos(db.videos, profile).slice(0, limitVideos);
    return {
      body: {
        posts: rankedPosts,
        videos: rankedVids,
        totalPosts: allPosts.length,
        totalVideos: db.videos.length,
        personalized: profile.hasSignal,
        topInterest: profile.topInterest,
        interestFields: INTEREST_FIELDS,
      },
    };
  });

  return { recordInteraction, userById };
}

module.exports = {
  INTEREST_FIELDS,
  normalizeVideo,
  upsertVideos,
  fetchYouTubeOEmbed,
  detectLanguage,
  registerVideos,
};
