'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { createApp } = require('../src/app');
const { fold, sniffImage } = require('../src/community');

const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 1)]);
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(50)]);

async function setup(t) {
  const { server } = createApp({ difficulty: 1, secret: 'test', officerCode: 'CODE', razorpay: null });
  await new Promise((r) => server.listen(0, r));
  t.after(() => server.close());
  const root = `http://127.0.0.1:${server.address().port}`;
  const call = async (p, { body, token, method = body ? 'POST' : 'GET' } = {}) => {
    const r = await fetch(root + '/api' + p, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
    return { status: r.status, body: await r.json() };
  };
  const upload = async (buf, token, type = 'image/jpeg') => {
    const r = await fetch(root + '/api/uploads', { method: 'POST', headers: { 'Content-Type': type, ...(token && { Authorization: `Bearer ${token}` }) }, body: buf });
    return { status: r.status, body: await r.json() };
  };
  const reg = async (b) => (await call('/register', { body: { password: 'secret1', district: 'Thrissur', ...b } })).body.token;
  return { root, call, upload, reg };
}

// Every public-facing JSON must be free of secrets and emails.
const assertNoLeaks = (label, data) => {
  const s = JSON.stringify(data);
  for (const bad of ['privateKey', 'password', 'PRIVATE KEY', '@x.in']) assert.ok(!s.includes(bad), `${label} leaks ${bad}`);
};

test('Malayalam folding and image sniffing helpers', () => {
  assert.strictEqual(fold('കൃഷി'), fold('കൃഷി'.normalize('NFD')));
  assert.strictEqual(fold('വയൽ'), fold('വയല്‍')); // atomic chillu vs. ZWJ spelling
  assert.strictEqual(fold('Matta RICE'), 'matta rice');
  assert.strictEqual(sniffImage(JPEG), 'jpg');
  assert.strictEqual(sniffImage(PNG), 'png');
  assert.strictEqual(sniffImage(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>')), null);
});

test('profiles: experience, veteran badge, Malayalam text, no private data', async (t) => {
  const { call, reg } = await setup(t);
  const vet = await reg({ role: 'farmer', name: 'രവി മേനോൻ', email: 'v@x.in', yearsFarming: 18, crops: 'Paddy, കുരുമുളക്, paddy' });
  const newbie = await reg({ role: 'farmer', name: 'Arjun', email: 'n@x.in', yearsFarming: 1 });
  const buyer = await reg({ role: 'consumer', name: 'B', email: 'b@x.in' });
  const me = (await call('/me', { token: vet })).body;
  assert.strictEqual(me.veteran, true);
  assert.deepStrictEqual(me.crops, ['Paddy', 'കുരുമുളക്']); // de-duplicated case-insensitively

  const prof = (await call(`/farmers/${me.id}`)).body;
  assert.strictEqual(prof.name, 'രവി മേനോൻ');
  assert.strictEqual(prof.yearsFarming, 18);
  assertNoLeaks('profile', prof);

  const nid = (await call('/me', { token: newbie })).body.id;
  assert.strictEqual((await call(`/farmers/${nid}`)).body.veteran, false);
  assert.strictEqual((await call(`/farmers/${(await call('/me', { token: buyer })).body.id}`)).status, 404);

  // NFD input is stored as NFC; length counts characters
  const upd = await call('/me/profile', { token: newbie, method: 'PATCH', body: { bio: 'നെൽകൃഷി'.normalize('NFD'), yearsFarming: 12, crops: ['Banana'] } });
  assert.strictEqual(upd.body.bio, 'നെൽകൃഷി'.normalize('NFC'));
  assert.strictEqual(upd.body.veteran, true);
  assert.strictEqual((await call('/me/profile', { token: newbie, method: 'PATCH', body: { bio: 'ക'.repeat(401) } })).status, 400);
  assert.strictEqual((await call('/me/profile', { token: newbie, method: 'PATCH', body: { yearsFarming: -2 } })).status, 400);
  assert.strictEqual((await call('/me/profile', { token: newbie, method: 'PATCH', body: { crops: Array.from({ length: 13 }, (_, i) => 'c' + i) } })).status, 400);
});

test('uploads: farmers only, real images only, single use', async (t) => {
  const { root, call, upload, reg } = await setup(t);
  const f = await reg({ role: 'farmer', name: 'F', email: 'f@x.in' });
  const g = await reg({ role: 'farmer', name: 'G', email: 'g@x.in' });
  const buyer = await reg({ role: 'consumer', name: 'B', email: 'b@x.in' });
  assert.strictEqual((await upload(JPEG)).status, 401);
  assert.strictEqual((await upload(JPEG, buyer)).status, 403);
  assert.strictEqual((await upload(Buffer.from('<svg onload=alert(1)>'), f, 'image/svg+xml')).status, 415);
  assert.strictEqual((await upload(Buffer.alloc(3 * 1024 * 1024, 0xff), f)).status, 413);
  const up = await upload(JPEG, f);
  assert.strictEqual(up.status, 201);
  assert.match(up.body.url, /^\/uploads\/[a-f0-9]{24}\.jpg$/);
  const img = await fetch(root + up.body.url);
  assert.strictEqual(img.headers.get('content-type'), 'image/jpeg');
  assert.strictEqual(img.headers.get('x-content-type-options'), 'nosniff');
  assert.ok(Buffer.from(await img.arrayBuffer()).equals(JPEG));
  assert.strictEqual((await fetch(root + '/uploads/../db.json')).status, 404);
  assert.strictEqual((await fetch(root + '/uploads/abc.svg')).status, 404);
  // someone else's upload, or reusing one, is refused
  assert.strictEqual((await call('/posts', { token: g, body: { text: 'x', photos: [up.body.url] } })).status, 400);
  assert.strictEqual((await call('/posts', { token: f, body: { text: 'x', photos: [up.body.url] } })).status, 201);
  assert.strictEqual((await call('/posts', { token: f, body: { text: 'y', photos: [up.body.url] } })).status, 400);
  assert.strictEqual((await call('/posts', { token: f, body: { text: 'z', photos: ['https://evil.example/x.jpg'] } })).status, 400);
});

test('feed: posting, likes, comments, deletion rights, Malayalam search', async (t) => {
  const { call, upload, reg } = await setup(t);
  const f = await reg({ role: 'farmer', name: 'Ravi', email: 'f@x.in', yearsFarming: 20 });
  const g = await reg({ role: 'farmer', name: 'Lakshmi', email: 'g@x.in' });
  const buyer = await reg({ role: 'consumer', name: 'Anu', email: 'b@x.in' });
  const officer = await reg({ role: 'officer', name: 'O', email: 'o@x.in', officerCode: 'CODE' });

  assert.strictEqual((await call('/posts', { token: buyer, body: { type: 'official', text: 'hi' } })).status, 403);
  const buyerPost = await call('/posts', { token: buyer, body: { text: 'Excited for local harvest!' } });
  assert.strictEqual(buyerPost.status, 201);
  await call(`/posts/${buyerPost.body.id}`, { token: buyer, method: 'DELETE' });
  assert.strictEqual((await call('/posts', { token: f, body: { type: 'ad', text: 'hi' } })).status, 400);
  assert.strictEqual((await call('/posts', { token: f, body: { text: '   ' } })).status, 400);
  const photo = (await upload(PNG, f)).body.url;
  const p1 = (await call('/posts', { token: f, body: { type: 'seed', text: 'ഉമ നെല്ല് വിത്ത് നല്ല വിളവ് തന്നു', photos: [photo] } })).body;
  assert.strictEqual(p1.author.veteran, true);
  assert.deepStrictEqual(p1.photos, [photo]);
  assertNoLeaks('post', p1);
  await call('/posts', { token: g, body: { type: 'method', text: 'Drip + mulch on long beans' } });

  // likes toggle and count once per user
  assert.deepStrictEqual((await call(`/posts/${p1.id}/like`, { token: g, body: {} })).body, { liked: true, likes: 1 });
  assert.deepStrictEqual((await call(`/posts/${p1.id}/like`, { token: g, body: { liked: true } })).body, { liked: true, likes: 1 });
  assert.deepStrictEqual((await call(`/posts/${p1.id}/like`, { token: buyer, body: {} })).body, { liked: true, likes: 2 });
  assert.deepStrictEqual((await call(`/posts/${p1.id}/like`, { token: g, body: {} })).body, { liked: false, likes: 1 });
  assert.strictEqual((await call(`/posts/${p1.id}/like`, { body: {} })).status, 401);

  // comments: anyone signed in; author, post owner or officer can delete
  const c1 = (await call(`/posts/${p1.id}/comments`, { token: buyer, body: { text: 'എത്ര കിലോ വിത്ത് വേണം?' } })).body;
  const c2 = (await call(`/posts/${p1.id}/comments`, { token: g, body: { text: 'Nice' } })).body;
  assert.strictEqual(c1.text, 'എത്ര കിലോ വിത്ത് വേണം?');
  assert.strictEqual((await call(`/posts/${p1.id}/comments`, { token: g, body: { text: '' } })).status, 400);
  assert.strictEqual((await call(`/posts/${p1.id}/comments/${c2.id}`, { token: buyer, method: 'DELETE' })).status, 403);
  assert.strictEqual((await call(`/posts/${p1.id}/comments/${c2.id}`, { token: f, method: 'DELETE' })).status, 200);
  const full = (await call(`/posts/${p1.id}`, { token: buyer })).body;
  assert.strictEqual(full.commentCount, 1);
  assert.strictEqual(full.liked, true);
  assert.strictEqual(full.comments[0].canDelete, true);
  assertNoLeaks('post detail', full);

  // feed listing, filters, Malayalam search (decomposed query, chillu variants)
  const feed = (await call('/posts', { token: g })).body;
  assert.strictEqual(feed.posts.length, 2);
  assert.strictEqual((await call('/posts?type=method')).body.posts.length, 1);
  assert.strictEqual((await call('/posts?q=' + encodeURIComponent('നെല്ല്'.normalize('NFD')))).body.posts.length, 1);
  assert.strictEqual((await call('/posts?limit=1')).body.next !== null, true);
  assertNoLeaks('feed', feed);

  // deletion rights
  assert.strictEqual((await call(`/posts/${p1.id}`, { token: g, method: 'DELETE' })).status, 403);
  assert.strictEqual((await call(`/posts/${p1.id}`, { token: officer, method: 'DELETE' })).status, 200);
  assert.strictEqual((await call(`/posts/${p1.id}`)).status, 404);
});

test('mentorship: eligibility, requests, capacity, private messaging', async (t) => {
  const { call, reg } = await setup(t);
  const mentor = await reg({ role: 'farmer', name: 'Thomas', email: 'm@x.in', yearsFarming: 30, crops: 'Pepper, Coffee' });
  const a = await reg({ role: 'farmer', name: 'Arjun', email: 'a@x.in', yearsFarming: 1 });
  const b = await reg({ role: 'farmer', name: 'Beena', email: 'bb@x.in', yearsFarming: 2 });
  const outsider = await reg({ role: 'farmer', name: 'Out', email: 'out@x.in' });
  const buyer = await reg({ role: 'consumer', name: 'Anu', email: 'b@x.in' });
  const mentorId = (await call('/me', { token: mentor })).body.id;

  assert.strictEqual((await call('/mentors/me', { token: a, method: 'PUT', body: { open: true } })).status, 403); // not a veteran
  const offer = await call('/mentors/me', { token: mentor, method: 'PUT', body: { open: true, topics: 'Pepper, കുരുമുളക് കൃഷി', capacity: 1, note: 'Ask me about pepper' } });
  assert.strictEqual(offer.body.open, true);
  const mentors = (await call('/mentors?q=' + encodeURIComponent('കുരുമുളക്'), { token: a })).body;
  assert.strictEqual(mentors.length, 1);
  assert.strictEqual(mentors[0].slots, 1);
  assertNoLeaks('mentors', mentors);
  assert.strictEqual((await call('/mentors', { token: mentor })).body.length, 0); // not listed to themselves

  assert.strictEqual((await call(`/mentors/${mentorId}/request`, { token: buyer, body: { message: 'hi' } })).status, 403);
  assert.strictEqual((await call(`/mentors/${mentorId}/request`, { token: mentor, body: { message: 'hi' } })).status, 400);
  const th = (await call(`/mentors/${mentorId}/request`, { token: a, body: { message: 'I am new to pepper. Can you guide me?' } })).body;
  assert.strictEqual(th.status, 'pending');
  assert.strictEqual((await call(`/mentors/${mentorId}/request`, { token: a, body: { message: 'again' } })).status, 409);
  const thB = (await call(`/mentors/${mentorId}/request`, { token: b, body: { message: 'Me too' } })).body;

  assert.deepStrictEqual((await call('/community/summary', { token: mentor })).body, { unread: 2, pending: 2, attention: 2 }); // two requests = two conversations needing attention
  assert.strictEqual((await call(`/threads/${th.id}/messages`, { token: a, body: { text: 'hello?' } })).status, 409); // not accepted yet
  assert.strictEqual((await call(`/threads/${th.id}/accept`, { token: a, body: {} })).status, 403); // requester cannot accept
  assert.strictEqual((await call(`/threads/${th.id}/accept`, { token: mentor, body: {} })).body.status, 'active');
  assert.strictEqual((await call(`/threads/${thB.id}/accept`, { token: mentor, body: {} })).status, 409); // capacity 1
  assert.strictEqual((await call(`/threads/${thB.id}/decline`, { token: mentor, body: {} })).body.status, 'declined');

  // messages both ways; only participants can read
  await call(`/threads/${th.id}/messages`, { token: mentor, body: { text: 'തീർച്ചയായും. എപ്പോഴാണ് നട്ടത്?' } });
  assert.strictEqual((await call('/community/summary', { token: a })).body.unread, 1);
  await call(`/threads/${th.id}/messages`, { token: a, body: { text: 'Last June' } });
  await call(`/threads/${th.id}/messages`, { token: mentor, body: { text: 'Good. Train the vines on the standards now.' } });
  assert.strictEqual((await call(`/threads/${th.id}`, { token: outsider })).status, 404);
  assert.strictEqual((await call(`/threads/${th.id}/messages`, { token: outsider, body: { text: 'x' } })).status, 404);
  assert.strictEqual((await call('/community/summary', { token: a })).body.unread, 1); // replying marks earlier messages read
  const full = (await call(`/threads/${th.id}`, { token: a })).body;
  assert.deepStrictEqual(full.messages.filter((m) => m.text).map((m) => m.text), ['I am new to pepper. Can you guide me?', 'തീർച്ചയായും. എപ്പോഴാണ് നട്ടത്?', 'Last June', 'Good. Train the vines on the standards now.']);
  assert.ok(full.messages.some((m) => m.event?.type === 'accepted'));
  assertNoLeaks('thread', full);
  assert.strictEqual((await call('/community/summary', { token: a })).body.unread, 0); // reading marks read
  const after = full.messages[full.messages.length - 1].at;
  assert.strictEqual((await call(`/threads/${th.id}?after=${after}`, { token: a })).body.messages.length, 0);

  assert.strictEqual((await call(`/farmers/${mentorId}`)).body.stats.mentees, 1);
  assert.strictEqual((await call(`/threads/${th.id}/end`, { token: a, body: {} })).body.status, 'ended');
  assert.strictEqual((await call(`/threads/${th.id}/messages`, { token: a, body: { text: 'x' } })).status, 409);

  // dropping below the veteran threshold closes the mentor offer
  await call('/me/profile', { token: mentor, method: 'PATCH', body: { yearsFarming: 3 } });
  assert.strictEqual((await call('/mentors', { token: a })).body.length, 0);
});

test('seed exchange: give and swap listings, requests, owner actions', async (t) => {
  const { call, upload, reg } = await setup(t);
  const owner = await reg({ role: 'farmer', name: 'Lakshmi', email: 'l@x.in', district: 'Alappuzha' });
  const r1 = await reg({ role: 'farmer', name: 'Arjun', email: 'a@x.in' });
  const r2 = await reg({ role: 'farmer', name: 'Beena', email: 'bb@x.in' });
  const buyer = await reg({ role: 'consumer', name: 'Anu', email: 'b@x.in' });

  assert.strictEqual((await call('/seeds', { token: buyer, body: { crop: 'x', quantity: '1 kg' } })).status, 403);
  assert.strictEqual((await call('/seeds', { token: owner, body: { crop: 'Okra', quantity: '200 g', mode: 'swap' } })).status, 400); // swap needs "wants"
  const photo = (await upload(JPEG, owner)).body.url;
  assert.strictEqual((await call('/seeds', { token: owner, body: { crop: 'x', quantity: '1 kg', harvestDate: '2026-13-01' } })).status, 400);
  const give = (await call('/seeds', { token: owner, body: { crop: 'നെല്ല്', variety: 'Uma', quantity: '5 kg', mode: 'give', description: 'Surplus from this season', harvestDate: '2026-10-30', photo } })).body;
  const swap = (await call('/seeds', { token: owner, body: { crop: 'Okra', variety: 'Arka Anamika', quantity: '200 g', mode: 'swap', wants: 'Any cowpea variety' } })).body;
  assert.strictEqual(give.district, 'Alappuzha');
  assert.strictEqual(give.harvestDate, '2026-10-30');
  assert.ok(!('photo' in give), 'seed listings no longer carry photos');
  assert.strictEqual(give.pendingRequests, 0);
  assertNoLeaks('seed', give);

  assert.strictEqual((await call('/seeds?mode=swap')).body.length, 1);
  assert.strictEqual((await call('/seeds?q=' + encodeURIComponent('നെല്ല്'))).body.length, 1);

  assert.strictEqual((await call(`/seeds/${give.id}/request`, { token: owner, body: { message: 'mine' } })).status, 400);
  assert.strictEqual((await call(`/seeds/${swap.id}/request`, { token: r1, body: { message: 'Swap?' } })).status, 400); // swap needs an offer
  const t1 = (await call(`/seeds/${give.id}/request`, { token: r1, body: { message: 'Could I have 1 kg?' } })).body;
  assert.strictEqual(t1.context.title, 'Seeds: നെല്ല് · Uma');
  assert.strictEqual((await call(`/seeds/${give.id}/request`, { token: r1, body: { message: 'again' } })).status, 409);
  const t2 = (await call(`/seeds/${swap.id}/request`, { token: r2, body: { message: 'Swap for cowpea?', offer: 'Kanakamani cowpea, 250 g' } })).body;
  assert.strictEqual(t2.offer, 'Kanakamani cowpea, 250 g');

  const mine = (await call(`/seeds?owner=${(await call('/me', { token: owner })).body.id}`, { token: owner })).body;
  assert.strictEqual(mine.find((s) => s.id === give.id).pendingRequests, 1);
  assert.strictEqual((await call('/seeds', { token: r1 })).body.find((s) => s.id === give.id).request.status, 'pending');

  assert.strictEqual((await call(`/threads/${t1.id}/accept`, { token: r1, body: {} })).status, 403);
  assert.strictEqual((await call(`/threads/${t1.id}/accept`, { token: owner, body: {} })).body.status, 'active');
  assert.strictEqual((await call(`/threads/${t1.id}/messages`, { token: r1, body: { text: 'Thanks! Pickup Saturday?' } })).status, 201);
  assert.strictEqual((await call(`/threads/${t2.id}/cancel`, { token: r2, body: {} })).body.status, 'cancelled');

  assert.strictEqual(swap.harvestDate, '');
  assert.strictEqual((await call(`/seeds/${swap.id}`, { token: owner, method: 'PATCH', body: { harvestDate: '2027-02-15' } })).body.harvestDate, '2027-02-15');
  assert.strictEqual((await call(`/seeds/${swap.id}`, { token: r1, method: 'PATCH', body: { harvestDate: '2027-02-16' } })).status, 403);
  assert.strictEqual((await call(`/seeds/${give.id}`, { token: r1, method: 'PATCH', body: { status: 'closed' } })).status, 403);
  assert.strictEqual((await call(`/seeds/${give.id}`, { token: owner, method: 'PATCH', body: { status: 'closed' } })).body.status, 'closed');
  assert.strictEqual((await call('/seeds')).body.length, 1);
  assert.strictEqual((await call(`/seeds/${give.id}/request`, { token: r2, body: { message: 'late' } })).status, 409);
});

test('root platform: directory, bookmarks, seeds corner, forum Q&A, work supply, officer portal', async (t) => {
  const { call, upload, reg } = await setup(t);
  const farmer = await reg({ role: 'farmer', name: 'Ravi', district: 'Thrissur', subDistrict: 'Chalakudy', place: 'Ward 4', email: 'f@x.in' });
  const vendor = await reg({ role: 'vendor', name: 'SeedHub', district: 'Thrissur', subDistrict: 'Chalakudy', farmName: 'GreenSeeds', email: 'v@x.in' });
  const mentor = await reg({ role: 'mentor', name: 'Dr. Meera', district: 'Wayanad', subDistrict: 'Sulthan Bathery', email: 'm@x.in' });
  const officer = await reg({ role: 'officer', name: 'Officer', district: 'Thrissur', subDistrict: 'Chalakudy', email: 'o@x.in', officerCode: 'CODE' });
  const buyer = await reg({ role: 'consumer', name: 'Anu', district: 'Ernakulam', email: 'b@x.in' });

  // Directory filters by district/subDistrict/role and leaks no secrets/emails
  const dir = (await call('/directory?district=Thrissur&subDistrict=Chalakudy')).body;
  assert.strictEqual(dir.length, 3);
  assertNoLeaks('directory', dir);

  // Mentor role can open mentorship without veteran years
  assert.strictEqual((await call('/mentors/me', { token: mentor, method: 'PUT', body: { open: true, topics: 'Soil pH' } })).body.open, true);

  // Officer notice with publishToFeed creates pinned official post + bookmarking works
  await call('/notices', { token: officer, body: { type: 'alert', title: 'Rain Alert', body: 'Drain fields', pinned: true, publishToFeed: true } });
  const feed = (await call('/posts?type=official')).body.posts;
  assert.strictEqual(feed.length, 1);
  assert.strictEqual(feed[0].pinned, true);
  assert.strictEqual((await call(`/posts/${feed[0].id}/bookmark`, { token: buyer, body: {} })).body.bookmarked, true);
  assert.strictEqual((await call('/posts?saved=1', { token: buyer })).body.posts.length, 1);

  // Vendor can upload photo, list Seeds & Agri-Rentals, and Seed Sellers Corner filters them
  const photo = (await upload(JPEG, vendor)).body.url;
  const seedItem = (await call('/products', { token: vendor, body: { name: 'Uma Seed', category: 'Seeds', unit: 'kg', price: 50, stock: 20, photos: [photo] } })).body;
  assert.strictEqual(seedItem.isSeedSeller, true);
  assert.strictEqual((await call('/products?seedsCorner=1&subDistrict=Chalakudy')).body.length, 1);

  // Forum Q&A + replies + resolve
  const q = (await call('/forum', { token: farmer, body: { channel: 'officer-qa', title: 'Soil test?', body: 'Where to submit?' } })).body;
  assert.strictEqual(q.subDistrict, 'Chalakudy');
  await call(`/forum/${q.id}/replies`, { token: officer, body: { text: 'Bring 500g to Krishi Bhavan' } });
  assert.strictEqual((await call('/forum?channel=officer-qa')).body[0].replyCount, 1);
  assert.strictEqual((await call(`/forum/${q.id}/resolve`, { token: officer, body: {} })).body.resolved, true);

  // Work & labor supply + officer stats
  const w = (await call('/work', { token: farmer, body: { title: 'Harvest Crew', skillType: 'Harvesting', workersCount: 4, rate: 3200, phone: '9847000000' } })).body;
  assert.strictEqual((await call('/work?district=Thrissur&subDistrict=Chalakudy')).body.length, 1);
  assert.strictEqual((await call('/officer/stats', { token: officer })).body.farmers, 1);
  assert.strictEqual((await call(`/work/${w.id}`, { token: farmer, method: 'DELETE' })).status, 200);
});
