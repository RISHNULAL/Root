'use strict';

/**
 * Dedicated data-fetching & session service for the Root Admin Dashboard.
 * Completely decoupled from UI rendering.
 * Never holds or exposes Supabase secret/service-role keys.
 */
window.AdminService = (() => {
  let token = localStorage.getItem('token') || localStorage.getItem('root_admin_token') || '';
  let refreshToken = localStorage.getItem('root_refresh_token') || '';
  let expiresAt = Number(localStorage.getItem('root_expires_at')) || 0;
  let refreshPromise = null;
  const cache = new Map();
  const CACHE_TTL_MS = 15_000;

  function persist(session) {
    token = session.token || '';
    if (token) {
      localStorage.setItem('token', token);
      localStorage.setItem('root_admin_token', token);
    }
    if (session.refreshToken !== undefined) {
      refreshToken = session.refreshToken || '';
      if (refreshToken) localStorage.setItem('root_refresh_token', refreshToken);
      else localStorage.removeItem('root_refresh_token');
    }
    if (session.expiresAt !== undefined) {
      expiresAt = Number(session.expiresAt) || 0;
      if (expiresAt) localStorage.setItem('root_expires_at', String(expiresAt));
      else localStorage.removeItem('root_expires_at');
    }
  }

  function clearSession() {
    token = '';
    refreshToken = '';
    expiresAt = 0;
    cache.clear();
    localStorage.removeItem('token');
    localStorage.removeItem('root_admin_token');
    localStorage.removeItem('root_refresh_token');
    localStorage.removeItem('root_expires_at');
    localStorage.removeItem('root_admin_meta');
    localStorage.removeItem('user');
  }

  async function tryRefresh() {
    if (!refreshToken) return false;
    if (refreshPromise) return refreshPromise;
    refreshPromise = (async () => {
      try {
        const res = await fetch('/api/refresh', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });
        if (!res.ok) return false;
        const data = await res.json();
        if (!data.token) return false;
        persist(data);
        return true;
      } catch {
        return false;
      } finally {
        refreshPromise = null;
      }
    })();
    return refreshPromise;
  }

  async function request(path, { method = 'GET', body, force = false, _retried = false } = {}) {
    if (!token) {
      clearSession();
      location.href = '/login';
      throw new Error('Authentication required');
    }

    if (!_retried && refreshToken && expiresAt && expiresAt * 1000 - Date.now() < 60_000) {
      await tryRefresh();
    }

    const cacheKey = method === 'GET' ? path : null;
    if (cacheKey && !force && cache.has(cacheKey)) {
      const hit = cache.get(cacheKey);
      if (Date.now() - hit.at < CACHE_TTL_MS) return hit.data;
    }

    const res = await fetch(`/api${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });

    if (res.status === 401 && !_retried && refreshToken) {
      const refreshed = await tryRefresh();
      if (refreshed) return request(path, { method, body, force: true, _retried: true });
    }

    if (res.status === 401) {
      clearSession();
      location.href = '/login';
      throw new Error('Session expired');
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }

    if (cacheKey) cache.set(cacheKey, { at: Date.now(), data });
    else cache.clear(); // Invalidate cached reads after any mutation.
    return data;
  }

  async function logout() {
    const currentToken = token;
    if (currentToken) {
      await fetch('/api/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${currentToken}` },
      }).catch(() => {});
    }
    clearSession();
    location.href = '/login';
  }

  function invalidateCache() {
    cache.clear();
  }

  /**
   * Optional Supabase Realtime listener for live dashboard refreshes.
   * Uses ONLY the public anon/publishable key returned from /api/meta.
   */
  async function subscribeRealtime(onChange) {
    try {
      const meta = await fetch('/api/meta').then((r) => r.json());
      const cfg = meta?.supabase;
      if (!cfg?.url || !cfg?.anonKey) return () => {};
      // Load supabase-js UMD only when Realtime is available
      if (!window.supabase?.createClient) {
        await new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js';
          s.onload = resolve;
          s.onerror = reject;
          document.head.appendChild(s);
        });
      }
      const client = window.supabase.createClient(cfg.url, cfg.anonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
        global: { headers: { Authorization: `Bearer ${token}` } },
      });
      const channel = client
        .channel('admin-live-updates')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => onChange('orders'))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, () => onChange('posts'))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'announcements' }, () => onChange('announcements'))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, () => onChange('notifications'))
        .subscribe();

      return () => {
        try { client.removeChannel(channel); } catch { /* ignore */ }
      };
    } catch {
      return () => {};
    }
  }

  return {
    hasToken: () => Boolean(token),
    invalidateCache,
    logout,
    subscribeRealtime,
    getMe: () => request('/admin/me', { force: true }),
    getDashboard: (range = 'all', force = false) => request(`/admin/dashboard?range=${encodeURIComponent(range)}`, { force }),
    getUsers: ({ q = '', role = '', status = '', page = 1, limit = 20, force = false } = {}) => {
      const qs = new URLSearchParams({ q, role, status, page: String(page), limit: String(limit) });
      return request(`/admin/users?${qs}`, { force });
    },
    setUserStatus: (id, status, reason = '') => request(`/admin/users/${encodeURIComponent(id)}/status`, { method: 'PATCH', body: { status, reason } }),
    setUserVerified: (id, verified, reason = '') => request(`/admin/users/${encodeURIComponent(id)}/verify`, { method: 'PATCH', body: { verified, reason } }),
    getMarketplace: ({ q = '', category = '', page = 1, limit = 20, force = false } = {}) => {
      const qs = new URLSearchParams({ q, category, page: String(page), limit: String(limit) });
      return request(`/admin/marketplace?${qs}`, { force });
    },
    deleteListing: (id, reason = '') => request(`/admin/listings/${encodeURIComponent(id)}`, { method: 'DELETE', body: { reason } }),
    getPayments: ({ status = '', page = 1, limit = 20, force = false } = {}) => {
      const qs = new URLSearchParams({ status, page: String(page), limit: String(limit) });
      return request(`/admin/payments?${qs}`, { force });
    },
    getCommunity: ({ page = 1, limit = 20, force = false } = {}) => request(`/admin/community?page=${page}&limit=${limit}`, { force }),
    updateReport: (id, status, notes = '') => request(`/admin/reports/${encodeURIComponent(id)}`, { method: 'PATCH', body: { status, notes } }),
    deletePost: (id) => request(`/admin/posts/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    getKrishiBhavan: (force = false) => request('/admin/krishi-bhavan', { force }),
    reviewVerification: (id, status, note = '') => request(`/admin/verifications/${encodeURIComponent(id)}`, { method: 'PATCH', body: { status, note } }),
    createScheme: (payload) => request('/admin/schemes', { method: 'POST', body: payload }),
    createAnnouncement: (payload) => request('/admin/announcements', { method: 'POST', body: payload }),
    getLearnHub: (force = false) => request('/admin/learn-hub', { force }),
    createResource: (payload) => request('/admin/learn-hub', { method: 'POST', body: payload }),
    deleteResource: (id) => request(`/admin/learn-hub/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    getWorkHub: (force = false) => request('/admin/work-hub', { force }),
    getNotifications: (force = false) => request('/admin/notifications', { force }),
    sendNotification: (payload) => request('/admin/notifications', { method: 'POST', body: payload }),
    getBlockchain: ({ page = 1, limit = 25, force = false } = {}) => request(`/admin/blockchain?page=${page}&limit=${limit}`, { force }),
    getAuditLogs: ({ page = 1, limit = 25, force = false } = {}) => request(`/admin/audit-logs?page=${page}&limit=${limit}`, { force }),
    getRoles: (force = false) => request('/admin/roles', { force }),
    assignRole: (payload) => request('/admin/roles/assign', { method: 'POST', body: payload }),
    getSettings: (force = false) => request('/admin/settings', { force }),
    updateSetting: (key, value) => request(`/admin/settings/${encodeURIComponent(key)}`, { method: 'PUT', body: { value } }),
  };
})();
