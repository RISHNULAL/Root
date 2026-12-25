'use strict';
// HTTP API + static file server. No external dependencies.

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Blockchain, createWallet, signTransaction, sha256 } = require('./blockchain');
const { createRazorpay } = require('./razorpay');
const { Store, DEFAULT_ADMIN_EMAIL, DEFAULT_ADMIN_PASSWORD } = require('./store');
const {
  ensureAuthUser, insertAuditLog, fetchLiveProfileAndRole, refreshSupabaseSession,
  isSupabaseSyncEnabled, getSupabaseAuthConfig, supabaseSignUp, supabasePasswordLogin, supabaseLocalLogout,
  sendPasswordRecoveryEmail, verifyRecoveryOtpAndResetPassword,
} = require('./supabase-admin-sync');
const knowledge = require('./knowledge');
const { registerCommunity, matches, parseYouTubeId, VETERAN_YEARS } = require('./community');
const { registerVideos, INTEREST_FIELDS } = require('./videos');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png',
  '.webmanifest': 'application/manifest+json', '.mp4': 'video/mp4', '.webm': 'video/webm',
};
const ROLES = ['user', 'admin', 'farmer', 'consumer', 'officer', 'mentor', 'vendor', 'developer'];
const tierOf = (role) => (['admin', 'developer'].includes(role) ? 'admin' : role === 'officer' ? 'officer' : 'user');
const isAdmin = (u) => Boolean(u && ['admin', 'developer'].includes(u.role));
const isOfficerOrAdmin = (u) => Boolean(u && ['officer', 'admin', 'developer'].includes(u.role));
const CATEGORIES = ['Fruits', 'Vegetables', 'Grains', 'Seeds', 'Agri-Rentals', 'Spices', 'Dairy', 'Other'];
const NOTICE_TYPES = ['scheme', 'alert', 'update'];
const STARTER_CREDIT = 1000;
const PENDING_TTL = 30 * 60 * 1000;
const CANCEL_DELETE_TTL = 60 * 60 * 1000;
const COUNTABLE_UNITS = /^(pieces?|pcs?|nos?|numbers?|dozens?|bunch(es)?|bundles?|packs?|packets?|box(es)?|bags?|sacks?|crates?|trays?|bottles?|jars?|heads?|each|units?)\.?$/i;
const wholeUnits = (unit) => COUNTABLE_UNITS.test(String(unit || '').trim());

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function createApp({ dataDir = null, difficulty = 3, secret, officerCode = 'KRISHI-DEMO', developerCode = 'ROOT-DEV', razorpay = undefined } = {}) {
  if (razorpay === undefined) {
    razorpay = createRazorpay({
      keyId: process.env.RAZORPAY_KEY_ID, keySecret: process.env.RAZORPAY_KEY_SECRET,
      webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET,
    });
  }
  const chain = new Blockchain({ difficulty, file: dataDir && path.join(dataDir, 'chain.json') });
  const db = new Store(dataDir && path.join(dataDir, 'db.json'));
  const key = secret || loadSecret(dataDir);

  // ---------- helpers ----------
  const id = () => crypto.randomBytes(8).toString('hex');
  const hashPassword = (pw, salt = crypto.randomBytes(16).toString('hex')) =>
    salt + ':' + crypto.scryptSync(pw, salt, 32).toString('hex');
  const checkPassword = (pw, stored) => {
    const [salt, h] = stored.split(':');
    const a = Buffer.from(h, 'hex');
    const b = crypto.scryptSync(pw, salt, 32);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  };
  const sign = (s) => crypto.createHmac('sha256', key).update(s).digest('base64url');
  const ACCESS_TTL = 7 * 864e5;
  const REFRESH_TTL = 30 * 864e5;
  const tokenHash = (t) => sha256(String(t || ''));
  const pruneSessions = () => {
    const now = Date.now();
    if (!Array.isArray(db.data.sessions)) db.data.sessions = [];
    db.data.sessions = db.data.sessions.filter((s) => s && s.refreshExpiresAt > now).slice(-120);
  };
  const issueSession = (uid) => {
    const now = Date.now();
    const accessExp = now + ACCESS_TTL;
    const refreshExp = now + REFRESH_TTL;
    const aBody = `${uid}.${accessExp}`;
    const rBody = `r.${uid}.${refreshExp}`;
    const accessToken = `${aBody}.${sign(aBody)}`;
    const refreshToken = `${rBody}.${sign(rBody)}`;
    pruneSessions();
    db.sessions.push({
      userId: uid,
      accessHash: tokenHash(accessToken),
      refreshHash: tokenHash(refreshToken),
      createdAt: now,
      expiresAt: accessExp,
      refreshExpiresAt: refreshExp,
    });
    db.save();
    return { accessToken, refreshToken };
  };
  const storeExternalSession = (uid, accessToken, refreshToken) => {
    const now = Date.now();
    pruneSessions();
    db.sessions.push({
      userId: uid,
      accessHash: tokenHash(accessToken),
      refreshHash: tokenHash(refreshToken || accessToken),
      createdAt: now,
      expiresAt: now + ACCESS_TTL,
      refreshExpiresAt: now + REFRESH_TTL,
    });
    db.save();
  };
  const issueToken = (uid) => issueSession(uid).accessToken;
  const isRevokedHash = (h) => Boolean(h && Array.isArray(db.data.revoked_tokens) && db.data.revoked_tokens.includes(h));
  const revokeHash = (h) => {
    if (!h) return;
    if (!Array.isArray(db.data.revoked_tokens)) db.data.revoked_tokens = [];
    if (!db.data.revoked_tokens.includes(h)) db.data.revoked_tokens.push(h);
    if (db.data.revoked_tokens.length > 200) db.data.revoked_tokens = db.data.revoked_tokens.slice(-200);
  };
  const userFromToken = (token) => {
    if (!token) return null;
    const now = Date.now();
    // 1. Check persisted sessions in data/db.json (survives restarts even if APP_SECRET changes).
    const h = tokenHash(token);
    if (isRevokedHash(h)) return null;
    const saved = db.sessions.find((s) => s.accessHash === h && s.expiresAt > now);
    if (saved) {
      const u = db.users.find((x) => x.id === saved.userId) || null;
      if (u && (u.suspended || u.account_status === 'suspended')) return null;
      return u;
    }
    // 2. Fallback to HMAC verification for legacy/stateless tokens.
    const parts = String(token).split('.');
    if (parts.length !== 3) return null;
    const [uid, exp, sig] = parts;
    if (!sig || sign(`${uid}.${exp}`) !== sig || Number(exp) < now) return null;
    const u = db.users.find((x) => x.id === uid) || null;
    if (u && (u.suspended || u.account_status === 'suspended')) return null;
    return u;
  };
  const userFromRefreshToken = (token) => {
    if (!token) return null;
    const now = Date.now();
    // 1. Check persisted sessions in data/db.json.
    const h = tokenHash(token);
    if (isRevokedHash(h)) return null;
    const saved = db.sessions.find((s) => s.refreshHash === h && s.refreshExpiresAt > now);
    if (saved) {
      const u = db.users.find((x) => x.id === saved.userId) || null;
      if (u && (u.suspended || u.account_status === 'suspended')) return null;
      return u;
    }
    // 2. Fallback to HMAC verification.
    const parts = String(token).split('.');
    if (parts.length !== 4 || parts[0] !== 'r') return null;
    const [, uid, exp, sig] = parts;
    if (!sig || sign(`r.${uid}.${exp}`) !== sig || Number(exp) < now) return null;
    const u = db.users.find((x) => x.id === uid) || null;
    if (u && (u.suspended || u.account_status === 'suspended')) return null;
    return u;
  };
  const resolveSession = async ({ accessToken, refreshToken }) => {
    const rawAccess = String(accessToken || '').trim();
    const rawRefresh = String(refreshToken || '').trim();
    let user = userFromToken(rawAccess);
    if (user) {
      await syncUserFromSupabase(user);
      // Ensure legacy valid token also has a persisted refreshToken returned.
      const saved = db.sessions.find((s) => s.accessHash === tokenHash(rawAccess));
      if (!saved || !rawRefresh) {
        const next = issueSession(user.id);
        return { user, accessToken: next.accessToken, refreshToken: next.refreshToken, refreshed: true };
      }
      return { user, accessToken: rawAccess, refreshToken: rawRefresh, refreshed: false };
    }
    if (rawRefresh) {
      user = userFromRefreshToken(rawRefresh);
      if (user) {
        await syncUserFromSupabase(user);
        const next = issueSession(user.id);
        return { user, accessToken: next.accessToken, refreshToken: next.refreshToken, refreshed: true };
      }
      // Try Supabase Auth refresh_token grant when configured.
      const sbRefreshed = await refreshSupabaseSession(rawRefresh);
      if (sbRefreshed?.email) {
        const local = db.users.find((u) => String(u.email || '').toLowerCase() === sbRefreshed.email);
        if (local && !(local.suspended || local.account_status === 'suspended')) {
          await syncUserFromSupabase(local);
          const next = issueSession(local.id);
          return { user: local, accessToken: next.accessToken, refreshToken: next.refreshToken, refreshed: true, supabaseRefreshed: true };
        }
      }
    }
    return null;
  };
  const syncUserFromSupabase = async (u) => {
    if (!u?.email) return u;
    const live = await fetchLiveProfileAndRole(u.email);
    if (!live) return u;
    let changed = false;
    if (live.id && !u.supabaseId) { u.supabaseId = live.id; changed = true; }
    if (live.avatar && live.avatar !== u.avatar) { u.avatar = live.avatar; changed = true; }
    if (live.name && !u.name) { u.name = live.name; changed = true; }
    if (live.role === 'admin' && u.role !== 'admin') { u.role = 'admin'; changed = true; }
    else if (live.role === 'officer' && u.role !== 'admin' && u.role !== 'officer') { u.role = 'officer'; changed = true; }
    else if (live.role === 'mentor' && !u.is_mentor) { u.is_mentor = true; changed = true; }
    if (changed) db.save();
    return u;
  };
  const wallet = (u) => ({ address: u.address, publicKey: u.publicKey, privateKey: u.privateKey });
  const publicUser = (u) => {
    const panchayath = u.panchayath || u.subDistrict || '';
    const is_mentor = Boolean(u.is_mentor || u.role === 'mentor' || (u.role === 'farmer' && Number(u.yearsFarming) >= VETERAN_YEARS));
    const suspended = Boolean(u.suspended || u.account_status === 'suspended');
    return {
      id: u.id, userId: u.id, name: u.name, email: u.email, role: u.role, tier: tierOf(u.role), district: u.district,
      subDistrict: panchayath, panchayath, place: u.place || '', avatar: u.avatar || u.avatarUrl || '',
      farmName: u.farmName || '', address: u.address, balance: chain.balanceOf(u.address),
      yearsFarming: u.yearsFarming ?? null, crops: u.crops || [], interests: u.interests || [], bio: u.bio || '',
      veteran: u.role === 'farmer' && Number(u.yearsFarming) >= VETERAN_YEARS,
      is_mentor,
      mentor_scope: is_mentor ? (u.mentor_scope || (u.role === 'mentor' ? 'district' : 'panchayath')) : null,
      mentor_specialty: u.mentor_specialty || '',
      isMentor: is_mentor,
      suspended,
      account_status: suspended ? 'suspended' : 'active',
      createdAt: u.createdAt || null,
    };
  };

  // Ensure default Developer / Admin account exists when running against a persistent dataDir.
  if (dataDir) {
    const adminEmail = String(DEFAULT_ADMIN_EMAIL).trim().toLowerCase();
    const existingAdmin = db.users.find((u) => String(u.email || '').toLowerCase() === adminEmail);
    if (!existingAdmin) {
      const w = createWallet();
      db.users.push({
        id: id(),
        name: 'Surya Admin',
        email: adminEmail,
        role: 'admin',
        district: 'Ernakulam',
        subDistrict: 'Kochi',
        panchayath: 'Kochi',
        place: 'HQ',
        farmName: '',
        is_mentor: false,
        mentor_scope: null,
        mentor_specialty: '',
        suspended: false,
        account_status: 'active',
        password: hashPassword(DEFAULT_ADMIN_PASSWORD),
        createdAt: Date.now(),
        ...w,
      });
      db.save();
    } else if (existingAdmin.role !== 'admin' || existingAdmin.suspended || existingAdmin.account_status === 'suspended' || !checkPassword(DEFAULT_ADMIN_PASSWORD, existingAdmin.password)) {
      existingAdmin.role = 'admin';
      existingAdmin.suspended = false;
      existingAdmin.account_status = 'active';
      existingAdmin.password = hashPassword(DEFAULT_ADMIN_PASSWORD);
      db.save();
    }
  }

  const requireAdmin = (user) => {
    if (!user) throw new HttpError(401, 'Please sign in');
    if (user.role !== 'admin') throw new HttpError(403, 'Forbidden: Admin access required');
  };

  const logAudit = (actor, action, targetTable, targetId, metadata = {}) => {
    const entry = {
      id: `aud_${id()}`,
      actorId: actor?.id || null,
      actorName: actor?.name || 'System',
      actorEmail: actor?.email || '',
      action: String(action),
      targetTable: String(targetTable || ''),
      targetId: String(targetId || ''),
      metadata: metadata || {},
      createdAt: Date.now(),
    };
    db.audit_logs.unshift(entry);
    if (db.audit_logs.length > 500) db.audit_logs.length = 500;
    insertAuditLog({
      actorId: actor?.supabaseId || null,
      action: entry.action,
      targetTable: entry.targetTable,
      targetId: entry.targetId,
      metadata: { ...entry.metadata, actorEmail: entry.actorEmail, actorName: entry.actorName },
    }).catch(() => {});
    return entry;
  };
  const userName = (uid) => (db.users.find((u) => u.id === uid) || {}).name;

  // Text is stored NFC-normalised (Malayalam and other Indic input can arrive decomposed);
  // limits count characters (code points), not UTF-16 units.
  const str = (v, name, { max = 200, required = true, normalize = true } = {}) => {
    if (v === undefined || v === null || v === '') {
      if (required) throw new HttpError(400, `${name} is required`);
      return '';
    }
    if (typeof v !== 'string') throw new HttpError(400, `${name} must be text`);
    const t = (normalize ? v.normalize('NFC') : v).trim();
    if (required && !t) throw new HttpError(400, `${name} is required`);
    if ([...t].length > max) throw new HttpError(400, `${name} is too long (max ${max} characters)`);
    return t;
  };
  // Harvest dates: YYYY-MM-DD, a real calendar date, up to 5 years back or 2 years ahead (planned harvests).
  const harvestDate = (v) => {
    const s = str(v, 'Harvest date', { max: 10, required: false });
    if (!s) return '';
    const d = new Date(s + 'T00:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s) throw new HttpError(400, 'Harvest date must be a valid date');
    const years = (d - Date.now()) / (365.25 * 864e5);
    if (years < -5 || years > 2) throw new HttpError(400, 'Harvest date must be within the last 5 years or the next 2 years');
    return s;
  };
  const num = (v, name, { min = 0, integer = false } = {}) => {
    const n = Number(v);
    if (!Number.isFinite(n) || n < min || (integer && !Number.isInteger(n))) throw new HttpError(400, `${name} must be a ${integer ? 'whole ' : ''}number ≥ ${min}`);
    return Math.round(n * 100) / 100;
  };
  const need = (user, ...roles) => {
    if (!user) throw new HttpError(401, 'Please sign in');
    if (roles.length && !roles.includes(user.role)) throw new HttpError(403, `Only ${roles.join('/')} accounts can do this`);
  };

  // ---------- routes ----------
  const routes = [];
  const route = (method, pattern, handler) => {
    const keys = [];
    const re = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '$');
    routes.push({ method, re, keys, handler });
  };

  const isSupabaseAuthActive = () => {
    if (process.env.NODE_ENV === 'test') return false;
    return getSupabaseAuthConfig().active;
  };

  const registerHandler = async ({ body }) => {
    const role = body.role ? str(body.role, 'Role') : 'user';
    if (!ROLES.includes(role)) throw new HttpError(400, 'Unknown role');
    if (role === 'officer' && body.officerCode !== officerCode) throw new HttpError(403, 'Invalid Krishibhavan officer code');
    if (['developer', 'admin'].includes(role) && body.developerCode !== developerCode) throw new HttpError(403, 'Invalid developer access code');
    const email = str(body.email, 'Email').toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new HttpError(400, 'Enter a valid email');
    const password = str(body.password, 'Password', { normalize: false });
    if (password.length < 6) throw new HttpError(400, 'Password must be at least 6 characters');
    const nameVal = str(body.name, 'Name', { max: 80 });
    const districtVal = str(body.district, 'District', { max: 60 });
    const panchayathVal = str(body.panchayath ?? body.subDistrict ?? '', 'Panchayath / Sub-District', { max: 80, required: false });

    // Supabase-first signup when configured (never silently fall back to local-only user).
    let sbId = '';
    let sbTokens = null;
    if (isSupabaseAuthActive()) {
      const sbRes = await supabaseSignUp({
        email, password, name: nameVal, role, district: districtVal, panchayath: panchayathVal,
      });
      if (!sbRes.ok) {
        return {
          status: sbRes.status >= 400 && sbRes.status < 600 ? sbRes.status : 502,
          body: { error: sbRes.error || 'Could not create account in Supabase Auth.' },
        };
      }
      sbId = sbRes.id;
      if (sbRes.accessToken) sbTokens = { accessToken: sbRes.accessToken, refreshToken: sbRes.refreshToken };
    } else if (db.users.some((u) => u.email === email)) {
      throw new HttpError(409, 'An account with this email already exists');
    }

    const existingLocal = db.users.find((u) => u.email === email);
    let user;
    if (existingLocal && sbId) {
      existingLocal.id = sbId;
      existingLocal.name = nameVal;
      existingLocal.district = districtVal;
      existingLocal.subDistrict = panchayathVal;
      existingLocal.panchayath = panchayathVal;
      existingLocal.password = hashPassword(password);
      user = existingLocal;
    } else {
      if (existingLocal) throw new HttpError(409, 'An account with this email already exists');
      const w = createWallet();
      user = {
        id: sbId || id(), name: nameVal, email, role,
        district: districtVal,
        subDistrict: panchayathVal,
        panchayath: panchayathVal,
        place: str(body.place, 'Place', { max: 100, required: false }),
        farmName: ['user', 'farmer', 'vendor', 'mentor'].includes(role) ? str(body.farmName, 'Farm / Store name', { max: 80, required: false }) : '',
        is_mentor: role === 'mentor',
        mentor_scope: role === 'mentor' ? 'district' : null,
        mentor_specialty: '',
        password: hashPassword(password), createdAt: Date.now(), ...w,
      };
      community.applyProfile(user, body);
      db.users.push(user);
    }
    db.save();
    if (['consumer', 'user'].includes(role) && !razorpay) {
      chain.commit([signTransaction({ type: 'FAUCET', data: { to: user.address, amount: STARTER_CREDIT, reason: 'Welcome credit' } })]);
    }
    const localSess = issueSession(user.id);
    const accessToken = sbTokens?.accessToken || localSess.accessToken;
    const refreshToken = sbTokens?.refreshToken || localSess.refreshToken;
    if (sbTokens?.accessToken) storeExternalSession(user.id, sbTokens.accessToken, sbTokens.refreshToken);
    return { status: 201, body: { token: accessToken, accessToken, refreshToken, user: publicUser(user) } };
  };
  route('POST', '/api/register', registerHandler);
  route('POST', '/api/auth/register', registerHandler);

  const loginHandler = async ({ body }) => {
    const email = str(body.email, 'Email').toLowerCase();
    const rawPassword = String(body.password || '');
    let user = null;
    let sbTokens = null;

    if (isSupabaseAuthActive()) {
      const sbRes = await supabasePasswordLogin({ email, password: rawPassword });
      if (!sbRes.ok) {
        return {
          status: sbRes.status >= 400 && sbRes.status < 600 ? sbRes.status : 401,
          body: { error: sbRes.error || 'Account not found in Supabase Auth. Please sign up again.' },
        };
      }
      sbTokens = { accessToken: sbRes.accessToken, refreshToken: sbRes.refreshToken };
      user = db.users.find((u) => u.email === email || u.id === sbRes.user.id);
      if (!user) {
        const meta = sbRes.user.user_metadata || {};
        const w = createWallet();
        user = {
          id: sbRes.user.id,
          name: meta.name || email.split('@')[0],
          email,
          role: ROLES.includes(meta.role) ? meta.role : 'user',
          district: meta.district || '',
          subDistrict: meta.panchayath || meta.subDistrict || '',
          panchayath: meta.panchayath || meta.subDistrict || '',
          place: '',
          farmName: '',
          is_mentor: meta.role === 'mentor',
          mentor_scope: meta.role === 'mentor' ? 'district' : null,
          mentor_specialty: '',
          password: hashPassword(rawPassword),
          createdAt: Date.now(),
          ...w,
        };
        db.users.push(user);
      } else if (user.id !== sbRes.user.id && !db.users.some((x) => x.id === sbRes.user.id)) {
        // Keep local mirror aligned with Supabase UUID if safe.
        user.id = sbRes.user.id;
      }
      await syncUserFromSupabase(user);
    } else {
      user = db.users.find((u) => u.email === email);
      if (!user || !checkPassword(rawPassword, user.password)) throw new HttpError(401, 'Wrong email or password');
    }

    if (user.suspended || user.account_status === 'suspended') throw new HttpError(403, 'Your account has been suspended. Please contact an administrator.');
    let changed = false;
    const d = str(body.district, 'District', { max: 60, required: false });
    const sd = str(body.subDistrict, 'Sub-District', { max: 80, required: false });
    if (d && (!user.district || body.updateLocation)) { user.district = d; changed = true; }
    if (sd && (!user.subDistrict || body.updateLocation)) { user.subDistrict = sd; changed = true; }
    if (changed || sbTokens) db.save();

    const localSess = issueSession(user.id);
    const accessToken = sbTokens?.accessToken || localSess.accessToken;
    const refreshToken = sbTokens?.refreshToken || localSess.refreshToken;
    if (sbTokens?.accessToken) storeExternalSession(user.id, sbTokens.accessToken, sbTokens.refreshToken);
    return { body: { token: accessToken, accessToken, refreshToken, user: publicUser(user) } };
  };
  route('POST', '/api/login', loginHandler);
  route('POST', '/api/auth/login', loginHandler);

  const logoutHandler = async ({ req, body }) => {
    const authHeader = String(req?.headers?.authorization || '');
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const accessToken = bearer || String(body?.accessToken || body?.token || '').trim();
    const refreshToken = String(body?.refreshToken || '').trim();

    let removed = 0;
    if (accessToken || refreshToken) {
      const aHash = accessToken ? tokenHash(accessToken) : '';
      const rHash = refreshToken ? tokenHash(refreshToken) : '';
      const before = db.sessions.length;
      db.data.sessions = db.sessions.filter((s) => {
        if (!s) return false;
        if (aHash && s.accessHash === aHash) return false;
        if (rHash && s.refreshHash === rHash) return false;
        return true;
      });
      if (aHash) revokeHash(aHash);
      if (rHash) revokeHash(rHash);
      removed = before - db.data.sessions.length;
      db.save();
    }

    // Revoke only this local session in Supabase Auth (scope: 'local').
    if (isSupabaseAuthActive() && accessToken && accessToken.split('.').length === 3) {
      await supabaseLocalLogout(accessToken).catch(() => {});
    }

    return { body: { ok: true, revokedLocal: removed, message: 'Signed out of current session.' } };
  };
  route('POST', '/api/logout', logoutHandler);
  route('POST', '/api/auth/logout', logoutHandler);

  route('GET', '/api/me', ({ user }) => { need(user); return { body: publicUser(user) }; });

  route('GET', '/api/auth/me', async ({ user }) => {
    need(user);
    await syncUserFromSupabase(user);
    return { body: publicUser(user) };
  });

  route('POST', '/api/auth/switch', async ({ body }) => {
    const resolved = await resolveSession({
      accessToken: body.accessToken || body.token || '',
      refreshToken: body.refreshToken || '',
    });
    if (!resolved) {
      const checkEmail = String(body.email || '').trim().toLowerCase();
      const byEmail = checkEmail ? db.users.find((u) => u.email === checkEmail) : null;
      if (byEmail && (byEmail.suspended || byEmail.account_status === 'suspended')) {
        return { status: 403, body: { ok: false, suspended: true, error: 'Your account has been suspended. Please contact an administrator.' } };
      }
      return { status: 401, body: { ok: false, expired: true, error: 'Session expired — please sign in again.' } };
    }
    return {
      body: {
        ok: true,
        refreshed: resolved.refreshed,
        token: resolved.accessToken,
        accessToken: resolved.accessToken,
        refreshToken: resolved.refreshToken,
        user: publicUser(resolved.user),
      },
    };
  });

  route('POST', '/api/auth/forgot-password', async ({ body }) => {
    const email = str(body.email, 'Email').toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new HttpError(400, 'Enter a valid email address.');
    const localUser = db.users.find((u) => u.email === email);
    const isProd = process.env.NODE_ENV === 'production';
    const OTP_TTL = 10 * 60 * 1000;

    // Clean expired entries.
    const now = Date.now();
    const resets = db.password_resets;
    for (let i = resets.length - 1; i >= 0; i--) {
      if (resets[i].expiresAt <= now) resets.splice(i, 1);
    }

    let supabaseOk = false;
    let sbError = null;
    if (process.env.SUPABASE_URL && (process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)) {
      const sbRes = await sendPasswordRecoveryEmail(email);
      supabaseOk = Boolean(sbRes.ok);
      if (!sbRes.ok && !sbRes.skipped) sbError = sbRes;
    }

    let devOtp;
    if (localUser) {
      const otp = String(crypto.randomInt(100000, 1000000));
      const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
      const idx = resets.findIndex((r) => r.email === email);
      if (idx !== -1) resets.splice(idx, 1);
      resets.push({ email, otpHash, createdAt: now, expiresAt: now + OTP_TTL, attempts: 0 });
      db.save();
      if (!isProd && !supabaseOk) devOtp = otp;
    }

    // In production, surface Supabase error if no email could be sent.
    if (isProd && !supabaseOk && sbError) {
      return { status: sbError.status === 429 ? 429 : 502, body: { ok: false, error: sbError.error || 'Could not send OTP email.' } };
    }

    if (!localUser && !supabaseOk && !isProd) {
      const reason = sbError?.error ? `No local account found (${sbError.error}).` : 'No account found with that email address.';
      return { status: 404, body: { ok: false, error: reason } };
    }

    return {
      body: {
        ok: true,
        message: supabaseOk ? 'OTP sent to your email' : 'Local dev OTP generated',
        channel: supabaseOk ? 'supabase' : 'local',
        expiresInMinutes: 10,
        ...(devOtp && { devOtp }),
        ...(!supabaseOk && sbError?.error && !isProd && { warning: sbError.error }),
      },
    };
  });

  route('POST', '/api/auth/reset-password', async ({ body }) => {
    const email = str(body.email, 'Email').toLowerCase();
    const otp = str(body.otp, 'OTP code', { max: 12 }).replace(/\s+/g, '');
    const newPassword = str(body.newPassword, 'New password', { normalize: false });
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new HttpError(400, 'Enter a valid email address.');
    if (!/^\d{6}$/.test(otp)) throw new HttpError(400, 'Enter a valid 6-digit OTP code.');
    if (newPassword.length < 6) throw new HttpError(400, 'Password must be at least 6 characters.');

    let verifiedVia = '';
    let freshTokens = null;

    if (isSupabaseSyncEnabled()) {
      const sbRes = await verifyRecoveryOtpAndResetPassword({ email, token: otp, newPassword });
      if (sbRes.ok) {
        verifiedVia = 'supabase';
        freshTokens = { accessToken: sbRes.accessToken, refreshToken: sbRes.refreshToken };
      }
    }

    const resets = db.password_resets;
    const now = Date.now();
    const idx = resets.findIndex((r) => r.email === email);
    const localRec = idx !== -1 ? resets[idx] : null;

    if (!verifiedVia) {
      if (!localRec) throw new HttpError(400, 'Invalid or expired OTP code. Please request a new one.');
      if (localRec.expiresAt <= now) {
        resets.splice(idx, 1);
        db.save();
        throw new HttpError(400, 'This OTP code has expired. Please request a new one.');
      }
      if ((localRec.attempts || 0) >= 5) {
        resets.splice(idx, 1);
        db.save();
        throw new HttpError(400, 'Too many invalid attempts. Please request a new OTP.');
      }
      const givenHash = crypto.createHash('sha256').update(otp).digest();
      const storedHash = Buffer.from(String(localRec.otpHash || ''), 'hex');
      const match = storedHash.length === givenHash.length && crypto.timingSafeEqual(storedHash, givenHash);
      if (!match) {
        localRec.attempts = (localRec.attempts || 0) + 1;
        db.save();
        throw new HttpError(400, 'Invalid OTP code. Please check and try again.');
      }
      verifiedVia = 'local';
    }

    const localUser = db.users.find((u) => u.email === email);
    if (localUser) {
      localUser.password = hashPassword(newPassword);
      // Issue a fresh local session only if requested; clear any used OTP.
      if (idx !== -1) resets.splice(idx, 1);
      // Also mirror updated password to Supabase if verified locally while Supabase is enabled.
      if (verifiedVia === 'local' && isSupabaseSyncEnabled()) {
        ensureAuthUser({
          email: localUser.email,
          password: newPassword,
          name: localUser.name,
          role: localUser.role,
          district: localUser.district,
          panchayath: localUser.panchayath || localUser.subDistrict || '',
          suspended: Boolean(localUser.suspended),
        }).catch(() => {});
      }
      db.save();
    } else if (idx !== -1) {
      resets.splice(idx, 1);
      db.save();
    }

    logAudit(localUser || { id: null, name: email, role: 'user' }, 'auth.password_reset', 'users', localUser?.id || '', { email, verifiedVia });

    return {
      body: {
        ok: true,
        message: 'Password updated! You can now sign in.',
        email,
        ...(freshTokens && freshTokens.accessToken ? { accessToken: freshTokens.accessToken, refreshToken: freshTokens.refreshToken } : {}),
      },
    };
  });

  route('POST', '/api/auth/sync-accounts', async ({ body }) => {
    const incoming = Array.isArray(body.accounts) ? body.accounts.slice(0, 15) : [];
    const results = [];
    for (const acc of incoming) {
      const resolved = await resolveSession({
        accessToken: acc?.accessToken || acc?.token || '',
        refreshToken: acc?.refreshToken || '',
      });
      if (!resolved) {
        const emailKey = String(acc?.email || '').trim().toLowerCase();
        const found = emailKey ? db.users.find((x) => x.email === emailKey) : null;
        results.push({
          userId: acc?.userId || acc?.id || found?.id || '',
          email: emailKey,
          accessToken: String(acc?.accessToken || acc?.token || ''),
          refreshToken: String(acc?.refreshToken || ''),
          name: found?.name || acc?.name || emailKey.split('@')[0],
          role: found?.role || acc?.role || 'user',
          avatar: found?.avatar || acc?.avatar || '',
          district: found?.district || acc?.district || '',
          panchayath: found?.panchayath || found?.subDistrict || acc?.panchayath || '',
          is_mentor: Boolean(found?.is_mentor || acc?.is_mentor),
          mentor_scope: found?.mentor_scope || acc?.mentor_scope || null,
          mentor_specialty: found?.mentor_specialty || acc?.mentor_specialty || '',
          expired: true,
          suspended: Boolean(found && (found.suspended || found.account_status === 'suspended')),
        });
        continue;
      }
      const pu = publicUser(resolved.user);
      results.push({
        userId: pu.id,
        email: pu.email,
        accessToken: resolved.accessToken,
        refreshToken: resolved.refreshToken,
        name: pu.name,
        role: pu.role,
        avatar: pu.avatar || '',
        district: pu.district || '',
        panchayath: pu.panchayath || pu.subDistrict || '',
        is_mentor: pu.is_mentor,
        mentor_scope: pu.mentor_scope,
        mentor_specialty: pu.mentor_specialty,
        expired: false,
        suspended: false,
      });
    }
    return { body: { accounts: results } };
  });

  route('GET', '/api/health', () => ({ body: { ok: true, blocks: chain.chain.length } }));

  // ----- Auto-Translation EN <-> ML (zero extra npm deps) -----
  const FARM_ML_PHRASES = [
    ['land available', 'ഭൂമി ലഭ്യമാണ്'],
    ['need land', 'ഭൂമി ആവശ്യമാണ്'],
    ['muvandan mango', 'മൂവാണ്ടൻ മാങ്ങ'],
    ['nendran banana', 'നേന്ത്രൻ പഴം'],
    ['tender coconut', 'ഇളനീർ'],
    ['matta rice', 'മട്ട അരി'],
    ['black pepper', 'കുരുമുളക്'],
    ['long beans', 'പയർ'],
    ['cow milk', 'പശുവിൻ പാൽ'],
    ['power tiller', 'പവർ ടില്ലർ'],
    ['drip irrigation', 'തുള്ളി നന'],
    ['organic farming', 'ജൈവകൃഷി'],
    ['organic vegetables', 'ജൈവ പച്ചക്കറികൾ'],
    ['fertile paddy land', 'ഫലഭൂയിഷ്ഠമായ നെൽവയൽ'],
    ['paddy land', 'നെൽവയൽ'],
    ['agri drone spraying', 'കാർഷിക ഡ്രോൺ സ്പ്രേയിംഗ്'],
    ['open to negotiate', 'ചർച്ചയിലൂടെ തീരുമാനിക്കാം'],
    ['road access', 'റോഡ് സൗകര്യം'],
    ['canal irrigation', 'കനാൽ ജലസേചനം'],
    ['well water', 'കിണർ വെള്ളം'],
    ['red soil', 'ചുവന്ന മണ്ണ്'],
    ['harvesting crew', 'കൊയ്ത്ത് സംഘം'],
    ['spraying & drone', 'സ്പ്രേയിംഗും ഡ്രോണും'],
    ['general farm labor', 'സാധാരണ കൃഷിപ്പണി'],
    ['land prep', 'നിലമൊരുക്കൽ'],
    ['per year', 'പ്രതിവർഷം'],
    ['per month', 'പ്രതിമാസം'],
    ['harvesting', 'കൊയ്ത്ത്'],
    ['planting', 'നടീൽ'],
    ['irrigation', 'ജലസേചനം'],
    ['organic', 'ജൈവ'],
    ['certified', 'സ്ഥിരീകരിച്ച'],
    ['fresh', 'ശുദ്ധമായ'],
    ['natural', 'പ്രകൃതിദത്തമായ'],
    ['paddy', 'നെല്ല്'],
    ['rice', 'അരി'],
    ['mango', 'മാങ്ങ'],
    ['banana', 'വാഴപ്പഴം'],
    ['coconut', 'തേങ്ങ'],
    ['pepper', 'കുരുമുളക്'],
    ['tomato', 'തക്കാളി'],
    ['seeds', 'വിത്തുകൾ'],
    ['seed', 'വിത്ത്'],
    ['vegetables', 'പച്ചക്കറികൾ'],
    ['fruits', 'പഴങ്ങൾ'],
    ['grains', 'ധാന്യങ്ങൾ'],
    ['spices', 'സുഗന്ധവ്യഞ്ജനങ്ങൾ'],
    ['dairy', 'പാലുൽപ്പന്നങ്ങൾ'],
    ['tractor', 'ട്രാക്ടർ'],
    ['tiller', 'ടില്ലർ'],
    ['sprayer', 'സ്പ്രേയർ'],
    ['acres', 'ഏക്കർ'],
    ['acre', 'ഏക്കർ'],
    ['cents', 'സെന്റ്'],
    ['cent', 'സെന്റ്'],
    ['workers', 'തൊഴിലാളികൾ'],
    ['worker', 'തൊഴിലാളി'],
    ['available', 'ലഭ്യമാണ്'],
    ['looking for', 'തേടുന്നു'],
    ['near', 'സമീപം'],
    ['with operator', 'ഓപ്പറേറ്ററോടൊപ്പം'],
    ['kerala', 'കേരളം'],
    ['kondotty', 'കൊണ്ടോട്ടി'],
    ['malappuram', 'മലപ്പുറം'],
    ['chalakudy', 'ചാലക്കുടി'],
    ['thrissur', 'തൃശ്ശൂർ'],
    ['ernakulam', 'എറണാകുളം'],
    ['kochi', 'കൊച്ചി'],
    ['alappuzha', 'ആലപ്പുഴ'],
    ['wayanad', 'വയനാട്'],
    ['kozhikode', 'കോഴിക്കോട്'],
    ['palakkad', 'പാലക്കാട്'],
  ];

  const translateByDictionary = (input) => {
    let out = String(input || '');
    for (const [en, ml] of FARM_ML_PHRASES) {
      const re = new RegExp(`\\b${en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
      out = out.replace(re, ml);
    }
    return out;
  };

  route('POST', '/api/translate', async ({ body }) => {
    const text = str(body.text, 'Text', { max: 1500, required: false });
    const from = String(body.from || 'en').slice(0, 8);
    const to = String(body.to || 'ml').slice(0, 8);
    if (!text) return { body: { translatedText: '', source: 'empty' } };
    if (to === 'ml' && /[\u0D00-\u0D7F]/.test(text) && !/[A-Za-z]{3,}/.test(text)) {
      return { body: { translatedText: text, source: 'passthrough' } };
    }

    // 1. Optional Google Cloud Translation API v2
    const gKey = process.env.GOOGLE_TRANSLATE_API_KEY;
    if (gKey) {
      try {
        const ctrl = new AbortController();
        const tm = setTimeout(() => ctrl.abort(), 4500);
        const r = await fetch(`https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(gKey)}`, {
          method: 'POST',
          signal: ctrl.signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ q: text, source: from, target: to, format: 'text' }),
        });
        clearTimeout(tm);
        if (r.ok) {
          const j = await r.json();
          const tr = j?.data?.translations?.[0]?.translatedText;
          if (tr) return { body: { translatedText: tr, source: 'api' } };
        }
      } catch { /* fall through */ }
    }

    // 2. Optional LibreTranslate URL
    const ltUrl = process.env.LIBRETRANSLATE_URL;
    if (ltUrl) {
      try {
        const ctrl = new AbortController();
        const tm = setTimeout(() => ctrl.abort(), 4500);
        const r = await fetch(`${ltUrl.replace(/\/+$/, '')}/translate`, {
          method: 'POST',
          signal: ctrl.signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ q: text, source: from, target: to, format: 'text' }),
        });
        clearTimeout(tm);
        if (r.ok) {
          const j = await r.json();
          if (j?.translatedText) return { body: { translatedText: j.translatedText, source: 'api' } };
        }
      } catch { /* fall through */ }
    }

    // 3. Built-in Kerala farming dictionary fallback (always succeeds offline)
    return { body: { translatedText: translateByDictionary(text), source: 'dictionary' } };
  });

  route('GET', '/api/meta', () => {
    const districts = [...new Set(db.users.map((u) => u.district).filter(Boolean))].sort();
    const subDistricts = [...new Set(db.users.map((u) => u.subDistrict).filter(Boolean))].sort();
    return { body: {
      categories: CATEGORIES, noticeTypes: NOTICE_TYPES, roles: ROLES, districts, subDistricts, interestFields: INTEREST_FIELDS,
      payments: razorpay ? { mode: 'razorpay', testMode: razorpay.testMode, keyId: razorpay.keyId } : { mode: 'wallet' },
    } };
  });

  // ----- marketplace -----
  const productView = (p) => {
    const farmer = db.users.find((u) => u.id === p.farmerId) || {};
    return {
      ...p, photos: p.photos || [], wholeUnits: wholeUnits(p.unit),
      ...(p.youtubeUrl && { youtubeUrl: p.youtubeUrl, youtubeId: p.youtubeId || parseYouTubeId(p.youtubeUrl) }),
      farmerName: farmer.name, farmName: farmer.farmName, farmerAddress: farmer.address,
      sellerRole: farmer.role || 'farmer',
      subDistrict: p.subDistrict || farmer.subDistrict || '',
      place: p.place || farmer.place || '',
      isSeedSeller: p.category === 'Seeds' || farmer.role === 'vendor',
    };
  };

  const normalizeImageUrl = (raw) => {
    const s = String(raw || '').trim();
    if (!s) return '';
    if (s.startsWith('/uploads/') && !s.includes('..')) return s;
    if (/^https?:\/\//i.test(s)) return s.slice(0, 500);
    return '';
  };

  const listProductsHandler = ({ query }) => {
    const q = query.get('q') || '';
    const cat = query.get('category');
    const district = query.get('district');
    const subDistrict = query.get('subDistrict');
    const seedsCorner = query.get('seedsCorner') === '1';
    const farmerId = query.get('farmer');
    const sort = String(query.get('sort') || 'newest').toLowerCase();
    const list = db.products
      .filter((p) => (farmerId ? p.farmerId === farmerId : p.active && p.stock > 0))
      .filter((p) => !cat || p.category === cat)
      .filter((p) => !district || p.district.toLowerCase() === district.toLowerCase())
      .filter((p) => {
        if (!subDistrict && !seedsCorner) return true;
        const seller = db.users.find((u) => u.id === p.farmerId) || {};
        if (subDistrict && (p.subDistrict || seller.subDistrict || '').toLowerCase() !== subDistrict.toLowerCase()) return false;
        if (seedsCorner && p.category !== 'Seeds' && seller.role !== 'vendor') return false;
        return true;
      })
      .filter((p) => matches(q, p.name, p.description, p.district, p.subDistrict || '', userName(p.farmerId) || ''))
      .sort((a, b) => {
        if (sort === 'price_asc') return a.price - b.price;
        if (sort === 'price_desc') return b.price - a.price;
        return b.createdAt - a.createdAt;
      })
      .map(productView);
    return { body: list };
  };

  route('GET', '/api/products', listProductsHandler);
  route('GET', '/api/listings', listProductsHandler);

  route('GET', '/api/products/:id', ({ params }) => {
    const p = db.products.find((x) => x.id === params.id);
    if (!p) throw new HttpError(404, 'Product not found');
    return { body: productView(p) };
  });
  route('GET', '/api/listings/:id', ({ params }) => {
    const p = db.products.find((x) => x.id === params.id);
    if (!p) throw new HttpError(404, 'Product not found');
    const related = db.products
      .filter((x) => x.id !== p.id && x.active && x.stock > 0)
      .sort((a, b) => {
        const aCat = a.category === p.category ? 2 : 0;
        const bCat = b.category === p.category ? 2 : 0;
        const aDist = a.district && p.district && a.district.toLowerCase() === p.district.toLowerCase() ? 1 : 0;
        const bDist = b.district && p.district && b.district.toLowerCase() === p.district.toLowerCase() ? 1 : 0;
        return ((bCat + bDist) - (aCat + aDist)) || (b.createdAt - a.createdAt);
      })
      .slice(0, 4)
      .map(productView);
    return { body: { ...productView(p), related } };
  });

  // ----- Farmland Lease & "Need Land for Farming" Board (/api/farmland) -----
  const farmlandView = (f, viewer) => {
    const owner = db.users.find((u) => u.id === f.ownerId);
    return {
      ...f,
      panchayath: f.panchayath || f.subDistrict || '',
      owner: owner ? community.card(owner) : { id: f.ownerId, name: 'Member', role: 'user', district: f.district || '' },
      mine: Boolean(viewer && (viewer.id === f.ownerId || viewer.role === 'admin')),
    };
  };

  route('GET', '/api/farmland', ({ user, query }) => {
    const type = String(query.get('type') || '').toLowerCase();
    const district = String(query.get('district') || '').trim().toLowerCase();
    const subDistrict = String(query.get('panchayath') || query.get('subDistrict') || '').trim().toLowerCase();
    const q = query.get('q') || '';
    const list = db.farmland_posts
      .filter((f) => !type || f.type === type)
      .filter((f) => !district || String(f.district || '').toLowerCase() === district)
      .filter((f) => !subDistrict || String(f.panchayath || f.subDistrict || '').toLowerCase() === subDistrict)
      .filter((f) => matches(q, f.title, f.area, f.priceText, f.soilWater || '', f.district, f.panchayath || '', f.description || '', userName(f.ownerId) || ''))
      .sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt))
      .map((f) => farmlandView(f, user));
    return { body: list };
  });

  route('POST', '/api/farmland', ({ user, body }) => {
    need(user);
    const type = String(body.type || 'offer').toLowerCase() === 'request' ? 'request' : 'offer';
    const rawPhotos = Array.isArray(body.photos) ? body.photos : [];
    const uploaded = rawPhotos.filter((u) => typeof u === 'string' && db.uploads.some((x) => x.url === u && x.ownerId === user.id && !x.used));
    const photos = uploaded.length ? community.takePhotos(user, uploaded, 2) : [];
    const extImg = normalizeImageUrl(body.photoUrl || body.imageUrl);
    if (extImg && !photos.includes(extImg)) photos.unshift(extImg);
    const panch = str(body.panchayath ?? body.subDistrict ?? user.panchayath ?? user.subDistrict ?? '', 'Sub-District / Panchayath', { max: 80, required: false });
    const now = Date.now();
    const entry = {
      id: id(),
      ownerId: user.id,
      type,
      title: str(body.title, 'Title', { max: 120 }),
      title_ml: str(body.title_ml || '', 'Malayalam title', { max: 160, required: false }),
      area: str(body.area, 'Area / Size', { max: 60 }),
      priceText: str(body.priceText || body.rent || 'Open to Negotiate', 'Price / Budget', { max: 60 }),
      soilWater: str(body.soilWater || '', 'Soil & Water info', { max: 140, required: false }),
      district: str(body.district || user.district, 'District', { max: 60 }),
      subDistrict: panch,
      panchayath: panch,
      description: str(body.description || '', 'Description', { max: 1000, required: false }),
      description_ml: str(body.description_ml || '', 'Malayalam description', { max: 1500, required: false }),
      photos,
      photoUrl: photos[0] || '',
      createdAt: now,
      updatedAt: now,
    };
    db.farmland_posts.push(entry);
    db.save();
    return { status: 201, body: farmlandView(entry, user) };
  });

  const updateFarmlandHandler = ({ user, params, body }) => {
    need(user);
    const entry = db.farmland_posts.find((x) => x.id === params.id);
    if (!entry) throw new HttpError(404, 'Farmland post not found');
    if (entry.ownerId !== user.id && user.role !== 'admin') {
      throw new HttpError(403, 'Only the post owner or an admin can edit this listing');
    }
    if (body.type !== undefined) entry.type = String(body.type).toLowerCase() === 'request' ? 'request' : 'offer';
    if (body.title !== undefined) entry.title = str(body.title, 'Title', { max: 120 });
    if (body.title_ml !== undefined) entry.title_ml = str(body.title_ml, 'Malayalam title', { max: 160, required: false });
    if (body.area !== undefined) entry.area = str(body.area, 'Area / Size', { max: 60 });
    if (body.priceText !== undefined || body.rent !== undefined) entry.priceText = str(body.priceText ?? body.rent, 'Price / Budget', { max: 60 });
    if (body.soilWater !== undefined) entry.soilWater = str(body.soilWater, 'Soil & Water info', { max: 140, required: false });
    if (body.district !== undefined) entry.district = str(body.district, 'District', { max: 60 });
    if (body.panchayath !== undefined || body.subDistrict !== undefined) {
      const panch = str(body.panchayath ?? body.subDistrict ?? '', 'Sub-District / Panchayath', { max: 80, required: false });
      entry.panchayath = panch;
      entry.subDistrict = panch;
    }
    if (body.description !== undefined) entry.description = str(body.description, 'Description', { max: 1000, required: false });
    if (body.description_ml !== undefined) entry.description_ml = str(body.description_ml, 'Malayalam description', { max: 1500, required: false });
    if (Array.isArray(body.photos) && body.photos.length) {
      const fresh = community.takePhotos(user, body.photos.filter((u) => typeof u === 'string' && db.uploads.some((x) => x.url === u && x.ownerId === user.id && !x.used)), 2);
      entry.photos = [...(entry.photos || []), ...fresh].slice(0, 2);
      entry.photoUrl = entry.photos[0] || '';
    }
    if (body.photoUrl !== undefined || body.imageUrl !== undefined) {
      const extImg = normalizeImageUrl(body.photoUrl ?? body.imageUrl);
      if (extImg) {
        entry.photos = [extImg, ...(entry.photos || []).filter((u) => u !== extImg)].slice(0, 2);
        entry.photoUrl = extImg;
      }
    }
    entry.updatedAt = Date.now();
    db.save();
    return { body: farmlandView(entry, user) };
  };
  route('PUT', '/api/farmland/:id', updateFarmlandHandler);
  route('PATCH', '/api/farmland/:id', updateFarmlandHandler);

  route('DELETE', '/api/farmland/:id', ({ user, params }) => {
    need(user);
    const idx = db.farmland_posts.findIndex((x) => x.id === params.id);
    if (idx === -1) throw new HttpError(404, 'Farmland post not found');
    if (db.farmland_posts[idx].ownerId !== user.id && user.role !== 'admin') {
      throw new HttpError(403, 'Only the post owner or an admin can delete this listing');
    }
    db.farmland_posts.splice(idx, 1);
    db.save();
    return { body: { ok: true } };
  });

  const createListingHandler = ({ user, body }) => {
    need(user, 'user', 'farmer', 'vendor', 'mentor', 'admin');
    const category = str(body.category, 'Category');
    if (!CATEGORIES.includes(category)) throw new HttpError(400, 'Unknown category');
    const rawPhotos = Array.isArray(body.photos) ? body.photos : [];
    const uploaded = rawPhotos.filter((u) => typeof u === 'string' && db.uploads.some((x) => x.url === u && x.ownerId === user.id && !x.used));
    const photos = uploaded.length ? community.takePhotos(user, uploaded, 4) : [];
    const extImg = normalizeImageUrl(body.imageUrl);
    if (extImg && !photos.includes(extImg)) photos.unshift(extImg);
    const ytRaw = str(body.youtubeUrl, 'YouTube URL', { max: 300, required: false });
    const youtubeId = ytRaw ? parseYouTubeId(ytRaw) : null;
    if (ytRaw && !youtubeId) throw new HttpError(400, 'Enter a valid YouTube link');
    const titleText = str(body.name || body.title, 'Title', { max: 80 });
    const titleMl = str(body.title_ml || body.name_ml || '', 'Malayalam title', { max: 140, required: false });
    const p = {
      id: id(), farmerId: user.id, name: titleText,
      ...(titleMl && { title_ml: titleMl, name_ml: titleMl }),
      category,
      description: str(body.description, 'Description', { max: 600, required: false }),
      description_ml: str(body.description_ml || '', 'Malayalam description', { max: 1000, required: false }),
      unit: str(body.unit || 'kg', 'Unit', { max: 20 }), price: num(body.price, 'Price', { min: 0.01 }),
      stock: num(body.stock, 'Stock', { min: 0 }), harvestDate: harvestDate(body.harvestDate),
      organic: Boolean(body.organic), photos: photos.slice(0, 4),
      ...(youtubeId && { youtubeUrl: `https://www.youtube.com/watch?v=${youtubeId}`, youtubeId }),
      district: str(body.district || user.district, 'District', { max: 60 }),
      subDistrict: str(body.subDistrict ?? user.subDistrict ?? '', 'Sub-District', { max: 80, required: false }),
      place: str(body.place ?? user.place ?? '', 'Place', { max: 100, required: false }),
      active: body.active !== undefined ? Boolean(body.active) : true, createdAt: Date.now(),
    };
    const block = chain.commit([signTransaction({ type: 'PRODUCT_LISTED', data: {
      productId: p.id, name: p.name, category: p.category, unit: p.unit, price: p.price,
      harvestDate: p.harvestDate, organic: p.organic, district: p.district, farm: user.farmName || user.name,
    } }, wallet(user))]);
    p.listingTx = block.transactions[0].id;
    db.products.push(p);
    db.save();
    return { status: 201, body: productView(p) };
  };
  route('POST', '/api/products', createListingHandler);
  route('POST', '/api/listings', createListingHandler);

  const updateListingHandler = (legacyNotFound = false) => ({ user, body, params }) => {
    need(user);
    const p = db.products.find((x) => x.id === params.id);
    if (!p) throw new HttpError(404, 'Product not found');
    if (p.farmerId !== user.id && user.role !== 'admin') {
      throw new HttpError(legacyNotFound ? 404 : 403, legacyNotFound ? 'Product not found' : 'Only the listing owner or an admin can edit this listing');
    }
    const prevPrice = p.price;
    if (body.name !== undefined || body.title !== undefined) p.name = str(body.name ?? body.title, 'Title', { max: 80 });
    if (body.title_ml !== undefined || body.name_ml !== undefined) {
      const mlTitle = str(body.title_ml ?? body.name_ml ?? '', 'Malayalam title', { max: 140, required: false });
      p.title_ml = mlTitle; p.name_ml = mlTitle;
    }
    if (body.category !== undefined) {
      const cat = str(body.category, 'Category');
      if (!CATEGORIES.includes(cat)) throw new HttpError(400, 'Unknown category');
      p.category = cat;
    }
    if (body.unit !== undefined) p.unit = str(body.unit, 'Unit', { max: 20 });
    if (body.description !== undefined) p.description = str(body.description, 'Description', { max: 600, required: false });
    if (body.description_ml !== undefined) p.description_ml = str(body.description_ml, 'Malayalam description', { max: 1000, required: false });
    if (body.district !== undefined) p.district = str(body.district, 'District', { max: 60 });
    if (body.subDistrict !== undefined) p.subDistrict = str(body.subDistrict, 'Sub-District', { max: 80, required: false });
    if (body.organic !== undefined) p.organic = Boolean(body.organic);
    if (body.price !== undefined) p.price = num(body.price, 'Price', { min: 0.01 });
    if (body.stock !== undefined) p.stock = num(body.stock, 'Stock', { min: 0 });
    if (body.active !== undefined) p.active = Boolean(body.active);
    if (Array.isArray(body.photos) && body.photos.length) {
      const fresh = community.takePhotos(user, body.photos.filter((u) => db.uploads.some((x) => x.url === u && x.ownerId === user.id && !x.used)), 4);
      p.photos = [...(p.photos || []), ...fresh].slice(0, 4);
    }
    if (body.imageUrl !== undefined) {
      const extImg = normalizeImageUrl(body.imageUrl);
      if (extImg) p.photos = [extImg, ...(p.photos || []).filter((u) => u !== extImg)].slice(0, 4);
    }
    if (body.youtubeUrl !== undefined) {
      const ytRaw = str(body.youtubeUrl, 'YouTube URL', { max: 300, required: false });
      const youtubeId = ytRaw ? parseYouTubeId(ytRaw) : null;
      if (ytRaw && !youtubeId) throw new HttpError(400, 'Enter a valid YouTube link');
      if (youtubeId) { p.youtubeUrl = `https://www.youtube.com/watch?v=${youtubeId}`; p.youtubeId = youtubeId; }
      else { delete p.youtubeUrl; delete p.youtubeId; }
    }
    const newHarvest = body.harvestDate === undefined ? p.harvestDate : harvestDate(body.harvestDate);
    if (body.price !== undefined && p.price !== prevPrice) {
      chain.commit([signTransaction({ type: 'PRICE_UPDATED', data: { productId: p.id, price: p.price } }, wallet(user))]);
    }
    if (newHarvest !== (p.harvestDate || '')) {
      p.harvestDate = newHarvest;
      chain.commit([signTransaction({ type: 'HARVEST_DATE_UPDATED', data: { productId: p.id, harvestDate: p.harvestDate } }, wallet(user))]);
    }
    db.save();
    return { body: productView(p) };
  };
  route('PATCH', '/api/products/:id', updateListingHandler(true));
  route('PUT', '/api/listings/:id', updateListingHandler(false));
  route('PATCH', '/api/listings/:id', updateListingHandler(false));

  const deleteListingHandler = ({ user, params }) => {
    need(user);
    const idx = db.products.findIndex((x) => x.id === params.id);
    if (idx === -1) throw new HttpError(404, 'Product not found');
    const p = db.products[idx];
    if (p.farmerId !== user.id && user.role !== 'admin') {
      throw new HttpError(403, 'Only the listing owner or an admin can delete this listing');
    }
    db.products.splice(idx, 1);
    db.save();
    return { body: { ok: true } };
  };
  route('DELETE', '/api/products/:id', deleteListingHandler);
  route('DELETE', '/api/listings/:id', deleteListingHandler);

  // ----- orders (escrow on chain; paid by Razorpay, demo wallet, or COD) -----
  const pushNotif = (userId, title, body, orderId = '') => {
    if (!userId) return;
    db.notifications.unshift({ id: id(), userId, title, body, orderId, read: false, at: Date.now() });
    if (db.notifications.length > 500) db.notifications.length = 500;
  };
  const pushHistory = (orderId, status, note, byUser) => {
    db.order_status_history.push({ orderId, status, note: note || '', by: byUser?.name || 'System', at: Date.now() });
  };
  const orderView = (o) => {
    const items = db.order_items.filter((it) => it.orderId === o.id);
    const statusHistory = db.order_status_history.filter((h) => h.orderId === o.id).sort((a, b) => a.at - b.at);
    const payment = db.payments.find((p) => p.orderId === o.id) || null;
    const seller = db.users.find((u) => u.id === o.farmerId);
    const prod = db.products.find((x) => x.id === o.productId);
    const deleteAfterIso = o.delete_after || (o.status === 'CANCELLED' ? new Date((o.cancelledAt || o.updatedAt || o.createdAt) + CANCEL_DELETE_TTL).toISOString() : null);
    return {
      ...o,
      orderId: o.id,
      delete_after: deleteAfterIso,
      deleteAfter: deleteAfterIso ? new Date(deleteAfterIso).getTime() : null,
      buyerName: o.buyerFullName || userName(o.buyerId),
      farmerName: userName(o.farmerId),
      sellerDistrict: seller?.district || '',
      sellerSubDistrict: seller?.panchayath || seller?.subDistrict || '',
      sellerRole: seller?.role || 'user',
      productPhoto: prod?.photos?.[0] || '',
      productTitleMl: prod?.title_ml || prod?.name_ml || '',
      productName_ml: prod?.title_ml || prod?.name_ml || '',
      productCategory: prod?.category || 'Other',
      productOrganic: Boolean(prod?.organic),
      productIsSeedSeller: Boolean(prod?.category === 'Seeds' || seller?.role === 'vendor'),
      productAvailable: Boolean(prod && prod.active),
      items: items.length ? items : [{ productId: o.productId, productName: o.productName, unit: o.unit, price: o.price, quantity: o.quantity, lineTotal: o.total }],
      statusHistory,
      payment,
    };
  };
  const restock = (o) => {
    const items = db.order_items.filter((it) => it.orderId === o.id);
    if (items.length) {
      for (const it of items) {
        const p = db.products.find((x) => x.id === it.productId);
        if (p) p.stock = Math.round((p.stock + it.quantity) * 100) / 100;
      }
    } else {
      const p = db.products.find((x) => x.id === o.productId);
      if (p) p.stock = Math.round((p.stock + o.quantity) * 100) / 100;
    }
  };
  const record = (o, tx) => {
    const block = chain.commit([tx]);
    o.txs.push({ type: tx.type, id: block.transactions[0].id, block: block.index });
  };

  // Auto-delete cancelled orders after 1 hour while preserving a compact cancellation notice.
  const cleanupCancelledOrders = () => {
    const now = Date.now();
    const toDelete = db.orders.filter((o) => {
      if (o.status !== 'CANCELLED') return false;
      const baseMs = o.delete_after
        ? new Date(o.delete_after).getTime()
        : (o.deleteAfter || ((o.cancelledAt || o.updatedAt || o.createdAt || now) + CANCEL_DELETE_TTL));
      return Number.isFinite(baseMs) && now >= baseMs;
    });
    if (!toDelete.length) return { deletedCount: 0 };
    const removeIds = new Set(toDelete.map((o) => o.id));
    for (const o of toDelete) {
      const shortId = o.id.slice(0, 6).toUpperCase();
      const cancelledWhen = new Date(o.cancelled_at || o.cancelledAt || o.updatedAt || now).toLocaleString('en-IN', {
        day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
      });
      const reasonText = o.cancelReason || o.cancel_reason || 'No reason provided';
      const msg = `Order #${shortId} (${o.productName}, ${o.quantity} ${o.unit}) was cancelled on ${cancelledWhen}. Reason: ${reasonText}. The order record was automatically cleared after 1 hour.`;
      if (o.buyerId) {
        db.notifications.unshift({ id: id(), userId: o.buyerId, type: 'order_cancelled_archive', title: `Cancelled order #${shortId} archived`, body: msg, orderId: o.id, read: false, at: now });
      }
      if (o.farmerId && o.farmerId !== o.buyerId) {
        db.notifications.unshift({ id: id(), userId: o.farmerId, type: 'order_cancelled_archive', title: `Cancelled order #${shortId} archived`, body: msg, orderId: o.id, read: false, at: now });
      }
    }
    if (db.notifications.length > 500) db.notifications.length = 500;
    db.data.orders = db.orders.filter((o) => !removeIds.has(o.id));
    db.data.order_items = db.order_items.filter((it) => !removeIds.has(it.orderId));
    db.data.order_status_history = db.order_status_history.filter((h) => !removeIds.has(h.orderId));
    db.data.payments = db.payments.filter((p) => !removeIds.has(p.orderId));
    db.save();
    return { deletedCount: toDelete.length };
  };

  // Unpaid Razorpay orders hold stock for PENDING_TTL, then are released.
  const sweepPending = () => {
    let changed = false;
    for (const o of db.orders) {
      if (o.status === 'PENDING_PAYMENT' && Date.now() - o.createdAt > PENDING_TTL) {
        o.status = 'EXPIRED'; restock(o); changed = true;
      }
    }
    if (changed) db.save();
    cleanupCancelledOrders();
  };

  // Idempotently mark a Razorpay order as paid and lock funds in on-chain escrow.
  const markPaid = (o, paymentId, method) => {
    if (o.status !== 'PENDING_PAYMENT' && o.status !== 'EXPIRED') return o;
    if (o.status === 'EXPIRED') {
      const p = db.products.find((x) => x.id === o.productId);
      if (p) p.stock = Math.round((p.stock - o.quantity) * 100) / 100;
    }
    const farmer = db.users.find((u) => u.id === o.farmerId);
    const buyer = db.users.find((u) => u.id === o.buyerId);
    record(o, signTransaction({ type: 'ORDER_PAID', data: {
      orderId: o.id, productId: o.productId, quantity: o.quantity, price: o.price, total: o.total,
      buyer: buyer.address, seller: farmer.address, gateway: 'razorpay', paymentRef: sha256(paymentId).slice(0, 16),
    } }));
    Object.assign(o, { status: 'PLACED', paymentId, paymentMethod: method || 'razorpay', paidAt: Date.now() });
    const pay = db.payments.find((p) => p.orderId === o.id);
    if (pay) Object.assign(pay, { status: 'HELD_ESCROW', ref: paymentId, updatedAt: Date.now() });
    pushHistory(o.id, 'PLACED', 'Payment captured & held in escrow', buyer);
    pushNotif(o.farmerId, 'New paid order', `${buyer.name} ordered ${o.productName} (${o.total}).`, o.id);
    db.save();
    return o;
  };

  route('GET', '/api/orders', ({ user }) => {
    need(user, 'user', 'farmer', 'vendor', 'consumer');
    sweepPending();
    const list = ['farmer', 'vendor'].includes(user.role)
      ? db.orders.filter((o) => o.farmerId === user.id && !['PENDING_PAYMENT', 'EXPIRED', 'CANCELLED'].includes(o.status))
      : user.role === 'user'
        ? db.orders.filter((o) => (o.buyerId === user.id || o.farmerId === user.id) && !['EXPIRED', 'CANCELLED'].includes(o.status))
        : db.orders.filter((o) => o.buyerId === user.id && !['EXPIRED', 'CANCELLED'].includes(o.status));
    return { body: list.sort((a, b) => b.createdAt - a.createdAt).map(orderView) };
  });

  route('GET', '/api/orders/buyer', ({ user }) => {
    need(user);
    sweepPending();
    const list = db.orders
      .filter((o) => o.buyerId === user.id && o.status !== 'EXPIRED')
      .sort((a, b) => b.createdAt - a.createdAt)
      .map(orderView);
    return { body: list };
  });

  route('GET', '/api/orders/seller', ({ user }) => {
    need(user, 'user', 'farmer', 'vendor', 'mentor', 'admin');
    sweepPending();
    const list = db.orders
      .filter((o) => o.farmerId === user.id && !['PENDING_PAYMENT', 'EXPIRED'].includes(o.status))
      .sort((a, b) => b.createdAt - a.createdAt)
      .map(orderView);
    const totalSales = Math.round(list.filter((o) => o.status === 'DELIVERED').reduce((s, o) => s + o.total, 0) * 100) / 100;
    const pendingOrders = list.filter((o) => ['PLACED', 'PENDING', 'CONFIRMED', 'PACKED'].includes(o.status)).length;
    const completedOrders = list.filter((o) => o.status === 'DELIVERED').length;
    const activeListings = db.products.filter((p) => p.farmerId === user.id && p.active && p.stock > 0).length;
    return {
      body: {
        orders: list,
        summary: { totalSales, activeListings, pendingOrders, completedOrders },
      },
    };
  });

  route('POST', '/api/orders', async ({ user, body }) => {
    need(user);
    sweepPending();
    const rawItems = Array.isArray(body.items) && body.items.length
      ? body.items
      : [{ productId: body.productId, quantity: body.quantity }];
    const parsedItems = [];
    for (const row of rawItems) {
      const p = db.products.find((x) => x.id === row.productId && x.active);
      if (!p) throw new HttpError(404, 'One or more products are no longer available');
      if (p.farmerId === user.id) throw new HttpError(400, `You cannot buy your own listing (${p.name})`);
      const qty = wholeUnits(p.unit) ? num(row.quantity, 'Quantity', { min: 1, integer: true }) : num(row.quantity, 'Quantity', { min: 0.01 });
      if (qty > p.stock) throw new HttpError(400, `Only ${p.stock} ${p.unit} of ${p.name} in stock`);
      parsedItems.push({ p, qty, lineTotal: Math.round(qty * p.price * 100) / 100 });
    }
    const deliveryFee = body.deliveryFee !== undefined ? Math.max(0, Number(body.deliveryFee) || 0) : 0;
    const subtotal = Math.round(parsedItems.reduce((s, it) => s + it.lineTotal, 0) * 100) / 100;
    const total = Math.round((subtotal + deliveryFee) * 100) / 100;
    const requestedMethod = String(body.paymentMethod || (razorpay ? 'online' : 'wallet')).toLowerCase();
    const isCOD = requestedMethod === 'cod';
    if (razorpay && !isCOD && total < 1) throw new HttpError(400, 'Minimum order value is ₹1');

    const first = parsedItems[0];
    const farmer = db.users.find((u) => u.id === first.p.farmerId);
    const fullAddr = [body.deliveryAddress, body.subDistrict, body.district].filter(Boolean).join(', ');
    const o = {
      id: id(),
      productId: first.p.id,
      productName: parsedItems.length > 1 ? `${first.p.name} + ${parsedItems.length - 1} more` : first.p.name,
      unit: first.p.unit,
      price: first.p.price,
      quantity: first.qty,
      subtotal,
      deliveryFee,
      total,
      buyerId: user.id,
      buyerFullName: str(body.fullName || user.name, 'Full name', { max: 80 }),
      farmerId: farmer.id,
      deliveryAddress: str(fullAddr || body.deliveryAddress, 'Delivery address', { max: 350 }),
      district: str(body.district || '', 'District', { max: 60, required: false }),
      subDistrict: str(body.subDistrict || '', 'Sub-District', { max: 80, required: false }),
      phone: str(body.phone, 'Phone', { max: 20, required: false }),
      paymentMethod: isCOD ? 'COD' : (razorpay ? 'ESCROW' : 'WALLET'),
      status: isCOD ? 'PLACED' : (razorpay ? 'PENDING_PAYMENT' : 'PLACED'),
      createdAt: Date.now(),
      txs: [],
    };

    if (!isCOD && razorpay) {
      const rz = await razorpay.createOrder({ amount: total, receipt: o.id, notes: { orderId: o.id, product: o.productName.slice(0, 200) } });
      o.rzpOrderId = rz.id;
      for (const it of parsedItems) {
        it.p.stock = Math.round((it.p.stock - it.qty) * 100) / 100;
        db.order_items.push({ id: id(), orderId: o.id, productId: it.p.id, productName: it.p.name, unit: it.p.unit, price: it.p.price, quantity: it.qty, lineTotal: it.lineTotal, sellerId: it.p.farmerId });
      }
      db.payments.push({ id: id(), orderId: o.id, method: 'escrow', amount: total, status: 'PENDING', ref: rz.id, at: Date.now() });
      pushHistory(o.id, 'PENDING_PAYMENT', 'Awaiting Razorpay payment', user);
      db.orders.push(o);
      db.save();
      return { status: 201, body: { ...orderView(o), checkout: {
        key: razorpay.keyId, order_id: rz.id, amount: rz.amount, currency: 'INR',
        name: 'root', description: `${o.productName} (${parsedItems.length} item${parsedItems.length === 1 ? '' : 's'})`,
        prefill: { name: o.buyerFullName, email: user.email, contact: o.phone },
      } } };
    }

    if (!isCOD) {
      if (chain.balanceOf(user.address) < total) throw new HttpError(400, 'Insufficient wallet balance');
      record(o, signTransaction({ type: 'ORDER_PLACED', data: {
        orderId: o.id, productId: first.p.id, quantity: first.qty, price: first.p.price, total, seller: farmer.address,
      } }, wallet(user)));
    } else {
      // COD order still gets a verified provenance record on the ledger (no wallet debit).
      const block = chain.commit([signTransaction({ type: 'ORDER_PLACED_COD', data: {
        orderId: o.id, productId: first.p.id, quantity: first.qty, total, seller: farmer.address, paymentMethod: 'COD',
      } }, wallet(user))]);
      o.txs.push({ type: 'ORDER_PLACED_COD', id: block.transactions[0].id, block: block.index });
    }

    for (const it of parsedItems) {
      it.p.stock = Math.round((it.p.stock - it.qty) * 100) / 100;
      db.order_items.push({ id: id(), orderId: o.id, productId: it.p.id, productName: it.p.name, unit: it.p.unit, price: it.p.price, quantity: it.qty, lineTotal: it.lineTotal, sellerId: it.p.farmerId });
    }
    db.payments.push({ id: id(), orderId: o.id, method: isCOD ? 'cod' : 'wallet', amount: total, status: isCOD ? 'PAY_ON_DELIVERY' : 'HELD_ESCROW', ref: o.id, at: Date.now() });
    pushHistory(o.id, 'PLACED', isCOD ? 'Order placed (Cash on Delivery)' : 'Order placed (escrow held)', user);
    pushNotif(o.farmerId, 'New order received', `${o.buyerFullName} ordered ${o.productName} (${isCOD ? 'COD' : 'Escrow'}).`, o.id);
    db.orders.push(o);
    db.save();
    return { status: 201, body: orderView(o) };
  });

  const performBuyerCancel = (o, user, rawReason = '') => {
    if (['PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REJECTED'].includes(o.status)) {
      throw new HttpError(400, `Cannot cancel an order that is already ${o.status.toLowerCase()}`);
    }
    const reason = str(rawReason || '', 'Cancellation reason', { max: 160, required: false });
    const pay = db.payments.find((p) => p.orderId === o.id);
    const wasPaid = (['PLACED', 'CONFIRMED'].includes(o.status) && o.paymentMethod !== 'COD')
      || String(o.payment_status || o.paymentStatus || '').toLowerCase() === 'paid'
      || Boolean(pay && ['HELD_ESCROW', 'CAPTURED', 'PAID'].includes(String(pay.status || '').toUpperCase()));
    const shortId = o.id.slice(0, 6).toUpperCase();
    const now = Date.now();
    restock(o);
    o.status = 'CANCELLED';
    o.cancelledAt = now;
    o.cancelled_at = new Date(now).toISOString();
    o.deleteAfter = now + CANCEL_DELETE_TTL;
    o.delete_after = new Date(now + CANCEL_DELETE_TTL).toISOString();
    o.cancelledBy = user.id;
    o.cancelReason = reason;
    o.cancel_reason = reason;
    o.updatedAt = now;
    if (wasPaid) {
      o.payment_status = 'refund_pending';
      if (pay) pay.status = 'REFUND_PENDING';
    } else if (pay) {
      pay.status = 'CANCELLED';
    }
    pushHistory(o.id, 'CANCELLED', reason ? `Cancelled by buyer: ${reason}` : 'Cancelled by buyer · Stock restored', user);
    pushNotif(
      o.farmerId,
      'Order cancelled by buyer',
      `Order #${shortId} (${o.productName}, ${o.quantity} ${o.unit}) was cancelled by the buyer${reason ? ` — ${reason}` : ''}. Stock restored.`,
      o.id,
    );
    db.save();
    return o;
  };

  route('PATCH', '/api/orders/:id/status', async ({ user, params, body }) => {
    need(user);
    const nextStatus = String(body.status || '').toUpperCase();
    const ALLOWED = ['CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED', 'REJECTED', 'CANCELLED'];
    if (!ALLOWED.includes(nextStatus)) throw new HttpError(400, 'Invalid order status');
    const o = db.orders.find((x) => x.id === params.id);
    if (!o) throw new HttpError(404, 'Order not found');
    const isSeller = o.farmerId === user.id || user.role === 'admin' || ['officer', 'developer'].includes(user.role);
    const isBuyer = o.buyerId === user.id || user.role === 'admin';
    if (!isSeller && !isBuyer) throw new HttpError(403, 'Not authorized for this order');
    if (['CONFIRMED', 'PACKED', 'SHIPPED', 'REJECTED'].includes(nextStatus) && !isSeller) {
      throw new HttpError(403, 'Only the seller can update this status');
    }
    if (nextStatus === 'CANCELLED') {
      if (!isBuyer && !isSeller) throw new HttpError(403, 'Not allowed');
      performBuyerCancel(o, user, body.reason || body.note || '');
      return { body: orderView(o) };
    }
    if (o.status === 'CANCELLED') {
      throw new HttpError(400, 'Cannot update a cancelled order');
    }
    if (nextStatus === 'DELIVERED' && !isBuyer && !isSeller) throw new HttpError(403, 'Not allowed');

    if (nextStatus === 'REJECTED') {
      if (['DELIVERED', 'REJECTED', 'CANCELLED'].includes(o.status)) throw new HttpError(409, `Order is already ${o.status.toLowerCase()}`);
      restock(o);
      const pay = db.payments.find((p) => p.orderId === o.id);
      if (pay && pay.status === 'HELD_ESCROW') pay.status = 'REFUNDED';
    } else if (nextStatus === 'SHIPPED' && o.paymentMethod !== 'COD' && o.txs.every((t) => t.type !== 'ORDER_SHIPPED')) {
      record(o, signTransaction({ type: 'ORDER_SHIPPED', data: { orderId: o.id } }, wallet(user)));
    } else if (nextStatus === 'DELIVERED') {
      if (o.paymentMethod !== 'COD' && o.txs.every((t) => t.type !== 'ORDER_DELIVERED')) {
        record(o, signTransaction({ type: 'ORDER_DELIVERED', data: { orderId: o.id } }, wallet(user)));
      }
      const pay = db.payments.find((p) => p.orderId === o.id);
      if (pay) pay.status = o.paymentMethod === 'COD' ? 'COLLECTED' : 'RELEASED';
    }
    o.status = nextStatus;
    o.updatedAt = Date.now();
    pushHistory(o.id, nextStatus, str(body.note || '', 'Note', { max: 200, required: false }), user);
    pushNotif(
      isSeller ? o.buyerId : o.farmerId,
      `Order ${nextStatus.toLowerCase()}`,
      `Order #${o.id.slice(0, 6).toUpperCase()} (${o.productName}) is now ${nextStatus}.`,
      o.id,
    );
    db.save();
    return { body: orderView(o) };
  });

  route('GET', '/api/notifications', ({ user }) => {
    need(user);
    const list = db.notifications.filter((n) => n.userId === user.id).slice(0, 50);
    return { body: { unread: list.filter((n) => !n.read).length, notifications: list } };
  });

  route('POST', '/api/notifications/read', ({ user }) => {
    need(user);
    db.notifications.filter((n) => n.userId === user.id).forEach((n) => { n.read = true; });
    db.save();
    return { body: { ok: true } };
  });

  // Razorpay Checkout success callback.
  route('POST', '/api/orders/:id/pay', async ({ user, params, body }) => {
    need(user, 'user', 'consumer');
    if (!razorpay) throw new HttpError(400, 'Online payments are not enabled');
    const o = db.orders.find((x) => x.id === params.id && x.buyerId === user.id);
    if (!o) throw new HttpError(404, 'Order not found');
    const paymentId = str(body.razorpay_payment_id, 'Payment id', { max: 64 });
    const ok = body.razorpay_order_id === o.rzpOrderId && razorpay.verifyPaymentSignature({
      orderId: o.rzpOrderId, paymentId, signature: String(body.razorpay_signature || ''),
    });
    if (!ok) throw new HttpError(400, 'Payment verification failed');
    let method = null;
    try { method = (await razorpay.fetchPayment(paymentId)).method || null; } catch { /* non-essential */ }
    return { body: orderView(markPaid(o, paymentId, method)) };
  });

  route('POST', '/api/orders/:id/cancel', ({ user, params, body }) => {
    need(user);
    const o = db.orders.find((x) => x.id === params.id);
    if (!o) throw new HttpError(404, 'Order not found');
    if (o.buyerId !== user.id && user.role !== 'admin') {
      throw new HttpError(403, 'Only the buyer or an admin can cancel this order');
    }
    performBuyerCancel(o, user, body?.reason || body?.note || '');
    return { body: orderView(o) };
  });

  // Razorpay webhook (payment.captured / order.paid) as a backstop if the browser callback is lost.
  route('POST', '/api/razorpay/webhook', ({ body, raw, headers }) => {
    if (!razorpay || !razorpay.verifyWebhook(raw, headers['x-razorpay-signature'])) throw new HttpError(400, 'Invalid signature');
    const pay = body?.payload?.payment?.entity;
    if (pay && ['payment.captured', 'order.paid'].includes(body.event)) {
      const o = db.orders.find((x) => x.rzpOrderId === pay.order_id);
      if (o) markPaid(o, pay.id, pay.method);
    }
    return { body: { ok: true } };
  });

  const transition = (action, { from, to, roles, txType }) => route('POST', `/api/orders/:id/${action}`, async ({ user, params, body }) => {
    need(user, ...roles);
    const isSeller = roles.includes('farmer');
    const o = db.orders.find((x) => x.id === params.id && x[isSeller ? 'farmerId' : 'buyerId'] === user.id);
    if (!o) throw new HttpError(404, 'Order not found');
    if (!from.includes(o.status)) throw new HttpError(409, `Order is ${o.status.toLowerCase().replace('_', ' ')}`);
    const data = { orderId: o.id };
    if (body.note) data.note = str(body.note, 'Note', { max: 200 });
    if (to === 'REJECTED' && o.paymentId) {
      o.status = 'REFUNDING';
      try {
        const r = await razorpay.refund(o.paymentId, o.total, { orderId: o.id });
        o.refundId = r.id;
      } catch (e) {
        o.status = 'PLACED';
        throw new HttpError(502, `Refund failed: ${e.message}`);
      }
    }
    record(o, signTransaction({ type: txType, data }, wallet(user)));
    o.status = to;
    o.updatedAt = Date.now();
    if (to === 'REJECTED') restock(o);
    db.save();
    return { body: orderView(o) };
  });
  transition('ship', { from: ['PLACED'], to: 'SHIPPED', roles: ['user', 'farmer', 'vendor'], txType: 'ORDER_SHIPPED' });
  transition('reject', { from: ['PLACED'], to: 'REJECTED', roles: ['user', 'farmer', 'vendor'], txType: 'ORDER_REJECTED' });
  transition('deliver', { from: ['SHIPPED'], to: 'DELIVERED', roles: ['user', 'consumer'], txType: 'ORDER_DELIVERED' });

  // ----- ledger explorer -----
  route('GET', '/api/chain', ({ query }) => {
    const limit = Math.min(Number(query.get('limit')) || 20, 100);
    const blocks = chain.chain.slice(-limit).reverse().map((b) => ({
      index: b.index, hash: b.hash, previousHash: b.previousHash, nonce: b.nonce, timestamp: b.timestamp,
      transactions: b.transactions.map(({ publicKey, ...tx }) => tx),
    }));
    return { body: { height: chain.chain.length, difficulty: chain.difficulty, blocks } };
  });
  route('GET', '/api/chain/verify', () => ({ body: chain.verify() }));
  route('GET', '/api/trace/:productId', ({ params }) => {
    const pid = params.productId;
    const orderIds = new Set(db.orders.filter((o) => o.productId === pid).map((o) => o.id));
    const txs = chain.transactionsWhere((tx) => tx.data && (tx.data.productId === pid || orderIds.has(tx.data.orderId)))
      .map(({ publicKey, ...tx }) => tx);
    return { body: txs };
  });

  // ----- Krishibhavan inbox & officer dashboard -----
  const noticeView = (n, u) => ({ ...n, officerName: userName(n.officerId), read: Boolean(u && (db.reads[u.id] || []).includes(n.id)) });

  route('GET', '/api/officer/stats', ({ user }) => {
    if (!isOfficerOrAdmin(user)) throw new HttpError(403, 'Only officer/admin accounts can do this');
    const recipients = db.users.filter((u) => ['user', 'farmer', 'mentor', 'vendor'].includes(u.role));
    const unreadOutreach = db.notices.reduce((sum, n) => {
      const target = recipients.filter((u) => n.district === 'ALL' || u.district.toLowerCase() === n.district.toLowerCase());
      return sum + target.filter((u) => !(db.reads[u.id] || []).includes(n.id)).length;
    }, 0);
    return { body: {
      farmers: db.users.filter((u) => u.role === 'farmer').length,
      vendors: db.users.filter((u) => u.role === 'vendor').length,
      mentors: db.users.filter((u) => community.isMentorEligible(u)).length,
      totalUsers: db.users.length,
      activeListings: db.products.filter((p) => p.active && p.stock > 0).length,
      totalOrders: db.orders.length,
      notices: db.notices.length,
      alerts: db.notices.filter((n) => n.type === 'alert').length,
      unreadOutreach,
      workListings: db.workers.filter((w) => w.status === 'open').length,
    } };
  });

  route('GET', '/api/notices', ({ user, query }) => {
    need(user, 'user', 'farmer', 'officer', 'mentor', 'vendor');
    const type = query.get('type');
    let list = db.notices;
    if (user.role === 'officer') list = list.filter((n) => n.officerId === user.id);
    else list = list.filter((n) => n.district === 'ALL' || n.district.toLowerCase() === user.district.toLowerCase());
    if (type) list = list.filter((n) => n.type === type);
    list = [...list].sort((a, b) => (b.pinned - a.pinned) || (b.createdAt - a.createdAt)).map((n) => noticeView(n, user));
    return { body: { notices: list, unread: list.filter((n) => !n.read).length } };
  });

  route('POST', '/api/notices', ({ user, body }) => {
    need(user, 'officer');
    const type = str(body.type, 'Type');
    if (!NOTICE_TYPES.includes(type)) throw new HttpError(400, 'Unknown notice type');
    const photos = body.posterUrl ? community.takePhotos(user, [body.posterUrl], 1) : [];
    const titleMl = str(body.title_ml || '', 'Malayalam title', { max: 180, required: false });
    const bodyMl = str(body.body_ml || '', 'Malayalam message', { max: 5000, required: false });
    const n = {
      id: id(), officerId: user.id, office: `Krishibhavan, ${user.district}`, type,
      title: str(body.title, 'Title', { max: 120 }), body: str(body.body, 'Message', { max: 4000 }),
      ...(titleMl && { title_ml: titleMl }), ...(bodyMl && { body_ml: bodyMl }),
      district: body.allDistricts ? 'ALL' : user.district, deadline: str(body.deadline, 'Deadline', { max: 20, required: false }),
      link: str(body.link, 'Link', { max: 300, required: false }), pinned: Boolean(body.pinned),
      ...(photos[0] && { posterUrl: photos[0] }), createdAt: Date.now(),
    };
    if (n.link && !/^https?:\/\//i.test(n.link)) throw new HttpError(400, 'Link must start with http:// or https://');
    db.notices.push(n);
    if (body.publishToFeed) {
      const feedMl = (titleMl || bodyMl) ? `${titleMl || n.title}\n\n${bodyMl || n.body}${n.deadline ? `\nഅവസാന തീയതി: ${n.deadline}` : ''}` : '';
      db.posts.push({
        id: id(), authorId: user.id, type: 'official', pinned: n.pinned, noticeId: n.id,
        district: n.district, tags: ['Krishi Bhavan', type],
        text: `${n.title}\n\n${n.body}${n.deadline ? `\nApply by: ${n.deadline}` : ''}`,
        ...(feedMl && { text_ml: feedMl }),
        photos, likes: [], comments: [], createdAt: n.createdAt,
      });
    }
    db.save();
    return { status: 201, body: noticeView(n, user) };
  });

  route('POST', '/api/notices/:id/read', ({ user, params }) => {
    need(user, 'user', 'farmer', 'mentor', 'vendor');
    const r = (db.reads[user.id] = db.reads[user.id] || []);
    if (!r.includes(params.id)) { r.push(params.id); db.save(); }
    return { body: { ok: true } };
  });

  // Public stories feed (latest Krishi Bhavan updates shown in the Stories bar).
  route('GET', '/api/stories', ({ user, query }) => {
    const district = query.get('district') || (user && !['officer', 'admin', 'developer'].includes(user.role) ? user.district : '');
    const list = db.notices
      .filter((n) => !district || n.district === 'ALL' || n.district.toLowerCase() === district.toLowerCase())
      .sort((a, b) => (b.pinned - a.pinned) || (b.createdAt - a.createdAt))
      .slice(0, 12)
      .map((n) => noticeView(n, user));
    return { body: list };
  });

  // ----- knowledge hub -----
  const knowledgeWithSettings = (k) => {
    const override = db.settings.learnVideos?.[k.id];
    if (!override) return k;
    const ytId = parseYouTubeId(override);
    return { ...k, videoUrl: ytId ? `https://www.youtube-nocookie.com/embed/${ytId}` : k.videoUrl, youtubeUrl: ytId ? `https://www.youtube.com/watch?v=${ytId}` : undefined, youtubeId: ytId || undefined };
  };
  route('GET', '/api/knowledge', ({ query }) => {
    const q = (query.get('q') || '').toLowerCase();
    const type = query.get('type');
    return { body: knowledge
      .filter((k) => !type || k.type === type)
      .filter((k) => !q || [k.title, k.crop, k.summary, k.tags.join(' '), k.body.join(' ')].join(' ').toLowerCase().includes(q))
      .map(knowledgeWithSettings)
      .map(({ body, ...k }) => k) };
  });
  route('GET', '/api/knowledge/:id', ({ params }) => {
    const k = knowledge.find((x) => x.id === params.id);
    if (!k) throw new HttpError(404, 'Article not found');
    return { body: knowledgeWithSettings(k) };
  });

  // ----- UI settings & developer control panel -----
  const publicSettings = () => ({
    tagline: db.settings.tagline,
    bannerText: db.settings.bannerText,
    bannerActive: Boolean(db.settings.bannerActive),
    learnVideos: db.settings.learnVideos || {},
    featuredVideos: db.settings.featuredVideos || [],
  });

  const cleanFeaturedVideos = (rawList) => {
    if (!Array.isArray(rawList)) throw new HttpError(400, 'Featured videos must be a list');
    if (rawList.length > 24) throw new HttpError(400, 'Up to 24 featured videos allowed');
    return rawList.map((item, idx) => {
      if (!item || typeof item !== 'object') throw new HttpError(400, `Invalid video entry at #${idx + 1}`);
      const title = str(item.title, 'Video title', { max: 140 });
      const topic = str(item.topic || 'Agriculture', 'Topic', { max: 40, required: false }) || 'Agriculture';
      const channel = str(item.channel || '', 'Channel', { max: 60, required: false });
      const ytRaw = str(item.youtubeUrl || item.url || '', 'YouTube URL', { max: 300 });
      const ytId = parseYouTubeId(ytRaw);
      if (!ytId) throw new HttpError(400, `Invalid YouTube URL for "${title}"`);
      return {
        id: item.id && typeof item.id === 'string' ? item.id.slice(0, 40) : id(),
        topic, title, channel,
        youtubeUrl: `https://www.youtube.com/watch?v=${ytId}`,
        youtubeId: ytId,
      };
    });
  };

  route('GET', '/api/settings', () => ({ body: publicSettings() }));

  route('PUT', '/api/featured-videos', ({ user, body }) => {
    need(user, 'officer', 'admin', 'developer');
    const next = cleanFeaturedVideos(body.videos);
    db.data.settings = { ...publicSettings(), featuredVideos: next };
    db.save();
    return { body: { featuredVideos: next } };
  });

  route('POST', '/api/featured-videos', ({ user, body }) => {
    need(user, 'officer', 'admin', 'developer');
    const [entry] = cleanFeaturedVideos([body]);
    const list = [...(db.settings.featuredVideos || [])];
    list.unshift(entry);
    db.data.settings = { ...publicSettings(), featuredVideos: list.slice(0, 24) };
    db.save();
    return { status: 201, body: { video: entry, featuredVideos: db.data.settings.featuredVideos } };
  });

  route('DELETE', '/api/featured-videos/:id', ({ user, params }) => {
    need(user, 'officer', 'admin', 'developer');
    const list = (db.settings.featuredVideos || []).filter((v) => v.id !== params.id);
    db.data.settings = { ...publicSettings(), featuredVideos: list };
    db.save();
    return { body: { featuredVideos: list } };
  });

  // Dynamic Kerala districts & Panchayaths / Local Bodies backed by the database.
  const locationsPayload = () => {
    const byDist = new Map();
    for (const lb of db.local_bodies) {
      if (!byDist.has(lb.district)) byDist.set(lb.district, []);
      byDist.get(lb.district).push({ id: lb.id, district: lb.district, name: lb.name, type: lb.type || 'Panchayath / Block' });
    }
    const map = {};
    const districts = [];
    for (const [name, localBodies] of byDist.entries()) {
      const sorted = localBodies.sort((a, b) => a.name.localeCompare(b.name));
      map[name] = sorted.map((x) => x.name);
      districts.push({ name, localBodies: sorted });
    }
    districts.sort((a, b) => a.name.localeCompare(b.name));
    return { districts, map, localBodies: db.local_bodies };
  };

  route('GET', '/api/locations', () => ({ body: locationsPayload() }));

  // Public user accounts can also list products on the Marketplace.
  route('GET', '/api/officer/farmers', ({ user, query }) => {
    if (!isOfficerOrAdmin(user)) throw new HttpError(403, 'Only Krishi Bhavan officers or admins can access this');
    const q = String(query.get('q') || '').trim().toLowerCase();
    const targetDist = isAdmin(user) ? (query.get('district') || '') : (user.district || '');
    const targetPanch = isAdmin(user) ? (query.get('panchayath') || '') : (user.panchayath || user.subDistrict || '');
    const list = db.users
      .filter((u) => tierOf(u.role) === 'user')
      .filter((u) => !targetDist || (u.district || '').toLowerCase() === targetDist.toLowerCase())
      .filter((u) => !targetPanch || (u.panchayath || u.subDistrict || '').toLowerCase() === targetPanch.toLowerCase())
      .filter((u) => !q || matches(q, u.name, u.email, u.crops || [], u.farmName || '', u.district, u.panchayath || u.subDistrict || ''))
      .map((u) => ({
        ...publicUser(u),
      }));
    return { body: { scope: { district: targetDist || 'ALL', panchayath: targetPanch || 'ALL' }, farmers: list } };
  });

  route('POST', '/api/officer/mentors/:userId', ({ user, params, body }) => {
    if (!isOfficerOrAdmin(user)) throw new HttpError(403, 'Only Krishi Bhavan officers or admins can promote mentors');
    const target = db.users.find((u) => u.id === params.userId);
    if (!target) throw new HttpError(404, 'User not found');
    const offDist = (user.district || '').toLowerCase();
    const offPanch = (user.panchayath || user.subDistrict || '').toLowerCase();
    if (!isAdmin(user)) {
      const sameDist = !offDist || (target.district || '').toLowerCase() === offDist;
      const samePanch = !offPanch || (target.panchayath || target.subDistrict || '').toLowerCase() === offPanch;
      if (!sameDist || !samePanch) {
        throw new HttpError(403, 'Officers can only promote farmers inside their assigned Panchayath');
      }
    }
    const want = Boolean(body.is_mentor);
    target.is_mentor = want;
    target.mentor_scope = want ? 'panchayath' : null;
    target.mentor_specialty = want ? str(body.specialty || body.mentor_specialty || '', 'Specialty', { max: 60, required: false }) : '';
    db.save();
    return { body: publicUser(target) };
  });

  // ----- Developer / Admin Control Panel (/api/admin/*) — strict role === 'admin' -----
  route('GET', '/api/admin/overview', ({ user }) => {
    requireAdmin(user);
    const integrity = chain.verify();
    const commentCount = db.posts.reduce((sum, p) => sum + (Array.isArray(p.comments) ? p.comments.length : 0), 0);
    const pendingOrders = db.orders.filter((o) => !['DELIVERED', 'REJECTED', 'CANCELLED', 'EXPIRED'].includes(o.status)).length;
    return {
      body: {
        ok: true,
        summary: {
          totalUsers: db.users.length,
          officers: db.users.filter((u) => u.role === 'officer').length,
          panchayaths: db.local_bodies.length,
          postsAndVideos: db.posts.length + db.videos.length,
          posts: db.posts.length,
          videos: db.videos.length,
          stories: db.notices.length,
          comments: commentCount,
          listings: db.products.length,
          activeListings: db.products.filter((p) => p.active && p.stock > 0).length,
          flaggedListings: db.products.filter((p) => p.flagged).length,
          orders: db.orders.length,
          pendingOrders,
          mentors: db.users.filter((u) => u.is_mentor || u.role === 'mentor').length,
        },
        chain: { height: chain.chain.length, difficulty: chain.difficulty, valid: integrity.valid, reason: integrity.reason || null },
        payments: razorpay ? { mode: 'razorpay', testMode: razorpay.testMode, keyConfigured: true } : { mode: 'wallet', testMode: true, keyConfigured: false },
        settings: publicSettings(),
      },
    };
  });

  route('GET', '/api/admin/locations', ({ user }) => {
    requireAdmin(user);
    return { body: locationsPayload() };
  });

  route('POST', '/api/admin/locations', ({ user, body }) => {
    requireAdmin(user);
    const district = str(body.district, 'District', { max: 60 });
    const name = str(body.name, 'Panchayath / Sub-District name', { max: 80 });
    const type = str(body.type || 'Panchayath', 'Type', { max: 40, required: false }) || 'Panchayath';
    if (db.local_bodies.some((x) => x.district.toLowerCase() === district.toLowerCase() && x.name.toLowerCase() === name.toLowerCase())) {
      throw new HttpError(409, 'This Panchayath already exists under ' + district);
    }
    const entry = { id: `lb_${id()}`, district, name, type };
    db.local_bodies.push(entry);
    logAudit(user, 'location.created', 'local_bodies', entry.id, { district, name, type });
    db.save();
    return { status: 201, body: entry };
  });

  const updateLocationHandler = ({ user, params, body }) => {
    requireAdmin(user);
    const entry = db.local_bodies.find((x) => x.id === params.id);
    if (!entry) throw new HttpError(404, 'Location not found');
    const prev = { district: entry.district, name: entry.name };
    if (body.district !== undefined) entry.district = str(body.district, 'District', { max: 60 });
    if (body.name !== undefined) entry.name = str(body.name, 'Name', { max: 80 });
    if (body.type !== undefined) entry.type = str(body.type, 'Type', { max: 40, required: false }) || 'Panchayath';
    logAudit(user, 'location.updated', 'local_bodies', entry.id, { prev, next: { district: entry.district, name: entry.name, type: entry.type } });
    db.save();
    return { body: entry };
  };
  route('PUT', '/api/admin/locations/:id', updateLocationHandler);
  route('PATCH', '/api/admin/locations/:id', updateLocationHandler);

  route('DELETE', '/api/admin/locations/:id', ({ user, params }) => {
    requireAdmin(user);
    const idx = db.local_bodies.findIndex((x) => x.id === params.id);
    if (idx === -1) throw new HttpError(404, 'Location not found');
    const [removed] = db.local_bodies.splice(idx, 1);
    logAudit(user, 'location.deleted', 'local_bodies', removed.id, { district: removed.district, name: removed.name });
    db.save();
    return { body: { ok: true } };
  });

  route('GET', '/api/admin/officers', ({ user }) => {
    requireAdmin(user);
    const list = db.users.filter((u) => u.role === 'officer').map(publicUser);
    return { body: list };
  });

  route('POST', '/api/admin/officers', async ({ user, body }) => {
    requireAdmin(user);
    const email = str(body.email, 'Email').toLowerCase();
    const district = str(body.district, 'District', { max: 60 });
    const panchayath = str(body.panchayath ?? body.subDistrict ?? '', 'Panchayath', { max: 80 });
    let target = db.users.find((u) => u.email === email);
    if (target) {
      target.role = 'officer';
      target.district = district;
      target.panchayath = panchayath;
      target.subDistrict = panchayath;
      target.suspended = false;
      target.account_status = 'active';
      if (body.name) target.name = str(body.name, 'Name', { max: 80 });
      if (body.password) {
        const pw = str(body.password, 'Password', { normalize: false });
        if (pw.length < 6) throw new HttpError(400, 'Password must be at least 6 characters');
        target.password = hashPassword(pw);
      }
      logAudit(user, 'officer.assigned', 'user_roles', target.id, { email, district, panchayath });
      db.save();
      const sbSync = await ensureAuthUser({ email, password: body.password || undefined, name: target.name, role: 'officer', district, panchayath });
      if (sbSync.id && !target.supabaseId) { target.supabaseId = sbSync.id; db.save(); }
      return { status: 200, body: { ...publicUser(target), supabaseSynced: Boolean(sbSync.ok) } };
    }
    const password = str(body.password, 'Password', { normalize: false });
    if (password.length < 6) throw new HttpError(400, 'Password must be at least 6 characters');
    const w = createWallet();
    const name = str(body.name, 'Name', { max: 80 });
    target = {
      id: id(),
      name,
      email,
      role: 'officer',
      district,
      panchayath,
      subDistrict: panchayath,
      place: 'Krishi Bhavan',
      suspended: false,
      account_status: 'active',
      password: hashPassword(password),
      createdAt: Date.now(),
      ...w,
    };
    const sbSync = await ensureAuthUser({ email, password, name, role: 'officer', district, panchayath });
    if (sbSync.id) target.supabaseId = sbSync.id;
    db.users.push(target);
    logAudit(user, 'officer.created', 'officer_profiles', target.id, { email, name, district, panchayath, supabaseSynced: Boolean(sbSync.ok) });
    db.save();
    return { status: 201, body: { ...publicUser(target), supabaseSynced: Boolean(sbSync.ok) } };
  });

  const updateOfficerHandler = async ({ user, params, body }) => {
    requireAdmin(user);
    const target = db.users.find((u) => u.id === params.id && u.role === 'officer');
    if (!target) throw new HttpError(404, 'Officer not found');
    if (body.district !== undefined) target.district = str(body.district, 'District', { max: 60 });
    if (body.panchayath !== undefined || body.subDistrict !== undefined) {
      const pVal = str(body.panchayath ?? body.subDistrict ?? '', 'Panchayath', { max: 80 });
      target.panchayath = pVal;
      target.subDistrict = pVal;
    }
    if (body.name !== undefined) target.name = str(body.name, 'Name', { max: 80 });
    if (body.suspended !== undefined) {
      target.suspended = Boolean(body.suspended);
      target.account_status = target.suspended ? 'suspended' : 'active';
    }
    let resetPassword = '';
    if (body.password) {
      resetPassword = str(body.password, 'Password', { normalize: false });
      if (resetPassword.length < 6) throw new HttpError(400, 'Password must be at least 6 characters');
      target.password = hashPassword(resetPassword);
    }
    logAudit(user, resetPassword ? 'officer.password_reset' : (body.suspended !== undefined ? (target.suspended ? 'officer.suspended' : 'officer.reactivated') : 'officer.reassigned'), 'officer_profiles', target.id, {
      email: target.email, district: target.district, panchayath: target.panchayath, suspended: target.suspended,
    });
    db.save();
    ensureAuthUser({
      email: target.email,
      password: resetPassword || undefined,
      name: target.name,
      role: 'officer',
      district: target.district,
      panchayath: target.panchayath,
      suspended: Boolean(target.suspended),
    }).catch(() => {});
    return { body: publicUser(target) };
  };
  route('PUT', '/api/admin/officers/:id', updateOfficerHandler);
  route('PATCH', '/api/admin/officers/:id', updateOfficerHandler);

  route('DELETE', '/api/admin/officers/:id', ({ user, params, query }) => {
    requireAdmin(user);
    const idx = db.users.findIndex((u) => u.id === params.id && u.role === 'officer');
    if (idx === -1) throw new HttpError(404, 'Officer not found');
    const target = db.users[idx];
    if (query.get('hard') === '1') {
      db.users.splice(idx, 1);
      logAudit(user, 'officer.deleted', 'profiles', target.id, { email: target.email, district: target.district });
      db.save();
      return { body: { ok: true, deleted: true } };
    }
    target.role = 'user';
    logAudit(user, 'officer.removed', 'user_roles', target.id, { email: target.email, district: target.district, panchayath: target.panchayath });
    db.save();
    return { body: { ok: true, user: publicUser(target) } };
  });

  route('GET', '/api/admin/users', ({ user, query }) => {
    requireAdmin(user);
    const q = String(query.get('q') || '').trim().toLowerCase();
    const district = String(query.get('district') || '').trim().toLowerCase();
    const panchayath = String(query.get('panchayath') || '').trim().toLowerCase();
    const role = String(query.get('role') || '').trim().toLowerCase();
    const list = db.users
      .filter((u) => (u.role || '').toLowerCase() !== 'admin' && tierOf(u.role) !== 'admin')
      .filter((u) => !district || (u.district || '').toLowerCase() === district)
      .filter((u) => !panchayath || (u.panchayath || u.subDistrict || '').toLowerCase() === panchayath)
      .filter((u) => !role || (u.role || '').toLowerCase() === role || tierOf(u.role) === role)
      .filter((u) => !q || matches(q, u.name, u.email, u.crops || [], u.district, u.panchayath || u.subDistrict || '', u.role))
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      .map(publicUser);
    return { body: list };
  });

  route('PATCH', '/api/admin/users/:id', ({ user, params, body }) => {
    requireAdmin(user);
    const target = db.users.find((u) => u.id === params.id);
    if (!target) throw new HttpError(404, 'User not found');
    const changes = {};
    if (body.role !== undefined) {
      const nextRole = str(body.role, 'Role');
      if (!ROLES.includes(nextRole)) throw new HttpError(400, 'Invalid role');
      if (target.id === user.id && nextRole !== 'admin') throw new HttpError(400, 'You cannot remove your own admin role');
      target.role = nextRole;
      changes.role = nextRole;
    }
    if (body.district !== undefined) { target.district = str(body.district, 'District', { max: 60 }); changes.district = target.district; }
    if (body.panchayath !== undefined || body.subDistrict !== undefined) {
      const pVal = str(body.panchayath ?? body.subDistrict ?? '', 'Panchayath', { max: 80, required: false });
      target.panchayath = pVal; target.subDistrict = pVal; changes.panchayath = pVal;
    }
    if (body.suspended !== undefined) {
      if (target.id === user.id && body.suspended) throw new HttpError(400, 'You cannot suspend your own admin account');
      target.suspended = Boolean(body.suspended);
      target.account_status = target.suspended ? 'suspended' : 'active';
      changes.suspended = target.suspended;
    }
    if (body.is_mentor !== undefined) {
      const want = Boolean(body.is_mentor);
      target.is_mentor = want;
      target.mentor_scope = want ? (body.mentor_scope === 'panchayath' || body.scope === 'panchayath' ? 'panchayath' : 'district') : null;
      target.mentor_specialty = want ? str(body.mentor_specialty ?? body.specialty ?? '', 'Specialty', { max: 60, required: false }) : '';
      changes.is_mentor = want;
      changes.mentor_scope = target.mentor_scope;
      changes.mentor_specialty = target.mentor_specialty;
    }
    logAudit(user, changes.is_mentor !== undefined ? (changes.is_mentor ? 'mentor.promoted' : 'mentor.removed') : (changes.suspended !== undefined ? (changes.suspended ? 'user.suspended' : 'user.reactivated') : 'user.updated'), 'profiles', target.id, { email: target.email, ...changes });
    db.save();
    return { body: publicUser(target) };
  });

  route('DELETE', '/api/admin/users/:id', ({ user, params }) => {
    requireAdmin(user);
    const idx = db.users.findIndex((u) => u.id === params.id);
    if (idx === -1) throw new HttpError(404, 'User not found');
    const target = db.users[idx];
    if (target.id === user.id) throw new HttpError(400, 'You cannot delete your own admin account');
    db.users.splice(idx, 1);
    logAudit(user, 'user.deleted', 'profiles', target.id, { email: target.email, name: target.name, role: target.role });
    db.save();
    return { body: { ok: true } };
  });

  route('POST', '/api/admin/mentors/:userId', ({ user, params, body }) => {
    requireAdmin(user);
    const target = db.users.find((u) => u.id === params.userId);
    if (!target) throw new HttpError(404, 'User not found');
    const want = Boolean(body.is_mentor);
    target.is_mentor = want;
    target.mentor_scope = want ? (body.scope === 'panchayath' ? 'panchayath' : 'district') : null;
    target.mentor_specialty = want ? str(body.specialty || body.mentor_specialty || '', 'Specialty', { max: 60, required: false }) : '';
    logAudit(user, want ? 'mentor.promoted' : 'mentor.removed', 'profiles', target.id, { email: target.email, scope: target.mentor_scope, specialty: target.mentor_specialty });
    db.save();
    return { body: publicUser(target) };
  });

  route('GET', '/api/admin/content', ({ user, query }) => {
    requireAdmin(user);
    const q = String(query.get('q') || '').trim().toLowerCase();
    const posts = db.posts
      .map((p) => {
        const author = db.users.find((u) => u.id === p.authorId);
        return {
          id: p.id, type: p.type || 'update', text: p.text || '', pinned: Boolean(p.pinned),
          district: p.district || '', tags: p.tags || [], youtubeId: p.youtubeId || '',
          mediaUrl: p.mediaUrl || '', authorName: author?.name || 'Unknown', authorEmail: author?.email || '',
          commentsCount: Array.isArray(p.comments) ? p.comments.length : 0,
          likesCount: Array.isArray(p.likes) ? p.likes.length : 0,
          createdAt: p.createdAt || 0,
        };
      })
      .filter((p) => !q || matches(q, p.text, p.authorName, p.authorEmail, p.district, p.tags))
      .sort((a, b) => (b.pinned - a.pinned) || (b.createdAt - a.createdAt));

    const comments = [];
    for (const p of db.posts) {
      for (const c of (p.comments || [])) {
        const author = db.users.find((u) => u.id === c.authorId);
        const row = {
          id: c.id, postId: p.id, postExcerpt: String(p.text || '').slice(0, 70),
          text: c.text || '', authorName: author?.name || 'Unknown', createdAt: c.createdAt || 0,
        };
        if (!q || matches(q, row.text, row.authorName, row.postExcerpt)) comments.push(row);
      }
    }
    comments.sort((a, b) => b.createdAt - a.createdAt);

    const videos = db.videos
      .filter((v) => !q || matches(q, v.title, v.channelTitle, v.category, v.tags || [], v.videoId))
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      .slice(0, 120);

    const stories = db.notices
      .map((n) => ({ ...n, officerName: userName(n.officerId) || 'Krishi Bhavan' }))
      .filter((n) => !q || matches(q, n.title, n.body, n.district, n.type, n.officerName))
      .sort((a, b) => (b.pinned - a.pinned) || (b.createdAt - a.createdAt));

    return { body: { posts, videos, stories, comments: comments.slice(0, 100) } };
  });

  route('PATCH', '/api/admin/content/:kind/:id', ({ user, params, body }) => {
    requireAdmin(user);
    const { kind, id: targetId } = params;
    if (kind === 'story' || kind === 'notice') {
      const n = db.notices.find((x) => x.id === targetId);
      if (!n) throw new HttpError(404, 'Story / notice not found');
      if (body.pinned !== undefined) n.pinned = Boolean(body.pinned);
      const linked = db.posts.find((p) => p.noticeId === n.id);
      if (linked && body.pinned !== undefined) linked.pinned = Boolean(body.pinned);
      logAudit(user, n.pinned ? 'story.pinned' : 'story.unpinned', 'notices', n.id, { title: n.title });
      db.save();
      return { body: n };
    }
    if (kind === 'post') {
      const p = db.posts.find((x) => x.id === targetId);
      if (!p) throw new HttpError(404, 'Post not found');
      if (body.pinned !== undefined) p.pinned = Boolean(body.pinned);
      logAudit(user, p.pinned ? 'post.pinned' : 'post.unpinned', 'posts', p.id, { text: String(p.text || '').slice(0, 60) });
      db.save();
      return { body: { id: p.id, pinned: p.pinned } };
    }
    throw new HttpError(400, 'Unsupported content type');
  });

  const deleteContent = (user, kind, targetId, postId = '') => {
    if (kind === 'post') {
      const idx = db.posts.findIndex((p) => p.id === targetId);
      if (idx === -1) throw new HttpError(404, 'Post not found');
      const [removed] = db.posts.splice(idx, 1);
      logAudit(user, 'post.deleted', 'posts', targetId, { text: String(removed.text || '').slice(0, 80) });
      db.save();
      return { ok: true, kind };
    }
    if (kind === 'video') {
      const idx = db.videos.findIndex((v) => v.videoId === targetId || v.id === targetId);
      if (idx === -1) throw new HttpError(404, 'Video not found');
      const [removed] = db.videos.splice(idx, 1);
      logAudit(user, 'video.deleted', 'videos', removed.videoId || targetId, { title: removed.title });
      db.save();
      return { ok: true, kind };
    }
    if (kind === 'story' || kind === 'notice') {
      const idx = db.notices.findIndex((n) => n.id === targetId);
      if (idx === -1) throw new HttpError(404, 'Story / notice not found');
      const [removed] = db.notices.splice(idx, 1);
      db.data.posts = db.posts.filter((p) => p.noticeId !== targetId);
      logAudit(user, 'story.deleted', 'notices', targetId, { title: removed.title });
      db.save();
      return { ok: true, kind };
    }
    if (kind === 'comment') {
      const post = postId ? db.posts.find((p) => p.id === postId) : db.posts.find((p) => (p.comments || []).some((c) => c.id === targetId));
      if (!post || !Array.isArray(post.comments)) throw new HttpError(404, 'Comment not found');
      const idx = post.comments.findIndex((c) => c.id === targetId);
      if (idx === -1) throw new HttpError(404, 'Comment not found');
      const [removed] = post.comments.splice(idx, 1);
      logAudit(user, 'comment.deleted', 'comments', targetId, { postId: post.id, text: String(removed.text || '').slice(0, 80) });
      db.save();
      return { ok: true, kind };
    }
    throw new HttpError(400, 'Unknown content kind');
  };

  route('DELETE', '/api/admin/content/:kind/:id', ({ user, params, query }) => {
    requireAdmin(user);
    return { body: deleteContent(user, params.kind, params.id, query.get('postId') || '') };
  });

  route('DELETE', '/api/admin/content', ({ user, query }) => {
    requireAdmin(user);
    return { body: deleteContent(user, query.get('kind') || '', query.get('id') || '', query.get('postId') || '') };
  });

  route('GET', '/api/admin/listings', ({ user, query }) => {
    requireAdmin(user);
    const q = String(query.get('q') || '').trim().toLowerCase();
    const list = db.products
      .map((p) => ({ ...productView(p), flagged: Boolean(p.flagged), flagReason: p.flagReason || '' }))
      .filter((p) => !q || matches(q, p.name, p.category, p.district, p.subDistrict, p.farmerName || ''))
      .sort((a, b) => (Number(b.flagged) - Number(a.flagged)) || ((b.createdAt || 0) - (a.createdAt || 0)));
    return { body: list };
  });

  route('PATCH', '/api/admin/listings/:id', ({ user, params, body }) => {
    requireAdmin(user);
    const p = db.products.find((x) => x.id === params.id);
    if (!p) throw new HttpError(404, 'Listing not found');
    if (body.flagged !== undefined) {
      p.flagged = Boolean(body.flagged);
      p.flagReason = p.flagged ? str(body.flagReason || 'Flagged by admin', 'Reason', { max: 160, required: false }) : '';
    }
    if (body.active !== undefined) p.active = Boolean(body.active);
    logAudit(user, p.flagged ? 'listing.flagged' : (body.active === false ? 'listing.hidden' : 'listing.updated'), 'listings', p.id, { name: p.name, flagged: p.flagged, active: p.active });
    db.save();
    return { body: { ...productView(p), flagged: Boolean(p.flagged), flagReason: p.flagReason || '' } };
  });

  route('DELETE', '/api/admin/listings/:id', ({ user, params }) => {
    requireAdmin(user);
    const idx = db.products.findIndex((x) => x.id === params.id);
    if (idx === -1) throw new HttpError(404, 'Listing not found');
    const [removed] = db.products.splice(idx, 1);
    logAudit(user, 'listing.deleted', 'listings', removed.id, { name: removed.name, category: removed.category });
    db.save();
    return { body: { ok: true } };
  });

  route('GET', '/api/admin/orders', ({ user }) => {
    requireAdmin(user);
    const list = [...db.orders]
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      .slice(0, 60)
      .map(orderView);
    return { body: list };
  });

  route('GET', '/api/admin/audit-logs', ({ user }) => {
    requireAdmin(user);
    return { body: db.audit_logs.slice(0, 120) };
  });

  route('GET', '/api/developer/status', ({ user }) => {
    if (!isAdmin(user)) throw new HttpError(403, 'Only admin/developer accounts can do this');
    const integrity = chain.verify();
    return { body: {
      ok: true,
      nodeVersion: process.version,
      uptimeSec: Math.round(process.uptime()),
      payments: razorpay ? { mode: 'razorpay', testMode: razorpay.testMode, keyConfigured: true } : { mode: 'wallet', testMode: true, keyConfigured: false },
      chain: { height: chain.chain.length, difficulty: chain.difficulty, valid: integrity.valid, reason: integrity.reason || null },
      counts: {
        users: db.users.length,
        farmers: db.users.filter((u) => u.role === 'farmer').length,
        vendors: db.users.filter((u) => u.role === 'vendor').length,
        mentors: db.users.filter((u) => community.isMentorEligible(u)).length,
        officers: db.users.filter((u) => u.role === 'officer').length,
        developers: db.users.filter((u) => u.role === 'developer').length,
        products: db.products.length,
        activeListings: db.products.filter((p) => p.active && p.stock > 0).length,
        orders: db.orders.length,
        posts: db.posts.length,
        notices: db.notices.length,
        topics: db.topics.length,
        seeds: db.seeds.length,
        workers: db.workers.length,
        videos: db.videos.length,
      },
      settings: publicSettings(),
      articles: knowledge.map((k) => ({ id: k.id, title: k.title, crop: k.crop, defaultVideoUrl: k.videoUrl || '' })),
    } };
  });

  route('PUT', '/api/developer/settings', ({ user, body }) => {
    if (!isAdmin(user)) throw new HttpError(403, 'Only admin/developer accounts can do this');
    const next = { ...publicSettings() };
    if (body.tagline !== undefined) next.tagline = str(body.tagline, 'App tagline', { max: 120 });
    if (body.bannerText !== undefined) next.bannerText = str(body.bannerText, 'Announcement banner', { max: 240, required: false });
    if (body.bannerActive !== undefined) next.bannerActive = Boolean(body.bannerActive);
    if (body.learnVideos !== undefined) {
      if (!body.learnVideos || typeof body.learnVideos !== 'object' || Array.isArray(body.learnVideos)) {
        throw new HttpError(400, 'Learn Hub video map must be an object');
      }
      const cleaned = {};
      for (const [articleId, url] of Object.entries(body.learnVideos)) {
        if (!knowledge.some((k) => k.id === articleId)) continue;
        const val = str(url, `Video URL for ${articleId}`, { max: 300, required: false });
        if (!val) continue;
        const ytId = parseYouTubeId(val);
        if (!ytId) throw new HttpError(400, `Invalid YouTube URL for "${articleId}"`);
        cleaned[articleId] = `https://www.youtube.com/watch?v=${ytId}`;
      }
      next.learnVideos = cleaned;
    }
    if (body.featuredVideos !== undefined) next.featuredVideos = cleanFeaturedVideos(body.featuredVideos);
    db.data.settings = next;
    db.save();
    return { body: publicSettings() };
  });

  const community = registerCommunity({ route, db, HttpError, str, num, need, id, dataDir, harvestDate });
  registerVideos({
    route, db, HttpError, str, need, id,
    card: community.card,
    takePhotos: community.takePhotos,
    userById: (uid) => db.users.find((u) => u.id === uid),
    getPosts: (viewer, query) => community.listPostsView(viewer, query),
  });

  // ---------- server ----------
  async function readBody(req) {
    const chunks = [];
    let size = 0;
    for await (const c of req) {
      size += c.length;
      if (size > 100_000) throw new HttpError(413, 'Request too large');
      chunks.push(c);
    }
    const raw = Buffer.concat(chunks).toString('utf8');
    if (!raw) return { raw, json: {} };
    try { return { raw, json: JSON.parse(raw) }; } catch { throw new HttpError(400, 'Invalid JSON'); }
  }

  function serveStatic(req, res, pathname) {
    const file = path.normalize(path.join(PUBLIC_DIR, pathname === '/' ? 'index.html' : pathname));
    const found = file.startsWith(PUBLIC_DIR + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile();
    if (!found && path.extname(pathname)) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
    const target = found ? file : path.join(PUBLIC_DIR, 'index.html');
    const ext = path.extname(target);
    const stat = fs.statSync(target);
    const range = req.headers.range;
    if (range && ['.mp4', '.webm'].includes(ext)) {
      const [s, e] = range.replace(/bytes=/, '').split('-');
      const start = Number(s) || 0;
      const end = e ? Math.min(Number(e), stat.size - 1) : stat.size - 1;
      if (start < stat.size && start <= end) {
        res.writeHead(206, {
          'Content-Type': MIME[ext], 'Content-Range': `bytes ${start}-${end}/${stat.size}`,
          'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1, 'X-Content-Type-Options': 'nosniff',
        });
        return fs.createReadStream(target, { start, end }).pipe(res);
      }
    }
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': stat.size,
      'Accept-Ranges': 'bytes',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      // App code must revalidate so updates reach returning visitors and installed apps.
      'Cache-Control': ['.html', '.js', '.css', '.webmanifest'].includes(ext) ? 'no-cache' : 'public, max-age=3600',
    });
    fs.createReadStream(target).pipe(res);
  }

  const CORS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (req.method === 'OPTIONS' && url.pathname.startsWith('/api/')) {
      res.writeHead(204, CORS);
      return res.end();
    }
    if (url.pathname.startsWith('/uploads/')) return community.serveUpload(res, url.pathname, req);
    if (!url.pathname.startsWith('/api/')) return serveStatic(req, res, url.pathname);
    const send = (status, body) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...CORS });
      res.end(JSON.stringify(body));
    };
    try {
      if (req.method === 'POST' && url.pathname === '/api/uploads') {
        const auth = req.headers.authorization || '';
        const out = await community.handleUpload(req, userFromToken(auth.startsWith('Bearer ') ? auth.slice(7) : null));
        return send(out.status, out.body);
      }
      if (req.method === 'POST' && (url.pathname === '/api/upload' || url.pathname === '/api/videos/upload')) {
        const auth = req.headers.authorization || '';
        const out = await community.handleVideoUpload(req, userFromToken(auth.startsWith('Bearer ') ? auth.slice(7) : null));
        return send(out.status, out.body);
      }
      for (const r of routes) {
        if (r.method !== req.method) continue;
        const m = url.pathname.match(r.re);
        if (!m) continue;
        const params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])]));
        const auth = req.headers.authorization || '';
        const user = userFromToken(auth.startsWith('Bearer ') ? auth.slice(7) : null);
        const { raw = '', json = {} } = ['POST', 'PATCH', 'PUT'].includes(req.method) ? await readBody(req) : {};
        const out = await r.handler({ user, body: json || {}, raw, headers: req.headers, params, query: url.searchParams });
        return send(out.status || 200, out.body);
      }
      send(404, { error: 'Not found' });
    } catch (e) {
      if (!(e instanceof HttpError)) console.error(e);
      send(e.status || 500, { error: e instanceof HttpError ? e.message : 'Something went wrong' });
    }
  });

  return { server, chain, db, cleanupCancelledOrders };
}

function loadSecret(dataDir) {
  if (process.env.APP_SECRET) return process.env.APP_SECRET;
  if (!dataDir) return crypto.randomBytes(32).toString('hex');
  const f = path.join(dataDir, 'secret.key');
  if (!fs.existsSync(f)) {
    fs.mkdirSync(dataDir, { recursive: true });
    fs.writeFileSync(f, crypto.randomBytes(32).toString('hex'), { mode: 0o600 });
  }
  return fs.readFileSync(f, 'utf8');
}

module.exports = { createApp };
