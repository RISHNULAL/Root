'use strict';

const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

/**
 * Returns true when Supabase Auth is configured via environment variables.
 */
function isSupabaseConfigured() {
  return Boolean(supabaseUrl && supabaseAnonKey);
}

/**
 * Returns true when the server-side service-role client is available.
 * Never expose SUPABASE_SERVICE_ROLE_KEY to browsers or mobile apps.
 */
function isSupabaseAdminConfigured() {
  return Boolean(supabaseUrl && supabaseServiceKey);
}

/**
 * Public configuration safe to expose to the browser (for Realtime).
 * Strictly excludes the service-role key.
 */
function getPublicSupabaseConfig() {
  if (!isSupabaseConfigured()) return null;
  return { url: supabaseUrl, anonKey: supabaseAnonKey };
}

const supabase = isSupabaseConfigured()
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    })
  : null;

const supabaseAdmin = isSupabaseAdminConfigured()
  ? createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    })
  : null;

/**
 * Create a short-lived user-scoped Supabase client that enforces RLS.
 * @param {string} accessToken
 */
function createUserSupabaseClient(accessToken) {
  if (!isSupabaseConfigured() || !accessToken) return null;
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
}

/**
 * Verify a Supabase JWT access token and return the authenticated user, or null.
 * @param {string | null} token
 */
async function verifySupabaseToken(token) {
  if (!supabase || !token) return null;
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}

/**
 * Fetch the authenticated user's administrative roles and permissions from PostgreSQL.
 * @param {string | null} userId - Supabase auth.users UUID
 */
async function fetchAdminAccess(userId) {
  const empty = { isAdmin: false, isSuperAdmin: false, roles: [], permissions: [] };
  const client = supabaseAdmin;
  if (!client || !userId) return empty;

  const { data: assignments, error } = await client
    .from('admin_user_assignments')
    .select('active, admin_roles(id, slug, name)')
    .eq('user_id', userId)
    .eq('active', true);

  if (error || !assignments || !assignments.length) {
    // Fallback check: legacy user_roles = 'admin'
    const { data: legacy } = await client
      .from('user_roles')
      .select('role')
      .eq('user_id', userId)
      .eq('role', 'admin')
      .maybeSingle();
    if (!legacy) return empty;
    const { data: allPerms } = await client.from('admin_permissions').select('code');
    return {
      isAdmin: true,
      isSuperAdmin: true,
      roles: [{ slug: 'super_admin', name: 'Super Admin' }],
      permissions: (allPerms || []).map((p) => p.code),
    };
  }

  const roles = assignments
    .map((a) => a.admin_roles)
    .filter(Boolean);
  const roleIds = roles.map((r) => r.id);
  const isSuperAdmin = roles.some((r) => r.slug === 'super_admin');

  let permissions = [];
  if (isSuperAdmin) {
    const { data: allPerms } = await client.from('admin_permissions').select('code');
    permissions = (allPerms || []).map((p) => p.code);
  } else if (roleIds.length) {
    const { data: rpRows } = await client
      .from('admin_role_permissions')
      .select('admin_permissions(code)')
      .in('role_id', roleIds);
    permissions = [...new Set((rpRows || []).map((r) => r.admin_permissions?.code).filter(Boolean))];
  }

  return {
    isAdmin: roles.length > 0,
    isSuperAdmin,
    roles: roles.map(({ slug, name }) => ({ slug, name })),
    permissions,
  };
}

module.exports = {
  supabase,
  supabaseAdmin,
  isSupabaseConfigured,
  isSupabaseAdminConfigured,
  getPublicSupabaseConfig,
  createUserSupabaseClient,
  verifySupabaseToken,
  fetchAdminAccess,
};
