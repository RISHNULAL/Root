'use strict';
// Zero-dependency Supabase Auth & PostgREST sync helper (Node 20+ native fetch).
// Reads SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY strictly from process.env.
// Never exposes service-role keys to browsers or logs secrets.

const TIMEOUT_MS = 6000;

const cfg = () => {
  const url = String(process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const serviceKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  return { url, serviceKey, enabled: Boolean(url && serviceKey) };
};

async function sbFetch(url, serviceKey, path, options = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${url}${path}`, {
      ...options,
      signal: ctrl.signal,
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
    const text = await res.text();
    let json = null;
    try { json = text ? JSON.parse(text) : null; } catch { /* ignore */ }
    return { ok: res.ok, status: res.status, data: json, text };
  } finally {
    clearTimeout(timer);
  }
}

function mapAppRole(role) {
  if (role === 'admin' || role === 'developer') return 'admin';
  if (role === 'officer') return 'officer';
  if (role === 'mentor') return 'mentor';
  if (role === 'vendor') return 'vendor';
  if (role === 'consumer') return 'consumer';
  return 'farmer';
}

async function ensureAuthUser({ email, password, name, role = 'user', district = '', panchayath = '', suspended = false }) {
  const { url, serviceKey, enabled } = cfg();
  if (!enabled) return { ok: false, skipped: true };
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!normalizedEmail) return { ok: false, error: 'Email required' };
  const sbRole = mapAppRole(role);

  try {
    let uid = null;
    const createRes = await sbFetch(url, serviceKey, '/auth/v1/admin/users', {
      method: 'POST',
      body: JSON.stringify({
        email: normalizedEmail,
        ...(password ? { password } : {}),
        email_confirm: true,
        user_metadata: { name, role: sbRole, district, panchayath },
        ...(suspended ? { ban_duration: '87600h' } : {}),
      }),
    });

    if (createRes.ok && createRes.data?.id) {
      uid = createRes.data.id;
    } else {
      // User may already exist — look them up and update metadata/role/password.
      const listRes = await sbFetch(url, serviceKey, '/auth/v1/admin/users?page=1&per_page=1000', { method: 'GET' });
      const users = Array.isArray(listRes.data?.users) ? listRes.data.users : [];
      const existing = users.find((u) => String(u.email || '').toLowerCase() === normalizedEmail);
      if (!existing) {
        return { ok: false, error: createRes.data?.msg || createRes.data?.error_description || `Auth sync failed (${createRes.status})` };
      }
      uid = existing.id;
      const patch = {
        email_confirm: true,
        user_metadata: { ...(existing.user_metadata || {}), name: name || existing.user_metadata?.name, role: sbRole, district, panchayath },
        ban_duration: suspended ? '87600h' : 'none',
      };
      if (password) patch.password = password;
      await sbFetch(url, serviceKey, `/auth/v1/admin/users/${uid}`, {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
    }

    // Upsert public.profiles
    await sbFetch(url, serviceKey, '/rest/v1/profiles?on_conflict=id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({
        id: uid,
        email: normalizedEmail,
        name: name || normalizedEmail.split('@')[0],
      }),
    });

    // Ensure role row in public.user_roles
    await sbFetch(url, serviceKey, '/rest/v1/user_roles?on_conflict=user_id,role', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ user_id: uid, role: sbRole }),
    });

    // Keep officer_profiles aligned for Krishi Bhavan officers
    if (sbRole === 'officer') {
      const kbName = [panchayath, district].filter(Boolean).join(', ');
      await sbFetch(url, serviceKey, '/rest/v1/officer_profiles?on_conflict=user_id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({
          user_id: uid,
          krishi_bhavan_name: kbName ? `Krishi Bhavan, ${kbName}` : 'Krishi Bhavan',
          designation: 'Agricultural Officer',
        }),
      });
    }

    return { ok: true, id: uid, role: sbRole };
  } catch (err) {
    return { ok: false, error: err?.message || 'Supabase sync error' };
  }
}

async function insertAuditLog({ actorId = null, action, targetTable = '', targetId = '', metadata = {} }) {
  const { url, serviceKey, enabled } = cfg();
  if (!enabled) return { ok: false, skipped: true };
  try {
    const isUuid = typeof actorId === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(actorId);
    const res = await sbFetch(url, serviceKey, '/rest/v1/audit_logs', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({
        actor_id: isUuid ? actorId : null,
        action: String(action || 'admin.action'),
        target_table: String(targetTable || ''),
        target_id: String(targetId || ''),
        metadata: metadata || {},
      }),
    });
    return { ok: res.ok };
  } catch {
    return { ok: false };
  }
}

async function fetchLiveProfileAndRole(email) {
  const { url, serviceKey, enabled } = cfg();
  if (!enabled || !email) return null;
  const normalizedEmail = String(email).trim().toLowerCase();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 3000);
  try {
    const pRes = await fetch(`${url}/rest/v1/profiles?email=eq.${encodeURIComponent(normalizedEmail)}&select=id,email,name,avatar_url&limit=1`, {
      signal: ctrl.signal,
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
    });
    if (!pRes.ok) return null;
    const rows = await pRes.json().catch(() => []);
    const profile = Array.isArray(rows) ? rows[0] : null;
    if (!profile?.id) return null;
    const rRes = await fetch(`${url}/rest/v1/user_roles?user_id=eq.${encodeURIComponent(profile.id)}&select=role`, {
      signal: ctrl.signal,
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
    });
    const rRows = rRes.ok ? await rRes.json().catch(() => []) : [];
    const roles = Array.isArray(rRows) ? rRows.map((x) => x.role).filter(Boolean) : [];
    const priority = ['admin', 'officer', 'mentor', 'vendor', 'farmer', 'consumer'];
    const bestRole = priority.find((r) => roles.includes(r)) || null;
    return { id: profile.id, email: profile.email, name: profile.name, avatar: profile.avatar_url || '', role: bestRole, roles };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function refreshSupabaseSession(refreshToken) {
  const { url, serviceKey, enabled } = cfg();
  const anonKey = String(process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '').trim();
  const apiKey = anonKey || serviceKey;
  if (!enabled || !apiKey || !refreshToken) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${url}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { apikey: apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: String(refreshToken) }),
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    if (!data?.access_token || !data?.user?.email) return null;
    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token || refreshToken,
      email: String(data.user.email).trim().toLowerCase(),
      supabaseUser: data.user,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { isSupabaseSyncEnabled: () => cfg().enabled, ensureAuthUser, insertAuditLog, fetchLiveProfileAndRole, refreshSupabaseSession };
