'use strict';
// Community: farmer profiles, feed, mentorship, seed exchange and message threads.
// Kept off the blockchain: likes, comments and messages are social data, not ledger events.

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const VETERAN_YEARS = 10;
const POST_TYPES = ['update', 'seed', 'method', 'official'];
const SEED_MODES = ['give', 'swap'];
const FORUM_CHANNELS = ['general', 'officer-qa'];
const WORK_SKILLS = ['Harvesting', 'Planting', 'Land Prep', 'Spraying & Drone', 'Irrigation', 'General Farm Labor'];
const MAX_PHOTOS = 4;
const MAX_UPLOAD = 2.5 * 1024 * 1024;
const MAX_VIDEO_UPLOAD = 25 * 1024 * 1024;
const UPLOADS_PER_HOUR = 40;
const UPLOAD_RE = /^\/uploads\/([0-9]{10,16}-[A-Za-z0-9._-]{1,80}|[a-f0-9]{24})\.(jpg|png|webp|mp4|webm)$/;
const PUBLIC_UPLOADS_DIR = path.join(__dirname, '..', 'public', 'uploads');
const CONTENT_TYPES = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', mp4: 'video/mp4', webm: 'video/webm' };

// Malayalam-aware search folding: NFC, lower case, drop ZWJ/ZWNJ and map atomic
// chillu letters to their older consonant + virama spelling so both forms match.
const CHILLU = { 'ൺ': 'ണ്', 'ൻ': 'ന്', 'ർ': 'ര്', 'ൽ': 'ല്', 'ൾ': 'ള്', 'ൿ': 'ക്' };
const fold = (s) => String(s ?? '').normalize('NFC').toLowerCase().replace(/[‌‍]/g, '').replace(/[ൺ-ൿ]/g, (c) => CHILLU[c]);
const matches = (q, ...fields) => !q || fold(fields.flat().join(' ')).includes(fold(q));

function parseYouTubeId(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const s = raw.trim();
  if (!s) return null;
  let u;
  try { u = new URL(s); } catch { return null; }
  const host = u.hostname.replace(/^www\.|^m\./, '').toLowerCase();
  let id = null;
  if (host === 'youtu.be') {
    id = u.pathname.slice(1).split('/')[0];
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (u.pathname === '/watch') id = u.searchParams.get('v');
    else {
      const m = u.pathname.match(/^\/(?:shorts|embed|live)\/([^/?#]+)/);
      if (m) id = m[1];
    }
  }
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
}

function sniffImage(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length > 12 && buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}

function sniffMedia(buf) {
  const img = sniffImage(buf);
  if (img) return img;
  if (buf.length > 12 && buf.toString('latin1', 4, 8) === 'ftyp') return 'mp4';
  if (buf.length > 4 && buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return 'webm';
  return null;
}

function createMediaStore(dataDir) {
  const dir = dataDir && path.join(dataDir, 'uploads');
  const mem = new Map();
  return {
    save(name, buf) {
      if (!dir) return mem.set(name, buf);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, name), buf);
    },
    read(name) {
      if (!dir) return mem.get(name) || null;
      const f = path.join(dir, name);
      return fs.existsSync(f) ? fs.readFileSync(f) : null;
    },
  };
}

function registerCommunity({ route, db, HttpError, str, num, need, id, dataDir, harvestDate }) {
  const media = createMediaStore(dataDir);
  const userById = (uid) => db.users.find((u) => u.id === uid);
  const isVeteran = (u) => Number(u.yearsFarming) >= VETERAN_YEARS;
  const isMentorEligible = (u) => u.role === 'mentor' || (u.role === 'farmer' && isVeteran(u));

  // Public shape of a person: never spread the user (it holds keys, password, email).
  const card = (u) => {
    if (!u) return { id: null, name: 'Deleted user', role: null, tier: 'user', district: '', subDistrict: '', panchayath: '', place: '', farmName: '', yearsFarming: null, crops: [], veteran: false, is_mentor: false, mentor_scope: null, mentor_specialty: '' };
    const tier = ['admin', 'developer'].includes(u.role) ? 'admin' : u.role === 'officer' ? 'officer' : 'user';
    const is_mentor = Boolean(u.is_mentor || u.role === 'mentor' || (u.role === 'farmer' && isVeteran(u)));
    const panchayath = u.panchayath || u.subDistrict || '';
    return {
      id: u.id, name: u.name, role: u.role, tier, district: u.district, subDistrict: panchayath, panchayath,
      place: u.place || '', farmName: u.farmName || '',
      yearsFarming: u.yearsFarming ?? null, crops: u.crops || [], veteran: u.role === 'farmer' && isVeteran(u),
      is_mentor, mentor_scope: is_mentor ? (u.mentor_scope || (u.role === 'mentor' ? 'district' : 'panchayath')) : null,
      mentor_specialty: u.mentor_specialty || '',
    };
  };

  const list = (v, name, { maxItems = 12, max = 40 } = {}) => {
    if (v === undefined || v === null || v === '') return [];
    const raw = Array.isArray(v) ? v : typeof v === 'string' ? v.split(/[,،\n]/) : null;
    if (!raw) throw new HttpError(400, `${name} must be a list`);
    const out = [];
    for (const item of raw) {
      const t = str(item === null || item === undefined ? '' : String(item), name, { max, required: false });
      if (t && !out.some((x) => fold(x) === fold(t))) out.push(t);
    }
    if (out.length > maxItems) throw new HttpError(400, `Up to ${maxItems} ${name.toLowerCase()} allowed`);
    return out;
  };
  const years = (v) => (v === '' || v === null || v === undefined ? null : Math.min(num(v, 'Years farming', { min: 0, integer: true }), 80));

  // ---------- profiles ----------
  const profileView = (u) => {
    const m = u.mentor || {};
    return {
      ...card(u), bio: u.bio || '',
      stats: {
        posts: db.posts.filter((p) => p.authorId === u.id).length,
        listings: db.products.filter((p) => p.farmerId === u.id && p.active && p.stock > 0).length,
        seeds: db.seeds.filter((s) => s.ownerId === u.id && s.status === 'open').length,
        mentees: db.threads.filter((t) => t.kind === 'mentorship' && t.ownerId === u.id && t.status === 'active').length,
      },
      mentor: isMentorEligible(u) && m.open ? mentorView(u) : null,
    };
  };

  route('GET', '/api/farmers/:id', ({ params }) => {
    const u = userById(params.id);
    if (!u || !['farmer', 'mentor', 'vendor'].includes(u.role)) throw new HttpError(404, 'Farmer not found');
    return { body: profileView(u) };
  });

  const applyProfile = (user, body) => {
    if (body.panchayath !== undefined) {
      const pVal = str(body.panchayath, 'Panchayath', { max: 80, required: false });
      user.panchayath = pVal;
      user.subDistrict = pVal;
    } else if (body.subDistrict !== undefined) {
      const sdVal = str(body.subDistrict, 'Sub-District', { max: 80, required: false });
      user.subDistrict = sdVal;
      user.panchayath = sdVal;
    }
    if (body.place !== undefined) user.place = str(body.place, 'Place', { max: 100, required: false });
    if (!['user', 'farmer', 'mentor', 'vendor'].includes(user.role)) return;
    if (body.farmName !== undefined) user.farmName = str(body.farmName, 'Farm name', { max: 80, required: false });
    if (body.yearsFarming !== undefined) user.yearsFarming = years(body.yearsFarming);
    if (body.crops !== undefined) user.crops = list(body.crops, 'Crops');
    if (body.bio !== undefined) user.bio = str(body.bio, 'About', { max: 400, required: false });
    if (user.mentor?.open && !isMentorEligible(user)) user.mentor.open = false;
  };

  route('PATCH', '/api/me/profile', ({ user, body }) => {
    need(user);
    const next = { ...user };
    if (body.name !== undefined) next.name = str(body.name, 'Name', { max: 80 });
    if (body.district !== undefined) next.district = str(body.district, 'District', { max: 60 });
    applyProfile(next, body);
    Object.assign(user, next);
    db.save();
    return { body: ['farmer', 'mentor', 'vendor'].includes(user.role) ? profileView(user) : card(user) };
  });

  route('GET', '/api/directory', ({ query }) => {
    const role = query.get('role'), district = query.get('district'), subDistrict = query.get('subDistrict'), q = query.get('q');
    const out = db.users
      .filter((u) => (!role || u.role === role))
      .filter((u) => (!district || fold(u.district) === fold(district)))
      .filter((u) => (!subDistrict || fold(u.subDistrict || '') === fold(subDistrict)))
      .filter((u) => matches(q, u.name, u.farmName || '', u.district, u.subDistrict || '', u.place || '', u.crops || [], u.bio || ''))
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((u) => ({ ...card(u), bio: u.bio || '' }));
    return { body: out };
  });

  // ---------- media uploads (raw body, handled before JSON parsing) ----------
  async function handleUpload(req, user) {
    need(user, 'user', 'farmer', 'officer', 'mentor', 'vendor');
    const hourAgo = Date.now() - 3600e3;
    if (db.uploads.filter((x) => x.ownerId === user.id && x.at > hourAgo).length >= UPLOADS_PER_HOUR) throw new HttpError(429, 'Too many uploads this hour. Try again later.');
    const isVid = String(req.headers['content-type'] || '').startsWith('video/');
    const limit = isVid ? MAX_VIDEO_UPLOAD : MAX_UPLOAD;
    if (Number(req.headers['content-length']) > limit) throw new HttpError(413, `File is too large (max ${isVid ? '8' : '2.5'} MB)`);
    const chunks = [];
    let size = 0;
    for await (const c of req) {
      size += c.length;
      if (size > limit) throw new HttpError(413, `File is too large (max ${isVid ? '8' : '2.5'} MB)`);
      chunks.push(c);
    }
    const buf = Buffer.concat(chunks);
    const ext = isVid ? sniffMedia(buf) : sniffImage(buf);
    if (!ext || (isVid && !['mp4', 'webm'].includes(ext))) throw new HttpError(415, isVid ? 'Only MP4 or WebM videos are allowed' : 'Only JPEG, PNG or WebP photos are allowed');
    const name = `${crypto.randomBytes(12).toString('hex')}.${ext}`;
    media.save(name, buf);
    const url = `/uploads/${name}`;
    db.uploads.push({ url, ownerId: user.id, size: buf.length, at: Date.now(), used: false });
    db.save();
    return { status: 201, body: { url, kind: ['mp4', 'webm'].includes(ext) ? 'video' : 'image' } };
  }

  function sanitizeFilename(raw, fallback = 'video') {
    const base = path.basename(String(raw || fallback)).replace(/\.(mp4|webm)$/i, '');
    const safe = base.toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
    return safe || fallback;
  }

  // Dedicated video upload endpoint allowing any signed-in user to post Reels/videos.
  // Saves MP4/WebM files (up to 25 MB) into public/uploads/<timestamp>-<safe-filename>.<ext>.
  async function handleVideoUpload(req, user) {
    need(user);
    const hourAgo = Date.now() - 3600e3;
    if (db.uploads.filter((x) => x.ownerId === user.id && x.at > hourAgo).length >= UPLOADS_PER_HOUR) throw new HttpError(429, 'Too many uploads this hour. Try again later.');
    const ct = String(req.headers['content-type'] || '').toLowerCase();
    const rawName = req.headers['x-filename'] || '';
    const looksVideo = ct.startsWith('video/') || /\.(mp4|webm)$/i.test(String(rawName));
    if (!looksVideo && ct && ct !== 'application/octet-stream') throw new HttpError(415, 'Only MP4 or WebM videos are allowed');
    if (Number(req.headers['content-length']) > MAX_VIDEO_UPLOAD) throw new HttpError(413, 'Video is too large (max 25 MB)');
    const chunks = [];
    let size = 0;
    for await (const c of req) {
      size += c.length;
      if (size > MAX_VIDEO_UPLOAD) throw new HttpError(413, 'Video is too large (max 25 MB)');
      chunks.push(c);
    }
    const buf = Buffer.concat(chunks);
    const ext = sniffMedia(buf);
    if (!ext || !['mp4', 'webm'].includes(ext)) throw new HttpError(415, 'Only valid MP4 or WebM video files are allowed');
    const safeBase = sanitizeFilename(rawName, 'clip');
    const name = `${Date.now()}-${safeBase}.${ext}`;
    fs.mkdirSync(PUBLIC_UPLOADS_DIR, { recursive: true });
    fs.writeFileSync(path.join(PUBLIC_UPLOADS_DIR, name), buf);
    const url = `/uploads/${name}`;
    db.uploads.push({ url, ownerId: user.id, size: buf.length, at: Date.now(), used: false });
    db.save();
    return { status: 201, body: { url, kind: 'video', filename: name } };
  }

  function readUploadFile(name) {
    // Never allow path traversal; only basename validated by UPLOAD_RE reaches here.
    const pubPath = path.join(PUBLIC_UPLOADS_DIR, name);
    if (fs.existsSync(pubPath)) return fs.readFileSync(pubPath);
    return media.read(name);
  }

  function serveUpload(res, pathname, req) {
    const m = pathname.match(UPLOAD_RE);
    const name = m && `${m[1]}.${m[2]}`;
    const buf = name && !name.includes('..') ? readUploadFile(name) : null;
    if (!buf) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
    const ct = CONTENT_TYPES[m[2]];
    const range = req?.headers?.range;
    if (range && ['mp4', 'webm'].includes(m[2])) {
      const [s, e] = range.replace(/bytes=/, '').split('-');
      const start = Number(s) || 0;
      const end = e ? Math.min(Number(e), buf.length - 1) : buf.length - 1;
      if (start < buf.length && start <= end) {
        res.writeHead(206, {
          'Content-Type': ct, 'Content-Range': `bytes ${start}-${end}/${buf.length}`,
          'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1, 'X-Content-Type-Options': 'nosniff',
        });
        return res.end(buf.subarray(start, end + 1));
      }
    }
    res.writeHead(200, {
      'Content-Type': ct, 'Content-Length': buf.length, 'Accept-Ranges': 'bytes', 'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=31536000, immutable', 'Content-Security-Policy': "default-src 'none'",
    });
    res.end(buf);
  }

  const takePhotos = (user, photos, max, { allowVideo = false } = {}) => {
    if (photos === undefined || photos === null) return [];
    if (!Array.isArray(photos)) throw new HttpError(400, 'Media must be a list');
    if (photos.length > max) throw new HttpError(400, `Up to ${max} item${max > 1 ? 's' : ''} allowed`);
    const ups = photos.map((url) => db.uploads.find((x) => x.url === url && x.ownerId === user.id && !x.used));
    if (ups.some((x) => !x || (!allowVideo && /\.(mp4|webm)$/.test(x.url)))) throw new HttpError(400, 'Upload the file again');
    ups.forEach((x) => { x.used = true; });
    return ups.map((x) => x.url);
  };

  // ---------- feed ----------
  const commentView = (c, viewer, post) => ({
    id: c.id, text: c.text, createdAt: c.createdAt, author: card(userById(c.authorId)),
    canDelete: Boolean(viewer && (viewer.id === c.authorId || viewer.id === post.authorId || viewer.role === 'officer')),
  });
  const isSaved = (uid, pid) => Boolean(uid && (db.bookmarks[uid] || []).includes(pid));
  const postView = (p, viewer, { allComments = false } = {}) => ({
    id: p.id, type: p.type, text: p.text, ...(p.text_ml && { text_ml: p.text_ml }), photos: p.photos, ...(p.video && { video: p.video }),
    ...(p.youtubeUrl && { youtubeUrl: p.youtubeUrl, youtubeId: p.youtubeId || parseYouTubeId(p.youtubeUrl) }),
    ...(p.pinned && { pinned: true }), ...(p.tags?.length && { tags: p.tags }),
    ...(p.noticeId && { noticeId: p.noticeId }),
    createdAt: p.createdAt,
    author: card(userById(p.authorId)), likes: p.likes.length, liked: Boolean(viewer && p.likes.includes(viewer.id)),
    bookmarked: isSaved(viewer?.id, p.id),
    commentCount: p.comments.length,
    comments: (allComments ? p.comments : p.comments.slice(-2)).map((c) => commentView(c, viewer, p)),
    canDelete: Boolean(viewer && (viewer.id === p.authorId || viewer.role === 'officer')),
  });
  const findPost = (pid) => {
    const p = db.posts.find((x) => x.id === pid);
    if (!p) throw new HttpError(404, 'Post not found');
    return p;
  };

  route('GET', '/api/posts', ({ user, query }) => {
    const type = query.get('type'), author = query.get('author'), q = query.get('q');
    const tag = query.get('tag'), district = query.get('district'), subDistrict = query.get('subDistrict');
    const boostDistrict = fold(query.get('boostDistrict') || '');
    const boostSubDistrict = fold(query.get('boostSubDistrict') || '');
    const saved = query.get('saved') === '1';
    const before = Number(query.get('before')) || Infinity;
    const limit = Math.min(Math.max(Number(query.get('limit')) || 10, 1), 30);
    const boostScore = (p) => {
      if (!boostDistrict && !boostSubDistrict && before !== Infinity) return 0;
      const a = userById(p.authorId) || {};
      let s = 0;
      if (p.pinned) s += 100;
      if (p.type === 'official') s += 40;
      if (boostSubDistrict && fold(a.subDistrict || '') === boostSubDistrict) s += 30;
      if (boostDistrict && (fold(a.district || '') === boostDistrict || fold(p.district || '') === boostDistrict)) s += 20;
      return s;
    };
    const all = db.posts
      .filter((p) => (!type || p.type === type) && (!author || p.authorId === author) && p.createdAt < before)
      .filter((p) => !saved || isSaved(user?.id, p.id))
      .filter((p) => !tag || (p.tags || []).some((t) => fold(t) === fold(tag)))
      .filter((p) => {
        const a = userById(p.authorId) || {};
        if (district && fold(a.district || '') !== fold(district) && fold(p.district || '') !== fold(district)) return false;
        if (subDistrict && fold(a.subDistrict || '') !== fold(subDistrict)) return false;
        return matches(q, p.text, p.text_ml || '', a.name || '', a.district || '', a.subDistrict || '', p.tags || []);
      })
      .sort((a, b) => {
        if (!type && !author && before === Infinity) {
          if (boostDistrict || boostSubDistrict) {
            const diff = boostScore(b) - boostScore(a);
            if (diff) return diff;
          } else {
            const pinDiff = (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
            if (pinDiff) return pinDiff;
          }
        }
        return b.createdAt - a.createdAt;
      });
    const page = all.slice(0, limit);
    return { body: { posts: page.map((p) => postView(p, user)), next: all.length > limit ? page[page.length - 1].createdAt : null } };
  });

  route('GET', '/api/posts/:id', ({ user, params }) => ({ body: postView(findPost(params.id), user, { allComments: true }) }));

  route('POST', '/api/posts', ({ user, body }) => {
    need(user);
    const type = str(body.type || 'update', 'Post type');
    if (!POST_TYPES.includes(type)) throw new HttpError(400, 'Unknown post type');
    if (type === 'official' && user.role !== 'officer') throw new HttpError(403, 'Only Krishi Bhavan officers can publish official posts');
    const text = str(body.text, 'Post', { max: 2200, required: false });
    const photos = takePhotos(user, body.photos, MAX_PHOTOS);
    const videos = body.video ? takePhotos(user, [body.video], 1, { allowVideo: true }) : [];
    const ytRaw = str(body.youtubeUrl, 'YouTube URL', { max: 300, required: false });
    const youtubeId = ytRaw ? parseYouTubeId(ytRaw) : null;
    if (ytRaw && !youtubeId) throw new HttpError(400, 'Enter a valid YouTube link (youtube.com/watch, youtu.be, or youtube.com/shorts)');
    const tags = list(body.tags, 'Tags', { maxItems: 6, max: 30 });
    if (!text && !photos.length && !videos.length && !youtubeId) throw new HttpError(400, 'Write something or add a photo or video');
    const isShort = Boolean(ytRaw && /\/shorts\//i.test(ytRaw));
    const text_ml = str(body.text_ml || body.description_ml || '', 'Malayalam text', { max: 3000, required: false });
    const p = {
      id: id(), authorId: user.id, type, text, ...(text_ml && { text_ml }), photos,
      ...(videos[0] && { video: videos[0] }),
      ...(youtubeId && { youtubeUrl: isShort ? `https://www.youtube.com/shorts/${youtubeId}` : `https://www.youtube.com/watch?v=${youtubeId}`, youtubeId }),
      ...(tags.length && { tags }), ...(user.role === 'officer' && body.pinned && { pinned: true }),
      likes: [], comments: [], createdAt: Date.now(),
    };
    db.posts.push(p);
    db.save();
    return { status: 201, body: postView(p, user) };
  });

  route('POST', '/api/posts/:id/bookmark', ({ user, params, body }) => {
    need(user);
    const p = findPost(params.id);
    const arr = (db.bookmarks[user.id] = db.bookmarks[user.id] || []);
    const has = arr.includes(p.id);
    const want = typeof body.bookmarked === 'boolean' ? body.bookmarked : !has;
    if (want && !has) arr.push(p.id);
    if (!want && has) arr.splice(arr.indexOf(p.id), 1);
    db.save();
    return { body: { bookmarked: want, count: arr.length } };
  });

  route('DELETE', '/api/posts/:id', ({ user, params }) => {
    need(user);
    const p = findPost(params.id);
    if (p.authorId !== user.id && user.role !== 'officer') throw new HttpError(403, 'You can only delete your own posts');
    db.posts.splice(db.posts.indexOf(p), 1);
    db.save();
    return { body: { ok: true } };
  });

  route('POST', '/api/posts/:id/like', ({ user, params, body }) => {
    need(user);
    const p = findPost(params.id);
    const has = p.likes.includes(user.id);
    const want = typeof body.liked === 'boolean' ? body.liked : !has;
    if (want && !has) p.likes.push(user.id);
    if (!want && has) p.likes.splice(p.likes.indexOf(user.id), 1);
    db.save();
    return { body: { liked: want, likes: p.likes.length } };
  });

  route('POST', '/api/posts/:id/comments', ({ user, params, body }) => {
    need(user);
    const p = findPost(params.id);
    const c = { id: id(), authorId: user.id, text: str(body.text, 'Comment', { max: 500 }), createdAt: Date.now() };
    p.comments.push(c);
    db.save();
    return { status: 201, body: commentView(c, user, p) };
  });

  route('DELETE', '/api/posts/:id/comments/:cid', ({ user, params }) => {
    need(user);
    const p = findPost(params.id);
    const c = p.comments.find((x) => x.id === params.cid);
    if (!c) throw new HttpError(404, 'Comment not found');
    if (![c.authorId, p.authorId].includes(user.id) && user.role !== 'officer') throw new HttpError(403, 'You cannot delete this comment');
    p.comments.splice(p.comments.indexOf(c), 1);
    db.save();
    return { body: { ok: true } };
  });

  // ---------- threads (mentorship and seed requests share one model) ----------
  const activeMentees = (uid) => db.threads.filter((t) => t.kind === 'mentorship' && t.ownerId === uid && t.status === 'active').length;
  const openThread = (kind, refId, a, b) => db.threads.find((t) => t.kind === kind && t.refId === refId && t.requesterId === a && t.ownerId === b && ['pending', 'active'].includes(t.status));
  const unreadIn = (t, uid) => db.messages.filter((m) => m.threadId === t.id && m.from && m.from !== uid && m.at > (t.reads[uid] || 0)).length;
  const threadContext = (t) => {
    if (t.kind === 'mentorship') return { title: 'Mentorship' };
    const s = db.seeds.find((x) => x.id === t.refId);
    return { title: s ? `Seeds: ${s.crop}${s.variety ? ' · ' + s.variety : ''}` : 'Seed exchange', seedId: t.refId, mode: s?.mode };
  };
  const threadView = (t, uid) => {
    const msgs = db.messages.filter((m) => m.threadId === t.id);
    const last = msgs[msgs.length - 1];
    return {
      id: t.id, kind: t.kind, status: t.status, offer: t.offer || '', createdAt: t.createdAt, updatedAt: t.updatedAt,
      role: t.ownerId === uid ? 'owner' : 'requester', other: card(userById(t.ownerId === uid ? t.requesterId : t.ownerId)),
      context: threadContext(t), unread: unreadIn(t, uid),
      last: last ? { text: last.text, event: last.event || null, from: last.from, at: last.at } : null,
    };
  };
  const messageView = (m) => ({ id: m.id, from: m.from, text: m.text, event: m.event || null, at: m.at });
  const findThread = (tid, user) => {
    const t = db.threads.find((x) => x.id === tid);
    if (!t || ![t.ownerId, t.requesterId].includes(user.id)) throw new HttpError(404, 'Conversation not found');
    return t;
  };
  const post = (t, from, text, event) => {
    const m = { id: id(), threadId: t.id, from, text, event, at: Date.now() };
    db.messages.push(m);
    t.updatedAt = m.at;
    if (from) t.reads[from] = m.at;
    return m;
  };
  const startThread = (kind, refId, requester, ownerId, message, offer) => {
    const t = { id: id(), kind, refId, requesterId: requester.id, ownerId, status: 'pending', offer: offer || '', createdAt: Date.now(), updatedAt: Date.now(), reads: {} };
    db.threads.push(t);
    post(t, requester.id, message);
    db.save();
    return t;
  };

  route('GET', '/api/threads', ({ user }) => {
    need(user);
    const mine = db.threads.filter((t) => t.ownerId === user.id || t.requesterId === user.id).sort((a, b) => b.updatedAt - a.updatedAt);
    return { body: mine.map((t) => threadView(t, user.id)) };
  });

  route('GET', '/api/threads/:id', ({ user, params, query }) => {
    need(user);
    const t = findThread(params.id, user);
    const after = Number(query.get('after')) || 0;
    const messages = db.messages.filter((m) => m.threadId === t.id && m.at > after).map(messageView);
    if (unreadIn(t, user.id)) { t.reads[user.id] = Date.now(); db.save(); }
    return { body: { ...threadView(t, user.id), messages } };
  });

  route('POST', '/api/threads/:id/messages', ({ user, params, body }) => {
    need(user);
    const t = findThread(params.id, user);
    if (t.status !== 'active') {
      throw new HttpError(409, t.status === 'pending' ? 'You can message once the request is accepted' : 'This conversation is closed');
    }
    const m = post(t, user.id, str(body.text, 'Message', { max: 1000 }));
    db.save();
    return { status: 201, body: messageView(m) };
  });

  const act = (action, { who, from, to, event }) => route('POST', `/api/threads/:id/${action}`, ({ user, params }) => {
    need(user);
    const t = findThread(params.id, user);
    if (who === 'owner' && t.ownerId !== user.id) throw new HttpError(403, 'Only the person who received the request can do this');
    if (who === 'requester' && t.requesterId !== user.id) throw new HttpError(403, 'Only the person who sent the request can do this');
    if (!from.includes(t.status)) throw new HttpError(409, `This request is already ${t.status}`);
    if (action === 'accept' && t.kind === 'mentorship') {
      const mentor = userById(t.ownerId);
      if (activeMentees(mentor.id) >= (mentor.mentor?.capacity || 3)) throw new HttpError(409, 'All your mentee slots are full');
    }
    if (action === 'accept' && t.kind === 'seed') {
      const s = db.seeds.find((x) => x.id === t.refId);
      if (!s || s.status !== 'open') throw new HttpError(409, 'This seed listing is closed');
    }
    t.status = to;
    post(t, null, '', { type: event, by: user.id });
    db.save();
    return { body: threadView(t, user.id) };
  });
  act('accept', { who: 'owner', from: ['pending'], to: 'active', event: 'accepted' });
  act('decline', { who: 'owner', from: ['pending'], to: 'declined', event: 'declined' });
  act('cancel', { who: 'requester', from: ['pending'], to: 'cancelled', event: 'cancelled' });
  act('end', { who: 'either', from: ['active'], to: 'ended', event: 'ended' });

  route('GET', '/api/community/summary', ({ user }) => {
    need(user);
    const mine = db.threads.filter((t) => t.ownerId === user.id || t.requesterId === user.id);
    const acceptedConvs = new Set(
      db.conversation_members
        .filter((cm) => cm.userId === user.id)
        .map((cm) => cm.conversationId)
        .filter((cid) => {
          const otherMem = db.conversation_members.find((m) => m.conversationId === cid && m.userId !== user.id);
          return otherMem && areConnected(user.id, otherMem.userId);
        })
    );
    const dmUnread = db.conversation_members
      .filter((cm) => cm.userId === user.id && acceptedConvs.has(cm.conversationId))
      .reduce((sum, cm) => sum + db.messages.filter((m) => m.conversationId === cm.conversationId && m.senderId && m.senderId !== user.id && m.at > (cm.lastReadAt || 0)).length, 0);
    const reqPending = db.user_connections.filter((c) => c.targetId === user.id && c.status === 'pending').length;
    const threadUnread = mine.reduce((n, t) => n + unreadIn(t, user.id), 0);
    return { body: {
      unread: threadUnread + dmUnread,
      pending: mine.filter((t) => t.ownerId === user.id && t.status === 'pending').length + reqPending,
      attention: mine.filter((t) => unreadIn(t, user.id) > 0 || (t.ownerId === user.id && t.status === 'pending')).length + (dmUnread > 0 ? 1 : 0) + reqPending,
    } };
  });

  // ---------- Community Chat Hub (direct chats, farmer groups & directory) ----------
  const commMsgView = (m) => ({
    id: m.id,
    conversationId: m.conversationId || null,
    groupId: m.groupId || null,
    senderId: m.senderId || m.from || null,
    sender: (m.senderId || m.from) ? card(userById(m.senderId || m.from)) : null,
    text: m.text,
    system: Boolean(m.system),
    at: m.at,
  });

  const convUnread = (convId, uid) => {
    const cm = db.conversation_members.find((x) => x.conversationId === convId && x.userId === uid);
    if (!cm) return 0;
    return db.messages.filter((m) => m.conversationId === convId && m.senderId && m.senderId !== uid && m.at > (cm.lastReadAt || 0)).length;
  };

  const convView = (c, uid) => {
    const members = db.conversation_members.filter((x) => x.conversationId === c.id);
    const otherMem = members.find((x) => x.userId !== uid) || members[0];
    const msgs = db.messages.filter((m) => m.conversationId === c.id);
    const last = msgs[msgs.length - 1];
    return {
      id: c.id,
      kind: 'direct',
      other: card(userById(otherMem?.userId)),
      unread: convUnread(c.id, uid),
      lastMessage: last ? { text: last.text, at: last.at, senderId: last.senderId || last.from || null } : null,
      updatedAt: c.updatedAt || c.createdAt,
      createdAt: c.createdAt,
    };
  };

  const groupUnread = (gid, uid) => {
    if (!uid) return 0;
    const gm = db.group_members.find((x) => x.groupId === gid && x.userId === uid);
    if (!gm) return 0;
    return db.messages.filter((m) => m.groupId === gid && m.senderId && m.senderId !== uid && m.at > (gm.lastReadAt || 0)).length;
  };

  const groupView = (g, uid, { withMembers = false } = {}) => {
    const mems = db.group_members.filter((x) => x.groupId === g.id);
    const msgs = db.messages.filter((m) => m.groupId === g.id);
    const last = msgs[msgs.length - 1];
    const meMem = uid ? mems.find((x) => x.userId === uid) : null;
    const out = {
      id: g.id,
      kind: 'group',
      name: g.name,
      description: g.description || '',
      cropFocus: g.cropFocus || '',
      district: g.district || 'ALL',
      subDistrict: g.subDistrict || '',
      createdBy: g.createdBy || null,
      memberCount: mems.length,
      isMember: Boolean(meMem),
      myRole: meMem?.role || null,
      unread: groupUnread(g.id, uid),
      lastMessage: last ? {
        text: last.text,
        at: last.at,
        senderId: last.senderId || null,
        senderName: last.senderId ? (userById(last.senderId)?.name || 'Member') : '',
      } : null,
      updatedAt: g.updatedAt || g.createdAt,
      createdAt: g.createdAt,
    };
    if (withMembers) {
      out.members = mems.map((m) => ({
        ...card(userById(m.userId)),
        groupRole: m.role || 'member',
        joinedAt: m.joinedAt,
      }));
    }
    return out;
  };

  const findConnectionBetween = (aId, bId) => db.user_connections.find(
    (c) => (c.requesterId === aId && c.targetId === bId) || (c.requesterId === bId && c.targetId === aId)
  );
  const areConnected = (aId, bId) => {
    const c = findConnectionBetween(aId, bId);
    return Boolean(c && c.status === 'accepted');
  };
  const connectionStateFor = (viewerId, otherId) => {
    if (!viewerId || !otherId || viewerId === otherId) return { status: 'none', connectionId: null };
    const c = findConnectionBetween(viewerId, otherId);
    if (!c || c.status === 'declined') return { status: 'none', connectionId: null };
    if (c.status === 'accepted') return { status: 'accepted', connectionId: c.id };
    return { status: c.requesterId === viewerId ? 'pending_sent' : 'pending_received', connectionId: c.id };
  };
  const pushCommNotif = (userId, title, body, refId = '') => {
    if (!userId) return;
    db.notifications.unshift({ id: id(), userId, title, body, refId, read: false, createdAt: Date.now() });
    if (db.notifications.length > 500) db.notifications.length = 500;
  };
  const ensureDirectConversation = (aId, bId) => {
    const myConvs = db.conversation_members.filter((x) => x.userId === aId).map((x) => x.conversationId);
    const existing = db.conversations.find((c) =>
      myConvs.includes(c.id) &&
      db.conversation_members.some((m) => m.conversationId === c.id && m.userId === bId)
    );
    if (existing) return existing;
    const now = Date.now();
    const conv = { id: id(), type: 'direct', createdAt: now, updatedAt: now };
    db.conversations.push(conv);
    db.conversation_members.push(
      { conversationId: conv.id, userId: aId, lastReadAt: now, joinedAt: now },
      { conversationId: conv.id, userId: bId, lastReadAt: 0, joinedAt: now },
    );
    return conv;
  };

  const findConv = (cid, user, { requireAccepted = true } = {}) => {
    const c = db.conversations.find((x) => x.id === cid);
    if (!c) throw new HttpError(404, 'Conversation not found');
    const mems = db.conversation_members.filter((x) => x.conversationId === cid);
    const isMem = mems.some((x) => x.userId === user.id);
    if (!isMem) throw new HttpError(403, 'You are not a member of this conversation');
    if (requireAccepted) {
      const otherMem = mems.find((x) => x.userId !== user.id);
      if (otherMem && !areConnected(user.id, otherMem.userId)) {
        throw new HttpError(403, 'Connection must be accepted before exchanging messages');
      }
    }
    return c;
  };

  const findGroup = (gid) => {
    const g = db.groups.find((x) => x.id === gid);
    if (!g) throw new HttpError(404, 'Group not found');
    return g;
  };

  route('GET', '/api/community/farmers', ({ user, query }) => {
    const q = query.get('q') || '';
    const district = query.get('district') || '';
    const subDistrict = query.get('panchayath') || query.get('subDistrict') || '';
    const role = query.get('role') || '';
    const viewerDist = fold(user?.district || '');
    const list_ = db.users
      .filter((u) => !(u.suspended || u.account_status === 'suspended'))
      .filter((u) => (!user || u.id !== user.id))
      .filter((u) => (!role || u.role === role))
      .filter((u) => (!district || fold(u.district) === fold(district)))
      .filter((u) => (!subDistrict || fold(u.panchayath || u.subDistrict || '') === fold(subDistrict)))
      .filter((u) => matches(q, u.name, u.farmName || '', u.district, u.panchayath || u.subDistrict || '', u.place || '', u.crops || [], u.bio || ''))
      .sort((a, b) => {
        const aLocal = viewerDist && fold(a.district) === viewerDist ? 1 : 0;
        const bLocal = viewerDist && fold(b.district) === viewerDist ? 1 : 0;
        if (bLocal !== aLocal) return bLocal - aLocal;
        const rank = (u) => (u.is_mentor || u.role === 'mentor' ? 3 : u.role === 'officer' ? 2 : u.role === 'admin' ? 0 : 1);
        return (rank(b) - rank(a)) || ((b.yearsFarming || 0) - (a.yearsFarming || 0));
      })
      .map((u) => {
        const conn = connectionStateFor(user?.id, u.id);
        return {
          ...card(u),
          bio: u.bio || '',
          connectionStatus: conn.status,
          connectionId: conn.connectionId,
        };
      });
    return { body: list_ };
  });

  route('POST', '/api/community/follow', ({ user, body }) => {
    need(user);
    const targetId = str(body.targetUserId || body.userId, 'Target user');
    if (targetId === user.id) throw new HttpError(400, 'You cannot follow yourself');
    const target = userById(targetId);
    if (!target || target.suspended || target.account_status === 'suspended') throw new HttpError(404, 'Farmer not found');
    const existing = findConnectionBetween(user.id, targetId);
    const now = Date.now();
    if (existing) {
      if (existing.status === 'accepted') {
        const conv = ensureDirectConversation(user.id, targetId);
        db.save();
        return { status: 200, body: { status: 'accepted', connection: existing, conversation: convView(conv, user.id) } };
      }
      if (existing.status === 'pending') {
        if (existing.requesterId === targetId) {
          // Mutual follow -> accept immediately and unlock chat.
          existing.status = 'accepted';
          existing.updatedAt = now;
          const conv = ensureDirectConversation(user.id, targetId);
          pushCommNotif(targetId, 'Connection accepted', `${user.name} accepted your connection request. You can chat now!`, conv.id);
          db.save();
          return { status: 200, body: { status: 'accepted', connection: existing, conversation: convView(conv, user.id) } };
        }
        return { status: 200, body: { status: 'pending_sent', connection: existing } };
      }
      // Previously declined — allow a fresh request.
      existing.requesterId = user.id;
      existing.targetId = targetId;
      existing.status = 'pending';
      existing.updatedAt = now;
      pushCommNotif(targetId, 'New follow request', `${user.name} wants to connect and chat with you on root.`, existing.id);
      db.save();
      return { status: 201, body: { status: 'pending_sent', connection: existing } };
    }
    const conn = { id: id(), requesterId: user.id, targetId, status: 'pending', createdAt: now, updatedAt: now };
    db.user_connections.push(conn);
    pushCommNotif(targetId, 'New follow request', `${user.name} wants to connect and chat with you on root.`, conn.id);
    db.save();
    return { status: 201, body: { status: 'pending_sent', connection: conn } };
  });

  route('GET', '/api/community/requests', ({ user }) => {
    need(user);
    const incoming = db.user_connections
      .filter((c) => c.targetId === user.id && c.status === 'pending')
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      .map((c) => ({ ...c, user: card(userById(c.requesterId)) }));
    const outgoing = db.user_connections
      .filter((c) => c.requesterId === user.id && c.status === 'pending')
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      .map((c) => ({ ...c, user: card(userById(c.targetId)) }));
    return { body: { incoming, outgoing, incomingCount: incoming.length } };
  });

  route('POST', '/api/community/requests/:id/respond', ({ user, params, body }) => {
    need(user);
    const action = str(body.action, 'Action').toLowerCase();
    if (!['accept', 'decline'].includes(action)) throw new HttpError(400, 'Action must be accept or decline');
    const conn = db.user_connections.find((c) => c.id === params.id);
    if (!conn) throw new HttpError(404, 'Request not found');
    if (conn.targetId !== user.id) throw new HttpError(403, 'Only the recipient can respond to this request');
    if (conn.status !== 'pending') throw new HttpError(409, `Request is already ${conn.status}`);
    conn.status = action === 'accept' ? 'accepted' : 'declined';
    conn.updatedAt = Date.now();
    let conversation = null;
    if (action === 'accept') {
      const conv = ensureDirectConversation(user.id, conn.requesterId);
      conversation = convView(conv, user.id);
      pushCommNotif(conn.requesterId, 'Connection accepted', `${user.name} accepted your connection request. Start chatting in Community!`, conv.id);
    }
    db.save();
    return { body: { ok: true, connection: conn, conversation } };
  });

  route('GET', '/api/community/conversations', ({ user, query }) => {
    need(user);
    const q = query.get('q') || '';
    const mineIds = new Set(db.conversation_members.filter((x) => x.userId === user.id).map((x) => x.conversationId));
    const list_ = db.conversations
      .filter((c) => mineIds.has(c.id))
      .filter((c) => {
        const otherMem = db.conversation_members.find((m) => m.conversationId === c.id && m.userId !== user.id);
        return otherMem && areConnected(user.id, otherMem.userId);
      })
      .map((c) => convView(c, user.id))
      .filter((c) => matches(q, c.other.name, c.other.district, c.other.panchayath || c.other.subDistrict || '', c.other.crops || [], c.lastMessage?.text || ''))
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    return { body: list_ };
  });

  route('POST', '/api/community/conversations', ({ user, body }) => {
    need(user);
    const otherId = str(body.userId, 'Member');
    if (otherId === user.id) throw new HttpError(400, 'Cannot start a chat with yourself');
    const other = userById(otherId);
    if (!other) throw new HttpError(404, 'Member not found');
    if (!areConnected(user.id, otherId)) {
      throw new HttpError(403, 'Follow this farmer first — chat unlocks once they accept your request.');
    }
    const conv = ensureDirectConversation(user.id, otherId);
    db.save();
    return { status: 200, body: convView(conv, user.id) };
  });

  route('GET', '/api/community/conversations/:id/messages', ({ user, params, query }) => {
    need(user);
    const conv = findConv(params.id, user);
    const after = Number(query.get('after')) || 0;
    const msgs = db.messages.filter((m) => m.conversationId === conv.id && m.at > after).sort((a, b) => a.at - b.at).map(commMsgView);
    const cm = db.conversation_members.find((x) => x.conversationId === conv.id && x.userId === user.id);
    if (cm && msgs.length) {
      cm.lastReadAt = Date.now();
      db.save();
    } else if (cm && convUnread(conv.id, user.id) > 0) {
      cm.lastReadAt = Date.now();
      db.save();
    }
    return { body: { conversation: convView(conv, user.id), messages: msgs } };
  });

  route('POST', '/api/community/conversations/:id/messages', ({ user, params, body }) => {
    need(user);
    const conv = findConv(params.id, user);
    const text = str(body.text, 'Message', { max: 1500 });
    const now = Date.now();
    const msg = { id: id(), conversationId: conv.id, senderId: user.id, from: user.id, text, at: now };
    db.messages.push(msg);
    conv.updatedAt = now;
    const cm = db.conversation_members.find((x) => x.conversationId === conv.id && x.userId === user.id);
    if (cm) cm.lastReadAt = now;
    db.save();
    return { status: 201, body: commMsgView(msg) };
  });

  route('GET', '/api/community/groups', ({ user, query }) => {
    const q = query.get('q') || '';
    const district = query.get('district') || '';
    const subDistrict = query.get('subDistrict') || '';
    const list_ = db.groups
      .filter((g) => (!district || g.district === 'ALL' || fold(g.district) === fold(district)))
      .filter((g) => (!subDistrict || !g.subDistrict || fold(g.subDistrict) === fold(subDistrict)))
      .filter((g) => matches(q, g.name, g.description || '', g.cropFocus || '', g.district || '', g.subDistrict || ''))
      .map((g) => groupView(g, user?.id))
      .sort((a, b) => ((b.isMember ? 1 : 0) - (a.isMember ? 1 : 0)) || ((b.updatedAt || 0) - (a.updatedAt || 0)));
    return { body: list_ };
  });

  route('GET', '/api/community/groups/:id', ({ user, params }) => {
    const g = findGroup(params.id);
    return { body: groupView(g, user?.id, { withMembers: true }) };
  });

  route('POST', '/api/community/groups', ({ user, body }) => {
    need(user);
    const name = str(body.name, 'Group name', { max: 80 });
    const description = str(body.description, 'Description', { max: 300, required: false });
    const cropFocus = str(body.cropFocus, 'Crop focus', { max: 40, required: false });
    const district = str(body.district || 'ALL', 'District', { max: 60 });
    const subDistrict = str(body.subDistrict, 'Sub-District', { max: 80, required: false });
    const rawMembers = Array.isArray(body.memberIds) ? body.memberIds : [];
    const now = Date.now();
    const g = { id: id(), name, description, cropFocus, district, subDistrict, createdBy: user.id, createdAt: now, updatedAt: now };
    db.groups.push(g);
    const added = new Set([user.id]);
    db.group_members.push({ groupId: g.id, userId: user.id, role: 'admin', lastReadAt: now, joinedAt: now });
    for (const uid of rawMembers) {
      if (!uid || added.has(uid) || !userById(uid)) continue;
      added.add(uid);
      db.group_members.push({ groupId: g.id, userId: uid, role: 'member', lastReadAt: 0, joinedAt: now });
    }
    db.messages.push({
      id: id(),
      groupId: g.id,
      senderId: null,
      text: `${user.name} created "${name}"`,
      system: true,
      at: now,
    });
    db.save();
    return { status: 201, body: groupView(g, user.id, { withMembers: true }) };
  });

  route('GET', '/api/community/groups/:id/messages', ({ user, params, query }) => {
    const g = findGroup(params.id);
    const after = Number(query.get('after')) || 0;
    const msgs = db.messages.filter((m) => m.groupId === g.id && m.at > after).sort((a, b) => a.at - b.at).map(commMsgView);
    if (user) {
      const gm = db.group_members.find((x) => x.groupId === g.id && x.userId === user.id);
      if (gm && (msgs.length || groupUnread(g.id, user.id) > 0)) {
        gm.lastReadAt = Date.now();
        db.save();
      }
    }
    return { body: { group: groupView(g, user?.id, { withMembers: true }), messages: msgs } };
  });

  route('POST', '/api/community/groups/:id/messages', ({ user, params, body }) => {
    need(user);
    const g = findGroup(params.id);
    const text = str(body.text, 'Message', { max: 1500 });
    const now = Date.now();
    let gm = db.group_members.find((x) => x.groupId === g.id && x.userId === user.id);
    if (!gm) {
      gm = { groupId: g.id, userId: user.id, role: 'member', lastReadAt: now, joinedAt: now };
      db.group_members.push(gm);
    }
    const msg = { id: id(), groupId: g.id, senderId: user.id, from: user.id, text, at: now };
    db.messages.push(msg);
    g.updatedAt = now;
    gm.lastReadAt = now;
    db.save();
    return { status: 201, body: commMsgView(msg) };
  });

  route('POST', '/api/community/groups/:id/members', ({ user, params, body }) => {
    need(user);
    const g = findGroup(params.id);
    const targetId = body.userId ? str(body.userId, 'Member') : user.id;
    const target = userById(targetId);
    if (!target) throw new HttpError(404, 'Member not found');
    const existing = db.group_members.find((x) => x.groupId === g.id && x.userId === targetId);
    if (!existing) {
      const now = Date.now();
      db.group_members.push({ groupId: g.id, userId: targetId, role: 'member', lastReadAt: 0, joinedAt: now });
      db.messages.push({
        id: id(),
        groupId: g.id,
        senderId: null,
        text: targetId === user.id ? `${user.name} joined the group` : `${user.name} added ${target.name}`,
        system: true,
        at: now,
      });
      g.updatedAt = now;
      db.save();
    }
    return { status: existing ? 200 : 201, body: groupView(g, user.id, { withMembers: true }) };
  });

  route('DELETE', '/api/community/groups/:id/members/:userId', ({ user, params }) => {
    need(user);
    const g = findGroup(params.id);
    const targetId = params.userId;
    const meMem = db.group_members.find((x) => x.groupId === g.id && x.userId === user.id);
    if (targetId !== user.id && meMem?.role !== 'admin' && user.role !== 'officer') {
      throw new HttpError(403, 'Only group admins or officers can remove other members');
    }
    const idx = db.group_members.findIndex((x) => x.groupId === g.id && x.userId === targetId);
    if (idx === -1) throw new HttpError(404, 'Member not in group');
    const target = userById(targetId);
    db.group_members.splice(idx, 1);
    const now = Date.now();
    db.messages.push({
      id: id(),
      groupId: g.id,
      senderId: null,
      text: targetId === user.id ? `${user.name} left the group` : `${target?.name || 'Member'} was removed`,
      system: true,
      at: now,
    });
    g.updatedAt = now;
    db.save();
    return { body: groupView(g, user.id, { withMembers: true }) };
  });

  // ---------- mentorship ----------
  function mentorView(u, viewer) {
    const m = u.mentor || {};
    const active = activeMentees(u.id), capacity = m.capacity || 3;
    const mine = viewer && db.threads.find((t) => t.kind === 'mentorship' && t.ownerId === u.id && t.requesterId === viewer.id && ['pending', 'active'].includes(t.status));
    return { ...card(u), bio: u.bio || '', open: Boolean(m.open), topics: m.topics || [], note: m.note || '', capacity, active, slots: Math.max(0, capacity - active),
      request: mine ? { threadId: mine.id, status: mine.status } : null };
  }

  route('GET', '/api/mentors', ({ user, query }) => {
    const q = query.get('q'), district = query.get('district'), subDistrict = query.get('subDistrict');
    const list_ = db.users
      .filter((u) => isMentorEligible(u) && u.mentor?.open && (!user || u.id !== user.id))
      .filter((u) => (!district || fold(u.district) === fold(district)) && (!subDistrict || fold(u.subDistrict || '') === fold(subDistrict)))
      .filter((u) => matches(q, u.name, u.district, u.subDistrict || '', u.crops || [], u.mentor.topics || [], u.mentor.note || ''))
      .map((u) => mentorView(u, user))
      .sort((a, b) => (b.slots > 0) - (a.slots > 0) || (b.yearsFarming || 0) - (a.yearsFarming || 0));
    return { body: list_ };
  });

  route('GET', '/api/mentors/me', ({ user }) => {
    need(user, 'user', 'farmer', 'mentor');
    return { body: { ...mentorView(user, null), eligible: isMentorEligible(user), veteranYears: VETERAN_YEARS } };
  });

  route('PUT', '/api/mentors/me', ({ user, body }) => {
    need(user, 'user', 'farmer', 'mentor');
    const open = Boolean(body.open);
    if (open && !isMentorEligible(user)) throw new HttpError(403, `Mentors need at least ${VETERAN_YEARS} years of farming. Add your experience to your profile first.`);
    user.mentor = {
      open,
      topics: list(body.topics, 'Topics', { maxItems: 10 }),
      note: str(body.note, 'Note', { max: 300, required: false }),
      capacity: body.capacity === undefined ? (user.mentor?.capacity || 3) : Math.min(num(body.capacity, 'Mentee slots', { min: 1, integer: true }), 10),
      updatedAt: Date.now(),
    };
    db.save();
    return { body: { ...mentorView(user, null), eligible: isMentorEligible(user), veteranYears: VETERAN_YEARS } };
  });

  route('POST', '/api/mentors/:id/request', ({ user, params, body }) => {
    need(user, 'user', 'farmer');
    const mentor = userById(params.id);
    if (!mentor || !isMentorEligible(mentor) || !mentor.mentor?.open) throw new HttpError(404, 'This mentor is not taking requests right now');
    if (mentor.id === user.id) throw new HttpError(400, 'You cannot mentor yourself');
    if (openThread('mentorship', mentor.id, user.id, mentor.id)) throw new HttpError(409, 'You already have a request with this mentor');
    if (activeMentees(mentor.id) >= (mentor.mentor.capacity || 3)) throw new HttpError(409, 'This mentor has no free slots right now');
    const t = startThread('mentorship', mentor.id, user, mentor.id, str(body.message, 'Message', { max: 1000 }));
    return { status: 201, body: threadView(t, user.id) };
  });

  // ---------- seed exchange ----------
  const seedView = (s, viewer) => {
    const reqs = db.threads.filter((t) => t.kind === 'seed' && t.refId === s.id);
    const mine = viewer && reqs.find((t) => t.requesterId === viewer.id && ['pending', 'active'].includes(t.status));
    const isOwner = Boolean(viewer && viewer.id === s.ownerId);
    return {
      id: s.id, crop: s.crop, variety: s.variety, quantity: s.quantity, mode: s.mode, wants: s.wants, description: s.description,
      harvestDate: s.harvestDate || '', district: s.district, status: s.status, createdAt: s.createdAt, owner: card(userById(s.ownerId)), mine: isOwner,
      pendingRequests: isOwner ? reqs.filter((t) => t.status === 'pending').length : undefined,
      request: mine ? { threadId: mine.id, status: mine.status } : null,
    };
  };
  const findSeed = (sid) => {
    const s = db.seeds.find((x) => x.id === sid);
    if (!s) throw new HttpError(404, 'Seed listing not found');
    return s;
  };

  route('GET', '/api/seeds', ({ user, query }) => {
    const mode = query.get('mode'), q = query.get('q'), owner = query.get('owner');
    const out = db.seeds
      .filter((s) => (owner ? s.ownerId === owner && (s.status === 'open' || (user && user.id === owner)) : s.status === 'open'))
      .filter((s) => !mode || s.mode === mode)
      .filter((s) => matches(q, s.crop, s.variety, s.description, s.wants, s.district, (userById(s.ownerId) || {}).name || ''))
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((s) => seedView(s, user));
    return { body: out };
  });

  route('POST', '/api/seeds', ({ user, body }) => {
    need(user, 'user', 'farmer');
    const mode = str(body.mode || 'give', 'Exchange type');
    if (!SEED_MODES.includes(mode)) throw new HttpError(400, 'Choose give away or swap');
    const s = {
      id: id(), ownerId: user.id, crop: str(body.crop, 'Crop', { max: 60 }), variety: str(body.variety, 'Variety', { max: 80, required: false }),
      quantity: str(body.quantity, 'Quantity', { max: 40 }), mode, wants: str(body.wants, 'What you want in exchange', { max: 160, required: mode === 'swap' }),
      description: str(body.description, 'Description', { max: 600, required: false }), harvestDate: harvestDate(body.harvestDate),
      district: user.district, status: 'open', createdAt: Date.now(),
    };
    db.seeds.push(s);
    db.save();
    return { status: 201, body: seedView(s, user) };
  });

  route('PATCH', '/api/seeds/:id', ({ user, params, body }) => {
    need(user, 'user', 'farmer');
    const s = findSeed(params.id);
    if (s.ownerId !== user.id) throw new HttpError(403, 'You can only change your own listings');
    if (body.status !== undefined) {
      if (!['open', 'closed'].includes(body.status)) throw new HttpError(400, 'Unknown status');
      s.status = body.status;
    }
    if (body.harvestDate !== undefined) s.harvestDate = harvestDate(body.harvestDate);
    db.save();
    return { body: seedView(s, user) };
  });

  route('POST', '/api/seeds/:id/request', ({ user, params, body }) => {
    need(user, 'user', 'farmer');
    const s = findSeed(params.id);
    if (s.ownerId === user.id) throw new HttpError(400, 'This is your own listing');
    if (s.status !== 'open') throw new HttpError(409, 'This listing is closed');
    if (openThread('seed', s.id, user.id, s.ownerId)) throw new HttpError(409, 'You already requested these seeds');
    const offer = str(body.offer, 'Your offer', { max: 160, required: s.mode === 'swap' });
    const t = startThread('seed', s.id, user, s.ownerId, str(body.message, 'Message', { max: 1000 }), offer);
    return { status: 201, body: threadView(t, user.id) };
  });

  // ---------- forum Q&A & local discussions ----------
  const replyView = (r, viewer, topic) => ({
    id: r.id, text: r.text, createdAt: r.createdAt, author: card(userById(r.authorId)),
    canDelete: Boolean(viewer && (viewer.id === r.authorId || viewer.id === topic.authorId || viewer.role === 'officer')),
  });
  const topicView = (t, viewer, { withReplies = false } = {}) => ({
    id: t.id, channel: t.channel, title: t.title, body: t.body, tags: t.tags || [],
    district: t.district, subDistrict: t.subDistrict || '', resolved: Boolean(t.resolved),
    createdAt: t.createdAt, updatedAt: t.updatedAt || t.createdAt, author: card(userById(t.authorId)),
    replyCount: t.replies.length,
    replies: (withReplies ? t.replies : t.replies.slice(-2)).map((r) => replyView(r, viewer, t)),
    canManage: Boolean(viewer && (viewer.id === t.authorId || viewer.role === 'officer' || viewer.role === 'mentor')),
  });
  const findTopic = (tid) => {
    const t = db.topics.find((x) => x.id === tid);
    if (!t) throw new HttpError(404, 'Discussion not found');
    return t;
  };

  route('GET', '/api/forum', ({ user, query }) => {
    const channel = query.get('channel'), district = query.get('district'), subDistrict = query.get('subDistrict'), q = query.get('q');
    const out = db.topics
      .filter((t) => !channel || t.channel === channel)
      .filter((t) => !district || fold(t.district) === fold(district))
      .filter((t) => !subDistrict || fold(t.subDistrict || '') === fold(subDistrict))
      .filter((t) => matches(q, t.title, t.body, t.district, t.subDistrict || '', t.tags || [], (userById(t.authorId) || {}).name || ''))
      .sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt))
      .map((t) => topicView(t, user));
    return { body: out };
  });

  route('GET', '/api/forum/:id', ({ user, params }) => ({ body: topicView(findTopic(params.id), user, { withReplies: true }) }));

  route('POST', '/api/forum', ({ user, body }) => {
    need(user);
    const channel = str(body.channel || 'general', 'Channel');
    if (!FORUM_CHANNELS.includes(channel)) throw new HttpError(400, 'Unknown channel');
    const t = {
      id: id(), authorId: user.id, channel,
      title: str(body.title, 'Question / topic', { max: 140 }),
      body: str(body.body, 'Details', { max: 3000 }),
      tags: list(body.tags, 'Tags', { maxItems: 6, max: 30 }),
      district: str(body.district || user.district, 'District', { max: 60 }),
      subDistrict: str(body.subDistrict ?? user.subDistrict ?? '', 'Sub-District', { max: 80, required: false }),
      resolved: false, replies: [], createdAt: Date.now(), updatedAt: Date.now(),
    };
    db.topics.push(t);
    db.save();
    return { status: 201, body: topicView(t, user, { withReplies: true }) };
  });

  route('POST', '/api/forum/:id/replies', ({ user, params, body }) => {
    need(user);
    const t = findTopic(params.id);
    const r = { id: id(), authorId: user.id, text: str(body.text, 'Reply', { max: 1500 }), createdAt: Date.now() };
    t.replies.push(r);
    t.updatedAt = r.createdAt;
    db.save();
    return { status: 201, body: replyView(r, user, t) };
  });

  route('POST', '/api/forum/:id/resolve', ({ user, params }) => {
    need(user);
    const t = findTopic(params.id);
    if (t.authorId !== user.id && !['officer', 'mentor'].includes(user.role)) throw new HttpError(403, 'Not allowed');
    t.resolved = !t.resolved;
    db.save();
    return { body: topicView(t, user, { withReplies: true }) };
  });

  route('DELETE', '/api/forum/:id', ({ user, params }) => {
    need(user);
    const t = findTopic(params.id);
    if (t.authorId !== user.id && user.role !== 'officer') throw new HttpError(403, 'You can only delete your own topic');
    db.topics.splice(db.topics.indexOf(t), 1);
    db.save();
    return { body: { ok: true } };
  });

  // ---------- agricultural work & labor supply ----------
  const canManageWork = (w, u) => Boolean(u && (w.ownerId === u.id || u.role === 'admin'));
  const workView = (w, viewer) => ({
    ...w,
    panchayath: w.panchayath || w.subDistrict || '',
    owner: card(userById(w.ownerId)),
    isOwner: Boolean(viewer && viewer.id === w.ownerId),
    mine: canManageWork(w, viewer),
  });

  route('GET', '/api/work', ({ user, query }) => {
    const district = query.get('district') || '';
    const subDistrict = query.get('panchayath') || query.get('subDistrict') || '';
    const skillType = query.get('service') || query.get('skillType') || '';
    const q = query.get('q') || '';
    const owner = query.get('owner') || '';
    const includeMine = query.get('includeMine') === '1';
    const out = db.workers
      .filter((w) => {
        if (owner) return w.ownerId === owner;
        if (w.status === 'open') return true;
        if (includeMine && user && (w.ownerId === user.id || user.role === 'admin')) return true;
        return false;
      })
      .filter((w) => !district || fold(w.district) === fold(district))
      .filter((w) => !subDistrict || fold(w.panchayath || w.subDistrict || '') === fold(subDistrict))
      .filter((w) => !skillType || w.skillType === skillType)
      .filter((w) => matches(q, w.title, w.skillType, w.district, w.panchayath || w.subDistrict || '', w.place || '', w.notes || '', (userById(w.ownerId) || {}).name || ''))
      .sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt))
      .map((w) => workView(w, user));
    return { body: out };
  });

  route('POST', '/api/work', ({ user, body }) => {
    need(user, 'user', 'farmer', 'vendor', 'mentor', 'officer', 'admin');
    const skillType = str(body.service || body.skillType || 'General Farm Labor', 'Skill type');
    if (!WORK_SKILLS.includes(skillType)) throw new HttpError(400, 'Unknown work category');
    const sd = str(body.panchayath ?? body.subDistrict ?? user.panchayath ?? user.subDistrict ?? '', 'Sub-District / Panchayath', { max: 80, required: false });
    const now = Date.now();
    const w = {
      id: id(), ownerId: user.id,
      title: str(body.title, 'Service / Crew title', { max: 100 }),
      title_ml: str(body.title_ml || '', 'Malayalam title', { max: 150, required: false }),
      skillType,
      workersCount: num(body.workersCount || 1, 'Team size', { min: 1, integer: true }),
      rate: num(body.rate, 'Rate', { min: 1 }),
      rateUnit: str(body.rateUnit || 'day', 'Rate unit', { max: 20 }),
      district: str(body.district || user.district, 'District', { max: 60 }),
      subDistrict: sd,
      panchayath: sd,
      place: str(body.place ?? user.place ?? '', 'Place', { max: 100, required: false }),
      phone: str(body.phone, 'Contact phone', { max: 20 }),
      notes: str(body.notes ?? body.description ?? '', 'Notes', { max: 400, required: false }),
      notes_ml: str(body.notes_ml ?? body.description_ml ?? '', 'Malayalam notes', { max: 600, required: false }),
      status: body.status === 'closed' ? 'closed' : 'open',
      createdAt: now,
      updatedAt: now,
    };
    db.workers.push(w);
    db.save();
    return { status: 201, body: workView(w, user) };
  });

  const updateWorkHandler = ({ user, params, body }) => {
    need(user);
    const w = db.workers.find((x) => x.id === params.id);
    if (!w) throw new HttpError(404, 'Work listing not found');
    if (!canManageWork(w, user)) throw new HttpError(403, 'Only the post owner or an admin can edit this listing');
    if (body.title !== undefined) w.title = str(body.title, 'Service / Crew title', { max: 100 });
    if (body.title_ml !== undefined) w.title_ml = str(body.title_ml, 'Malayalam title', { max: 150, required: false });
    if (body.service !== undefined || body.skillType !== undefined) {
      const skillType = str(body.service ?? body.skillType, 'Skill type');
      if (!WORK_SKILLS.includes(skillType)) throw new HttpError(400, 'Unknown work category');
      w.skillType = skillType;
    }
    if (body.workersCount !== undefined) w.workersCount = num(body.workersCount, 'Team size', { min: 1, integer: true });
    if (body.rate !== undefined) w.rate = num(body.rate, 'Rate', { min: 1 });
    if (body.rateUnit !== undefined) w.rateUnit = str(body.rateUnit, 'Rate unit', { max: 20 });
    if (body.district !== undefined) w.district = str(body.district, 'District', { max: 60 });
    if (body.panchayath !== undefined || body.subDistrict !== undefined) {
      const sd = str(body.panchayath ?? body.subDistrict ?? '', 'Sub-District / Panchayath', { max: 80, required: false });
      w.subDistrict = sd;
      w.panchayath = sd;
    }
    if (body.place !== undefined) w.place = str(body.place, 'Place', { max: 100, required: false });
    if (body.phone !== undefined) w.phone = str(body.phone, 'Contact phone', { max: 20 });
    if (body.notes !== undefined || body.description !== undefined) w.notes = str(body.notes ?? body.description ?? '', 'Notes', { max: 400, required: false });
    if (body.notes_ml !== undefined || body.description_ml !== undefined) w.notes_ml = str(body.notes_ml ?? body.description_ml ?? '', 'Malayalam notes', { max: 600, required: false });
    if (body.status !== undefined) {
      if (!['open', 'closed'].includes(body.status)) throw new HttpError(400, 'Status must be open or closed');
      w.status = body.status;
    }
    w.updatedAt = Date.now();
    db.save();
    return { body: workView(w, user) };
  };
  route('PUT', '/api/work/:id', updateWorkHandler);
  route('PATCH', '/api/work/:id', updateWorkHandler);

  route('DELETE', '/api/work/:id', ({ user, params }) => {
    need(user);
    const idx = db.workers.findIndex((x) => x.id === params.id);
    if (idx === -1) throw new HttpError(404, 'Work listing not found');
    if (!canManageWork(db.workers[idx], user)) throw new HttpError(403, 'Only the post owner or an admin can delete this listing');
    db.workers.splice(idx, 1);
    db.save();
    return { body: { ok: true } };
  });

  const listPostsView = (viewer, query) => {
    const type = query?.get?.('type'), district = query?.get?.('district'), subDistrict = query?.get?.('subDistrict'), q = query?.get?.('q');
    return db.posts
      .filter((p) => !type || p.type === type)
      .filter((p) => {
        const a = userById(p.authorId) || {};
        if (district && fold(a.district || '') !== fold(district) && fold(p.district || '') !== fold(district)) return false;
        if (subDistrict && fold(a.subDistrict || '') !== fold(subDistrict)) return false;
        return matches(q, p.text, p.text_ml || '', a.name || '', a.district || '', a.subDistrict || '', p.tags || []);
      })
      .map((p) => postView(p, viewer));
  };

  return { handleUpload, handleVideoUpload, serveUpload, takePhotos, card, isVeteran, isMentorEligible, applyProfile, listPostsView };
}

module.exports = { registerCommunity, fold, matches, sniffImage, sniffMedia, parseYouTubeId, VETERAN_YEARS };
