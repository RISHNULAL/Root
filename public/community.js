'use strict';
// root community: feeds, forum Q&A, mentorship, seed exchange, directory, and messages.
// Loaded before app.js; uses its helpers ($, esc, api, icon, ml, ...) at call time.

const POST_TYPES = {
  official: ['Krishi Bhavan', 'badge-official', 'office'],
  update: ['Update', 'blue', 'update'],
  seed: ['Seed poster', 'amber', 'seed'],
  method: ['Method', '', 'sliders'],
};
const ROLE_LABEL = { farmer: 'Farmer', consumer: 'Buyer', officer: 'Krishi Bhavan', mentor: 'Expert / Mentor', vendor: 'Seed & Agri Vendor' };
const THREAD_STATUS = { pending: ['Pending', 'amber'], active: ['Active', ''], declined: ['Declined', 'grey'], cancelled: ['Cancelled', 'grey'], ended: ['Ended', 'grey'] };

const avatar = (u, size = '') => `<span class="av ${size}" aria-hidden="true"${ml(u.name)}>${esc(initial(u.name))}</span>`;
function veteranBadge(u, full = false) {
  const title = `Veteran farmer${u.yearsFarming ? ` · ${u.yearsFarming} years` : ''}`;
  return full ? `<span class="vet">${icon('award')}Veteran farmer</span>` : `<span class="vet-i" title="${title}" aria-label="${title}">${icon('award')}</span>`;
}
function roleBadge(u) {
  if (u.role === 'officer') return '<span class="tag badge-official">Krishi Bhavan</span>';
  if (u.role === 'mentor') return '<span class="tag badge-expert">Expert</span>';
  if (u.role === 'vendor') return '<span class="tag amber">Seed & Agri Vendor</span>';
  return '';
}
const nameLine = (u) => `<a class="who" href="#/farmer/${esc(u.id)}" data-close${ml(u.name)}>${esc(u.name)}</a>${u.veteran ? veteranBadge(u) : ''}`;
const isFarmer = () => state.user?.role === 'farmer';
const canPostFeed = () => ['farmer', 'officer', 'mentor', 'vendor'].includes(state.user?.role);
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

function photoPicker(root, { max, allowVideo = false }) {
  const items = [];
  let videoFile = null;
  const input = root.querySelector('input[type=file].img-in');
  const vinput = root.querySelector('input[type=file].vid-in');
  const grid = root.querySelector('.previews');
  const vwrap = root.querySelector('.vid-preview');
  const render = () => {
    grid.innerHTML = items.map((it, i) => `<div class="pv"><img src="${it.url}" alt=""><button type="button" class="pv-x" data-i="${i}" aria-label="Remove photo">${icon('x')}</button></div>`).join('');
    root.querySelector('.pick').hidden = items.length >= max;
    if (vwrap) {
      vwrap.innerHTML = videoFile ? `<div class="row spread card" style="padding:.5rem .75rem"><span class="small">${icon('video')} ${esc(videoFile.name)}</span><button type="button" class="link small" id="rm-vid">Remove</button></div>` : '';
    }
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
  if (allowVideo && vinput) {
    vinput.addEventListener('change', () => {
      const f = vinput.files[0];
      vinput.value = '';
      if (!f) return;
      if (f.size > 8 * 1024 * 1024) return toast('Video must be under 8 MB', true);
      if (!['video/mp4', 'video/webm'].includes(f.type)) return toast('Only MP4 or WebM videos are supported', true);
      videoFile = f;
      render();
    });
    vwrap.addEventListener('click', (e) => { if (e.target.closest('#rm-vid')) { videoFile = null; render(); } });
  }
  grid.addEventListener('click', (e) => {
    const b = e.target.closest('[data-i]'); if (!b) return;
    URL.revokeObjectURL(items[b.dataset.i].url);
    items.splice(Number(b.dataset.i), 1);
    render();
  });
  return {
    count: () => items.length + (videoFile ? 1 : 0),
    upload: async () => ({
      photos: await Promise.all(items.map((it) => uploadMedia(it.blob, 'image/jpeg'))),
      video: videoFile ? await uploadMedia(videoFile, videoFile.type || 'video/mp4') : null,
    }),
  };
}

const pickerHtml = (max, label = 'Add photos', allowVideo = false) => `<div class="picker"><div class="previews"></div><div class="vid-preview"></div>
  <div class="row"><label class="btn secondary small pick">${icon('image')}${label}<input type="file" class="img-in" accept="image/*" ${max > 1 ? 'multiple' : ''} hidden></label>
  ${allowVideo ? `<label class="btn secondary small">${icon('video')}Add video<input type="file" class="vid-in" accept="video/mp4,video/webm" hidden></label>` : ''}</div></div>`;

// ---------------- feed ----------------
function postCard(p) {
  const [label, color, ico] = POST_TYPES[p.type] || POST_TYPES.update;
  const isOfficial = p.type === 'official' || p.author.role === 'officer';
  const photos = p.photos.length ? `<div class="gallery" data-post="${p.id}">
      <div class="slides">${p.photos.map((src, i) => `<img src="${esc(src)}" alt="Photo ${i + 1} from ${esc(p.author.name)}" loading="lazy" decoding="async">`).join('')}</div>
      ${p.photos.length > 1 ? `<div class="dots">${p.photos.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : ''}
      <span class="burst" aria-hidden="true">${icon('heart')}</span></div>` : '';
  const video = p.video ? `<video class="post-video" src="${esc(p.video)}" controls playsinline preload="metadata"></video>` : '';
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
    ${p.text ? `<p class="caption clamp"${ml(p.text)}><a class="who" href="#/farmer/${esc(p.author.id)}"${ml(p.author.name)}>${esc(p.author.name)}</a> ${esc(p.text)}</p><button class="more" hidden>more</button>` : ''}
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
    container.querySelectorAll(`[data-like="${id}"]`).forEach((b) => { b.classList.toggle('on', r.liked); b.setAttribute('aria-pressed', r.liked); b.classList.remove('pop'); void b.offsetWidth; if (r.liked) b.classList.add('pop'); });
    container.querySelectorAll(`[data-likes="${id}"]`).forEach((s) => { s.innerHTML = r.likes ? `<b>${r.likes}</b> like${r.likes === 1 ? '' : 's'}` : ''; });
  };
  const toggleSave = async (id) => {
    if (!state.user) { toast('Sign in to save posts'); return; }
    const p = byId(id); if (!p) return;
    const r = await api(`/posts/${id}/bookmark`, { method: 'POST', body: {} });
    p.bookmarked = r.bookmarked;
    container.querySelectorAll(`[data-save="${id}"]`).forEach((b) => { b.classList.toggle('on', r.bookmarked); b.setAttribute('aria-pressed', r.bookmarked); });
    toast(r.bookmarked ? 'Post saved' : 'Removed from saved');
  };
  const sharePost = async (id) => {
    const url = `${location.origin}/#/feeds/${id}`;
    if (navigator.share) { try { await navigator.share({ title: 'root update', url }); return; } catch { /* fallback */ } }
    try { await navigator.clipboard.writeText(url); toast('Link copied'); } catch { toast(url); }
  };
  container.addEventListener('click', async (e) => {
    const t = e.target;
    try {
      const like = t.closest('[data-like]'); if (like) return await setLike(like.dataset.like);
      const save = t.closest('[data-save]'); if (save) return await toggleSave(save.dataset.save);
      const sh = t.closest('[data-share]'); if (sh) return await sharePost(sh.dataset.share);
      const cm = t.closest('[data-comments]'); if (cm) return await commentsSheet(cm.dataset.comments, (n) => { const p = byId(cm.dataset.comments); if (p) p.commentCount = n; });
      const tagBtn = t.closest('[data-tag]'); if (tagBtn && onTag) return onTag(tagBtn.dataset.tag);
      const del = t.closest('[data-del-post]');
      if (del && confirm('Delete this post?')) { await api(`/posts/${del.dataset.delPost}`, { method: 'DELETE' }); container.querySelector(`#post-${del.dataset.delPost}`)?.remove(); toast('Post deleted'); return; }
      const more = t.closest('.more');
      if (more) { more.previousElementSibling.classList.remove('clamp'); more.hidden = true; }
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

function composeSheet(onDone) {
  const officer = state.user?.role === 'officer';
  const types = officer ? POST_TYPES : { update: POST_TYPES.update, seed: POST_TYPES.seed, method: POST_TYPES.method };
  openModal(`<h2>New post</h2>
    <form class="form" id="postf">
      <div class="seg" role="radiogroup" aria-label="Post type">${Object.entries(types).map(([k, [l, , ico]], i) => `<label><input type="radio" name="type" value="${k}" ${(officer ? k === 'official' : i === 0) ? 'checked' : ''}><span>${icon(ico)}${l}</span></label>`).join('')}</div>
      <textarea name="text" maxlength="2200" placeholder="Share a crop update, seed poster, or method… · കൃഷിയിടത്തിലെ വിശേഷങ്ങൾ…" aria-label="Post text" style="min-height:110px"></textarea>
      <div><label for="ptags">Tags <span class="muted">(optional, comma separated)</span></label><input id="ptags" name="tags" placeholder="e.g. paddy, organic, subsidy"></div>
      ${officer ? '<label class="check"><input type="checkbox" name="pinned" checked> Pin official update to top of Feeds</label>' : ''}
      ${pickerHtml(4, 'Add photos', true)}
      <button class="btn block" type="submit">${icon('send')}Share post</button>
    </form>`);
  const f = $('#postf');
  const picker = photoPicker(f.querySelector('.picker'), { max: 4, allowVideo: true });
  const ta = f.text;
  ta.addEventListener('input', () => { if (ML_RE.test(ta.value)) ta.setAttribute('lang', 'ml'); else ta.removeAttribute('lang'); });
  onSubmit(f, async (d) => {
    if (!d.text.trim() && !picker.count()) throw new Error('Write something or add media');
    const btn = f.querySelector('[type=submit]');
    if (picker.count()) btn.lastChild.textContent = 'Uploading media…';
    try {
      const up = await picker.upload();
      await api('/posts', { method: 'POST', body: { type: d.type, text: d.text, tags: d.tags, pinned: Boolean(d.pinned), photos: up.photos, video: up.video } });
    } finally { btn.lastChild.textContent = 'Share post'; }
    closeModal(); toast('Posted to Feeds'); onDone?.();
  });
}

async function feedView(container, { author, postId } = {}) {
  if (postId) {
    const p = await api(`/posts/${encodeURIComponent(postId)}`);
    container.innerHTML = `<a class="btn secondary small" href="#/feeds">${icon('back')}All Feeds</a><div id="posts" class="feed section"></div>`;
    const list = container.querySelector('#posts');
    list.innerHTML = postCard(p);
    bindPosts(list, [p]);
    return;
  }
  let type = '', saved = false, tag = '', district = '', subDistrict = '', next = null, posts = [];
  if (!author) {
    const ds = state.meta.districts || [];
    const sds = state.meta.subDistricts || [];
    container.innerHTML = `
      ${canPostFeed() ? `<button class="card compose-prompt" id="compose">${avatar(state.user)}<span class="muted">${state.user.role === 'officer' ? 'Publish an official Krishi Bhavan update or poster…' : 'Share a crop update, seed poster, or method…'}</span>${icon('image')}</button>` : ''}
      <div class="section search">${icon('search')}<input id="fq" type="search" placeholder="Search feeds, crops, Krishi Bhavan notices…" aria-label="Search feeds"></div>
      <div class="filter-bar">
        <select id="fd" aria-label="Filter by district"><option value="">All districts</option>${ds.map((d) => `<option value="${esc(d)}">${esc(d)}</option>`).join('')}</select>
        <select id="fsd" aria-label="Filter by sub-district"><option value="">All sub-districts</option>${sds.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join('')}</select>
      </div>
      <div class="chips" id="ptype">
        <button data-t="" class="active">All</button>
        <button data-t="official">${icon('office')}Krishi Bhavan</button>
        <button data-t="update">Crop Updates</button>
        <button data-t="seed">Seed Posters</button>
        <button data-t="method">Methods</button>
        ${state.user ? `<button data-saved="1">${icon('bookmark')}Saved</button>` : ''}
      </div>
      <div id="active-tag" class="section" hidden></div>
      <div id="posts" class="feed section"></div><div id="more-wrap" class="more-wrap"></div>`;
  } else container.innerHTML = '<div id="posts" class="feed"></div><div id="more-wrap" class="more-wrap"></div>';

  const list = container.querySelector('#posts');
  const moreWrap = container.querySelector('#more-wrap');
  const tagBanner = container.querySelector('#active-tag');
  const load = async (reset) => {
    if (reset) { next = null; posts.length = 0; list.innerHTML = ''; }
    const q = container.querySelector('#fq')?.value || '';
    const params = new URLSearchParams({
      ...(type && { type }), ...(author && { author }), ...(saved && { saved: '1' }),
      ...(tag && { tag }), ...(district && { district }), ...(subDistrict && { subDistrict }),
      ...(q && { q }), ...(next && { before: next }), limit: 8,
    });
    const r = await api('/posts?' + params);
    posts.push(...r.posts);
    next = r.next;
    list.insertAdjacentHTML('beforeend', r.posts.map(postCard).join(''));
    if (!posts.length) list.innerHTML = `<div class="empty card"><span class="big">${icon('feed')}</span>${saved ? 'No saved posts yet.' : author ? 'No posts yet.' : 'No posts match your filter yet.'}</div>`;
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
  container.querySelector('#compose')?.addEventListener('click', () => composeSheet(() => load(true)));
  let ft;
  container.querySelector('#fq')?.addEventListener('input', () => { clearTimeout(ft); ft = setTimeout(() => load(true), 250); });
  container.querySelector('#fd')?.addEventListener('change', (e) => { district = e.target.value; load(true); });
  container.querySelector('#fsd')?.addEventListener('change', (e) => { subDistrict = e.target.value; load(true); });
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
  const hasFarm = ['farmer', 'mentor', 'vendor'].includes(u.role);
  openModal(`<h2>Edit profile</h2>
    <form class="form" id="epf">
      <div><label for="ep-name">Name</label><input id="ep-name" name="name" required maxlength="80" value="${esc(u.name)}" autocomplete="name"></div>
      <div class="two">
        <div><label for="ep-d">District</label><input id="ep-d" name="district" required maxlength="60" value="${esc(u.district)}"></div>
        <div><label for="ep-sd">Sub-District / Panchayat</label><input id="ep-sd" name="subDistrict" maxlength="80" value="${esc(u.subDistrict || '')}"></div>
      </div>
      <div><label for="ep-pl">Place / Locality</label><input id="ep-pl" name="place" maxlength="100" value="${esc(u.place || '')}" placeholder="Exact village, junction, or ward"></div>
      ${hasFarm ? `<div><label for="ep-farm">${u.role === 'vendor' ? 'Store / Nursery name' : 'Farm name'}</label><input id="ep-farm" name="farmName" maxlength="80" value="${esc(u.farmName || '')}"></div>
      <div class="two"><div><label for="ep-y">Years experience</label><input id="ep-y" name="yearsFarming" type="number" inputmode="numeric" min="0" max="80" step="1" value="${u.yearsFarming ?? ''}"></div>
        <div><label for="ep-c">${u.role === 'vendor' ? 'Specialties' : 'Main crops'}</label><input id="ep-c" name="crops" value="${esc((u.crops || []).join(', '))}" placeholder="Paddy, banana"></div></div>
      <p class="muted small" style="margin:-.4rem 0 0">Farmers with 10+ years get a Veteran badge and can mentor.</p>
      <div><label for="ep-bio">About you</label><textarea id="ep-bio" name="bio" maxlength="400" style="min-height:80px" placeholder="What you grow or offer">${esc(u.bio || '')}</textarea></div>` : ''}
      <button class="btn block" type="submit">Save profile</button></form>`);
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

// ---------------- views ----------------
const communityViews = {
  async feeds(postId) {
    if (postId) return feedView(view, { postId });
    view.innerHTML = `
      <div class="page-head">
        <div><h1>Feeds</h1><p class="muted small">Official Krishi Bhavan updates, farmer harvests, and seed posters.</p></div>
      </div>
      <div id="feed-host"></div>`;
    await feedView($('#feed-host'));
  },

  async community(tab = 'forum') {
    const tabs = [['forum', 'Forum Q&A', 'forum'], ['mentors', 'Mentors', 'mentor'], ['seeds', 'Seed Exchange', 'seed'], ['directory', 'Nearby', 'users']];
    if (!tabs.some(([k]) => k === tab)) tab = 'forum';
    const badge = state.community.attention || 0;
    view.innerHTML = `<div class="page-head"><div><h1>Community &amp; Forum</h1><p class="muted small">Ask officers &amp; experts, find nearby farmers, and swap seeds.</p></div>
      ${isFarmer() ? `<a class="icon-btn boxed" href="#/messages" aria-label="Messages${badge ? `, ${badge} new` : ''}">${icon('message')}${badge ? `<span class="dot">${badge}</span>` : ''}</a>` : ''}</div>
      <nav class="segmented" aria-label="Community sections">${tabs.map(([k, l, ico]) => `<a href="#/community/${k}" class="${k === tab ? 'active' : ''}" ${k === tab ? 'aria-current="page"' : ''}>${icon(ico)}${l}</a>`).join('')}</nav>
      <div id="ctab" class="section"></div>`;
    const c = $('#ctab');
    if (tab === 'mentors') await mentorsView(c);
    else if (tab === 'seeds') await seedsView(c);
    else if (tab === 'directory') await directoryView(c);
    else await forumView(c);
  },

  async messages(id) {
    if (!state.user) return (location.hash = '#/login');
    if (!['farmer', 'mentor'].includes(state.user.role)) { view.innerHTML = '<div class="empty card">Messages are for farmer and mentor accounts.</div>'; return; }
    if (id) return threadView(id);
    const threads = await api('/threads');
    view.innerHTML = `<div class="page-head"><div><a class="btn secondary small" href="#/community">${icon('back')}Community</a><h1 class="section">Messages</h1>
      <p class="muted small">Mentorship and seed exchange conversations.</p></div></div>
      <div class="list">${threads.length ? threads.map(threadRow).join('') : `<div class="empty card"><span class="big">${icon('message')}</span>No conversations yet. Request a mentor or some seeds to start one.</div>`}</div>`;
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
      <div class="actions">${own ? `<button class="btn secondary small" id="editp">${icon('edit')}Edit profile</button>` : ''}
        ${!own && p.mentor && isFarmer() ? `<button class="btn small" id="reqm">${icon('mentor')}Request mentor</button>` : ''}</div></article>
      <nav class="segmented section" id="ptabs">${[['posts', 'Posts', 'image'], ['produce', 'Listings', 'market'], ['seeds', 'Seeds', 'seed']].map(([k, l, ico]) => `<button data-t="${k}" class="${k === tab ? 'active' : ''}">${icon(ico)}${l}</button>`).join('')}</nav>
      <div id="ptab" class="section"></div>`;
    $('#editp')?.addEventListener('click', () => editProfileSheet(() => route()));
    $('#reqm')?.addEventListener('click', async () => {
      const m = (await api('/mentors')).find((x) => x.id === p.id);
      if (!m) return toast('This mentor is not taking mentees right now', true);
      if (m.request) { location.hash = `#/messages/${m.request.threadId}`; return; }
      requestMentorSheet(m, (t) => { location.hash = `#/messages/${t.id}`; });
    });
    const show = async () => {
      const c = $('#ptab');
      if (tab === 'posts') await feedView(c, { author: p.id });
      else if (tab === 'seeds') await seedsView(c, { owner: p.id });
      else {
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
