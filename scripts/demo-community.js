'use strict';
// Demo community content (profiles, posts, mentors, seed listings, conversations),
// created through the public API so it behaves exactly like real user activity.

const fs = require('fs');
const path = require('path');

const MEDIA = path.join(__dirname, 'demo-media');
const PASSWORD = 'demo1234';
// When each demo seed lot was (or, for the pepper cuttings, will be) ready.
const SEED_HARVEST = { 'Paddy (നെല്ല്)': '2026-10-30', 'Black pepper cuttings': '2027-05-20', 'Cowpea (പയർ)': '2026-09-15', 'Okra (വെണ്ട)': '2026-11-20', Chilli: '2026-08-10' };
const MANGO = { name: 'Muvandan mango', category: 'Fruits', unit: 'kg', price: 95, stock: 150, organic: true, harvestDate: '2027-03-20', description: 'Pre-order from our 20-year-old Muvandan trees. Flowering well this season; picked ripe in March.' };

// Idempotent upgrade for existing demo data: harvest dates on demo seed listings that lack one,
// and a produce listing with an upcoming harvest.
async function ensureHarvestDemo(root) {
  const api = async (p, { body, token, method = body ? 'POST' : 'GET' } = {}) => {
    const r = await fetch(root + '/api' + p, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
    const j = await r.json();
    if (!r.ok) throw new Error(`${method} ${p}: ${j.error}`);
    return j;
  };
  const changes = [];
  for (const email of ['farmer@demo.in', 'farmer2@demo.in', 'mentor@demo.in', 'farmer3@demo.in', 'beginner@demo.in']) {
    let token;
    try { token = (await api('/login', { body: { email, password: PASSWORD } })).token; } catch { continue; }
    const me = await api('/me', { token });
    for (const s of await api(`/seeds?owner=${me.id}`, { token })) {
      if (!s.harvestDate && SEED_HARVEST[s.crop]) { await api(`/seeds/${s.id}`, { token, method: 'PATCH', body: { harvestDate: SEED_HARVEST[s.crop] } }); changes.push(`${s.crop}: ${SEED_HARVEST[s.crop]}`); }
    }
    if (email === 'farmer@demo.in' && !(await api(`/products?farmer=${me.id}`)).some((p) => p.name === MANGO.name)) {
      await api('/products', { token, body: MANGO });
      changes.push(`${MANGO.name} listed (harvest ${MANGO.harvestDate})`);
    }
  }
  return changes;
}

async function addCommunityDemo(root) {
  const api = async (p, { body, token, method = body ? 'POST' : 'GET' } = {}) => {
    const r = await fetch(root + '/api' + p, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
    const j = await r.json();
    if (!r.ok) throw Object.assign(new Error(`${method} ${p}: ${j.error}`), { status: r.status });
    return j;
  };
  const login = async (email) => (await api('/login', { body: { email, password: PASSWORD } })).token;
  const register = async (b) => (await api('/register', { body: { password: PASSWORD, role: 'farmer', ...b } })).token;
  const photo = async (token, name) => {
    const r = await fetch(root + '/api/uploads', { method: 'POST', headers: { 'Content-Type': 'image/jpeg', Authorization: `Bearer ${token}` }, body: fs.readFileSync(path.join(MEDIA, name)) });
    const j = await r.json();
    if (!r.ok) throw new Error(`upload ${name}: ${j.error}`);
    return j.url;
  };

  try { await login('mentor@demo.in'); return { skipped: true }; } catch (e) { if (e.status !== 401) throw e; }

  const ravi = await login('farmer@demo.in');
  const lakshmi = await login('farmer2@demo.in');
  const anu = await login('buyer@demo.in');
  const sreeja = await login('officer@demo.in');
  await api('/me/profile', { token: ravi, method: 'PATCH', body: { yearsFarming: 18, crops: 'Nendran banana, Coconut, Black pepper, Long beans', bio: 'Third-generation farmer in Thrissur. Organic since 2015. Happy to talk bananas and pest control.' } });
  await api('/me/profile', { token: lakshmi, method: 'PATCH', body: { yearsFarming: 12, crops: 'Paddy, നെല്ല്, Dairy', bio: 'കുട്ടനാട്ടിലെ നെൽകൃഷി കൂട്ടായ്മ. Below-sea-level paddy and a small dairy herd.' } });
  const thomas = await register({ name: 'Thomas Kurian', email: 'mentor@demo.in', district: 'Wayanad', subDistrict: 'Sulthan Bathery', place: 'Ambalavayal', farmName: 'Kurian Spice Garden', yearsFarming: 32, crops: 'Black pepper, Coffee, Arecanut', bio: 'Pepper and coffee in the Wayanad hills for over three decades. I mentor young growers through the Krishibhavan.' });
  const saras = await register({ name: 'സരസ്വതി അമ്മ', email: 'farmer3@demo.in', district: 'Palakkad', subDistrict: 'Chittur', place: 'Nallepilly', farmName: 'Amma’s Vegetable Farm', yearsFarming: 26, crops: 'Paddy, Vegetables, പയർ', bio: 'പാലക്കാട്ട് 26 വർഷമായി നെല്ലും പച്ചക്കറിയും. Seed saver.' });
  const arjun = await register({ name: 'Arjun Prakash', email: 'beginner@demo.in', district: 'Kozhikode', subDistrict: 'Thamarassery', place: 'Kodenchery', farmName: 'Prakash Plot', yearsFarming: 1, crops: 'Okra, Chilli, Vegetables', bio: 'Left an IT job last year to grow vegetables on family land. Learning every day!' });
  const expert = await api('/register', { body: { password: PASSWORD, role: 'mentor', name: 'Dr. Meera Nair', email: 'expert@demo.in', district: 'Thrissur', subDistrict: 'Chalakudy', place: 'KAU Extension Desk', farmName: 'Agronomy Advisory', yearsFarming: 15, crops: 'Soil Health, IPM, Drip Irrigation', bio: 'Plant pathology & soil health specialist guiding Kerala growers.' } }).then((r) => r.token);

  await api('/mentors/me', { token: thomas, method: 'PUT', body: { open: true, capacity: 3, topics: 'Black pepper, Coffee, Shade management, കുരുമുളക്', note: 'Ask me about planting pepper on standards, spike shedding and drying.' } });
  await api('/mentors/me', { token: expert, method: 'PUT', body: { open: true, capacity: 5, topics: 'Soil pH, Lime application, IPM, Drip Fertigation', note: 'Send your soil test values or leaf symptoms for advice.' } });
  await api('/mentors/me', { token: ravi, method: 'PUT', body: { open: true, capacity: 3, topics: 'Nendran banana, Organic pest control, വാഴക്കൃഷി', note: 'Banana from sucker to bunch, and pest control without chemicals.' } });
  await api('/mentors/me', { token: lakshmi, method: 'PUT', body: { open: true, capacity: 2, topics: 'Kuttanad paddy, നെൽകൃഷി, Dairy', note: 'നെൽകൃഷിയെക്കുറിച്ച് മലയാളത്തിൽ ചോദിക്കാം.' } });

  // Posts (oldest first, so the feed shows the latest on top)
  const post = (token, body) => api('/posts', { token, body });
  const p1 = await post(saras, { type: 'method', text: 'പ്രോ-ട്രേയിൽ പച്ചക്കറി തൈകൾ വളർത്താൻ എളുപ്പമാണ്. ചകിരിച്ചോറും മണ്ണിര കമ്പോസ്റ്റും 3:1 അനുപാതത്തിൽ ചേർക്കുക. 20–25 ദിവസത്തിൽ തൈകൾ പറിച്ചുനടാം.\n\nPro-tray seedlings: coir pith and vermicompost 3:1, transplant at 20–25 days.', photos: [await photo(saras, 'seedlings.jpg')] });
  const p2 = await post(thomas, { type: 'update', text: 'Spikes setting well on Panniyur-1 after the pre-monsoon showers. Tip for beginners: tie new runner shoots to the standard every two weeks and keep the base mulched with dry leaves.', photos: [await photo(thomas, 'pepper.jpg')] });
  const p3 = await post(ravi, { type: 'method', text: 'Switched our long beans to drip + mulch this summer. Water use is down by about half and there are far fewer weeds. Laterals run 40 cm from the plant row; we irrigate 30 minutes every morning.', photos: [await photo(ravi, 'drip.jpg')] });
  const p4 = await post(arjun, { type: 'update', text: 'First okra harvest from my plot: 6 kg this week! Any tips on yellow vein mosaic? I lost a few plants.' });
  const p5 = await post(lakshmi, { type: 'seed', text: 'ഈ സീസണിൽ ഉമ (MO-16) നെല്ല് ഏക്കറിന് 2.4 ടൺ വിളവ് തന്നു. ഉപ്പുവെള്ളം കയറുന്ന പാടത്തും നന്നായി പിടിച്ചുനിന്നു. വിത്ത് വേണ്ടവർ സീഡ് എക്സ്ചേഞ്ചിൽ നോക്കൂ.', photos: [await photo(lakshmi, 'paddy.jpg'), await photo(lakshmi, 'seeds.jpg')] });
  const p6 = await post(ravi, { type: 'update', text: 'Nendran bunches filling out nicely. Propped every plant with bamboo before this week’s rain warning from the Krishibhavan.', photos: [await photo(ravi, 'banana.jpg')] });

  const like = (token, p) => api(`/posts/${p.id}/like`, { token, body: { liked: true } });
  const comment = (token, p, text) => api(`/posts/${p.id}/comments`, { token, body: { text } });
  for (const [p, likers] of [[p1, [ravi, arjun, lakshmi, sreeja]], [p2, [arjun, ravi, saras]], [p3, [arjun, thomas, anu, lakshmi, saras]], [p4, [thomas, ravi]], [p5, [ravi, saras, arjun, anu, thomas, sreeja]], [p6, [anu, lakshmi, arjun]]]) {
    for (const t of likers) await like(t, p);
  }
  await comment(arjun, p1, 'വളരെ ഉപകാരപ്രദം, നന്ദി! ഞാൻ ഈ ആഴ്ച തന്നെ പരീക്ഷിക്കാം.');
  await comment(lakshmi, p1, 'ഞങ്ങളും ഇതേ മിശ്രിതമാണ് ഉപയോഗിക്കുന്നത്.');
  await comment(arjun, p2, 'How long before a new vine starts bearing?');
  await comment(thomas, p2, 'Usually from the third year. Full yield by year seven.');
  await comment(thomas, p4, 'Congratulations! Pull out infected plants early and control whiteflies. Arka Anamika is a tolerant variety; I can share seed.');
  await comment(ravi, p4, 'Yellow sticky traps help a lot with whitefly.');
  await comment(anu, p5, 'Would love to buy this rice when it is milled!');
  await comment(saras, p5, 'നല്ല വിളവ്! അഭിനന്ദനങ്ങൾ.');
  await comment(sreeja, p3, 'Drip subsidy applications are open at the Krishibhavan till 15 January.');

  // Seed exchange
  const seed = (token, body) => api('/seeds', { token, body: { ...body, harvestDate: SEED_HARVEST[body.crop] } });
  const sUma = await seed(lakshmi, { crop: 'Paddy (നെല്ല്)', variety: 'Uma (MO-16)', quantity: '10 kg', mode: 'give', description: 'Cleaned and dried seed from this season, about 90% germination. Good for saline-prone fields.' });
  const sPepper = await seed(thomas, { crop: 'Black pepper cuttings', variety: 'Panniyur-1', quantity: '30 rooted cuttings', mode: 'swap', wants: 'Coffee (Chandragiri) or arecanut seedlings', description: 'Rooted in polybags, ready to plant at the onset of monsoon.' });
  await seed(saras, { crop: 'Cowpea (പയർ)', variety: 'Kanakamani', quantity: '500 g', mode: 'give', description: 'നാടൻ വിത്ത്, കീടബാധ കുറവ്.' });
  const sOkra = await seed(ravi, { crop: 'Okra (വെണ്ട)', variety: 'Arka Anamika', quantity: '200 g', mode: 'swap', wants: 'Any heirloom brinjal seeds', description: 'Tolerant to yellow vein mosaic.' });
  await seed(arjun, { crop: 'Chilli', variety: 'Ujwala', quantity: '50 g', mode: 'give', description: 'Saved from my first crop. Very hot!' });

  // Conversations: an active mentorship, pending requests for the main demo farmers, a seed swap.
  const mentors = await api('/mentors', { token: arjun });
  const idOf = (name) => mentors.find((m) => m.name === name).id;
  const mt = await api(`/mentors/${idOf('Thomas Kurian')}/request`, { token: arjun, body: { message: 'Namaskaram sir. I planted 40 pepper vines on silver oak last June. Could you guide me through the first two years?' } });
  await api(`/threads/${mt.id}/accept`, { token: thomas, body: {} });
  const msg = (token, t, text) => api(`/threads/${t.id}/messages`, { token, body: { text } });
  await msg(thomas, mt, 'Happy to help, Arjun. Send me a photo of the vines when you can. How are the standards spaced?');
  await msg(arjun, mt, 'About 3 m apart. Some leaves are yellowing at the base.');
  await msg(thomas, mt, 'Probably waterlogging. Open small drains between the rows before the monsoon. മഴയ്ക്ക് മുൻപ് ചാലുകൾ തുറക്കുക.');
  await api(`/mentors/${idOf('Ravi Menon')}/request`, { token: arjun, body: { message: 'Hi Ravi chetta, I want to start Nendran banana on 50 cents. Could you mentor me?' } });
  await api(`/seeds/${sUma.id}/request`, { token: arjun, body: { message: 'Could I get 2 kg of Uma seed for a trial plot? I can collect from Alappuzha.' } });
  const so = await api(`/seeds/${sOkra.id}/request`, { token: saras, body: { message: 'എന്റെ കയ്യിൽ നാടൻ വഴുതന വിത്തുണ്ട്. Swap?', offer: 'Heirloom brinjal (Surya), 100 g' } });
  await api(`/threads/${so.id}/accept`, { token: ravi, body: {} });
  await msg(ravi, so, 'Sounds good! I will be in Palakkad on Saturday. Can I collect then?');
  await api(`/seeds/${sPepper.id}/request`, { token: ravi, body: { message: 'I can offer 10 arecanut seedlings (Mangala).', offer: '10 Mangala arecanut seedlings' } });

  // Forum Q&A discussions
  const q1 = await api('/forum', { token: arjun, body: { channel: 'officer-qa', title: 'How to apply for drip irrigation subsidy in Kozhikode?', body: 'I planted 40 cents of okra and chilli in Kodenchery. What documents do I submit to the Krishi Bhavan for micro-irrigation support?', district: 'Kozhikode', subDistrict: 'Thamarassery', tags: 'subsidy, drip' } });
  await api(`/forum/${q1.id}/replies`, { token: sreeja, body: { text: 'Carry your land tax receipt, Aadhaar, bank passbook copy, and an estimate from an empanelled micro-irrigation supplier to your local Krishi Bhavan before 15 January.' } });
  const q2 = await api('/forum', { token: ravi, body: { channel: 'general', title: 'Best organic mulch for Nendran banana before summer?', body: 'Looking for local experiences comparing paddy straw vs dry coconut fronds around Thrissur.', district: 'Thrissur', subDistrict: 'Chalakudy', tags: 'banana, mulching' } });
  await api(`/forum/${q2.id}/replies`, { token: expert, body: { text: 'Layering dry coconut fronds topped with green glyricidia leaves retains moisture best and adds nitrogen as it decomposes.' } });

  // Agricultural work & labor supply
  await api('/work', { token: lakshmi, body: { title: '6-member Kuttanad paddy transplanting & harvesting team', skillType: 'Harvesting', workersCount: 6, rate: 4800, rateUnit: 'day', district: 'Alappuzha', subDistrict: 'Kuttanad', place: 'Champakulam', phone: '9847011223', notes: 'Experienced in SRI transplanting and wetland harvesting.' } });
  await api('/work', { token: ravi, body: { title: 'Organic orchard pruning & coconut climbing crew', skillType: 'General Farm Labor', workersCount: 3, rate: 950, rateUnit: 'day', district: 'Thrissur', subDistrict: 'Chalakudy', place: 'Athirappilly Rd', phone: '9847044556', notes: 'Available Monday to Saturday across Chalakudy & nearby panchayats.' } });

  return { skipped: false };
}

module.exports = { addCommunityDemo, ensureHarvestDemo };
