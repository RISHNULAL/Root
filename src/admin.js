'use strict';

const { supabaseAdmin, isSupabaseAdminConfigured } = require('./supabase');

/**
 * Registers Super Admin & specialized Admin API routes backed by real Supabase PostgreSQL data.
 * Enforces server-side authentication and granular RBAC permissions on every endpoint.
 * Never returns hardcoded/dummy statistics.
 */
function registerAdmin({ route, chain, HttpError, need, buildAdminMeta, str }) {
  const ensureAdminDb = () => {
    if (!isSupabaseAdminConfigured() || !supabaseAdmin) {
      throw new HttpError(503, 'Supabase PostgreSQL admin connection is not configured (set SUPABASE_SERVICE_ROLE_KEY).');
    }
    return supabaseAdmin;
  };

  const requireAdminPerm = async (user, ...perms) => {
    need(user);
    const admin = await buildAdminMeta(user);
    if (!admin.isAdmin) throw new HttpError(403, 'Administrative access required');
    if (admin.isSuperAdmin) return admin;
    if (perms.length && !perms.some((p) => admin.permissions.includes(p))) {
      throw new HttpError(403, `Missing required permission: ${perms.join(' or ')}`);
    }
    return admin;
  };

  const hasPerm = (admin, perm) => admin.isSuperAdmin || admin.permissions.includes(perm);

  const rangeToIso = (query) => {
    const range = query.get('range') || 'all';
    const customFrom = query.get('from');
    const customTo = query.get('to');
    const now = Date.now();
    if (range === 'custom' && customFrom) {
      return { from: new Date(customFrom).toISOString(), to: customTo ? new Date(customTo).toISOString() : null };
    }
    if (range === 'today') return { from: new Date(now - 864e5).toISOString(), to: null };
    if (range === '7d') return { from: new Date(now - 7 * 864e5).toISOString(), to: null };
    if (range === '30d') return { from: new Date(now - 30 * 864e5).toISOString(), to: null };
    if (range === '90d') return { from: new Date(now - 90 * 864e5).toISOString(), to: null };
    return { from: null, to: null };
  };

  const applyRange = (q, col, { from, to }) => {
    let next = q;
    if (from) next = next.gte(col, from);
    if (to) next = next.lte(col, to);
    return next;
  };

  const paginate = (query, defaultLimit = 20) => {
    const page = Math.max(1, Number(query.get('page')) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.get('limit')) || defaultLimit));
    const from = (page - 1) * limit;
    const to = from + limit - 1;
    return { page, limit, from, to };
  };

  const safeCount = async (promise) => {
    const { count, error } = await promise;
    if (error) return 0;
    return count || 0;
  };

  const logAudit = async (user, action, targetTable, targetId, metadata = {}) => {
    if (!supabaseAdmin || !user?.supabaseId) return;
    await supabaseAdmin.from('audit_logs').insert({
      actor_id: user.supabaseId,
      action,
      target_table: targetTable,
      target_id: String(targetId || ''),
      metadata,
    });
  };

  // ---------- Authenticated Admin Identity & Permissions ----------
  route('GET', '/api/admin/me', async ({ user }) => {
    const admin = await requireAdminPerm(user);
    return {
      body: {
        user: {
          id: user.supabaseId || user.id,
          name: user.name,
          email: user.email,
        },
        admin,
      },
    };
  });

  // ---------- Dashboard Aggregated Statistics (Real PostgreSQL Queries) ----------
  route('GET', '/api/admin/dashboard', async ({ user, query }) => {
    const admin = await requireAdminPerm(user, 'dashboard.view');
    const sb = ensureAdminDb();
    const range = rangeToIso(query);

    const result = {
      range: query.get('range') || 'all',
      fetchedAt: new Date().toISOString(),
      overview: null,
      marketplace: null,
      payments: null,
      community: null,
      krishiBhavan: null,
      blockchain: null,
      activity: {
        recentRegistrations: [],
        recentOrders: [],
        recentTransactions: [],
        recentReports: [],
        recentAuditLogs: [],
      },
      districts: [],
    };

    const tasks = [];

    // Platform Overview
    if (hasPerm(admin, 'users.view') || hasPerm(admin, 'dashboard.view')) {
      tasks.push((async () => {
        const [
          totalUsers, activeUsers, farmers, buyers, sellers, experts, officers, pendingVerifications,
          recentUsersRes, districtRes,
        ] = await Promise.all([
          safeCount(applyRange(sb.from('profiles').select('*', { count: 'exact', head: true }), 'created_at', range)),
          safeCount(sb.from('profiles').select('*', { count: 'exact', head: true }).eq('account_status', 'active')),
          safeCount(sb.from('user_roles').select('*', { count: 'exact', head: true }).eq('role', 'farmer')),
          safeCount(sb.from('user_roles').select('*', { count: 'exact', head: true }).eq('role', 'consumer')),
          safeCount(sb.from('user_roles').select('*', { count: 'exact', head: true }).eq('role', 'vendor')),
          safeCount(sb.from('user_roles').select('*', { count: 'exact', head: true }).eq('role', 'mentor')),
          safeCount(sb.from('user_roles').select('*', { count: 'exact', head: true }).eq('role', 'officer')),
          safeCount(sb.from('farmer_verifications').select('*', { count: 'exact', head: true }).eq('status', 'pending')),
          sb.from('profiles').select('id, name, email, account_status, created_at').order('created_at', { ascending: false }).limit(5),
          sb.from('districts').select('id, name, state').order('name', { ascending: true }),
        ]);

        result.overview = {
          totalUsers, activeUsers, farmers, buyers, sellers, experts, officers, pendingVerifications,
        };
        if (hasPerm(admin, 'users.view')) {
          result.activity.recentRegistrations = recentUsersRes.data || [];
        }
        const districtList = districtRes.data || [];
        if (districtList.length) {
          // Real district-wise listing counts
          const counts = await Promise.all(
            districtList.map(async (d) => ({
              id: d.id,
              name: d.name,
              state: d.state,
              listings: await safeCount(sb.from('listings').select('*', { count: 'exact', head: true }).eq('district_id', d.id)),
              posts: await safeCount(sb.from('posts').select('*', { count: 'exact', head: true }).eq('district_id', d.id)),
              schemes: await safeCount(sb.from('schemes').select('*', { count: 'exact', head: true }).eq('district_id', d.id)),
            })),
          );
          result.districts = counts;
        }
      })());
    }

    // Marketplace
    if (hasPerm(admin, 'marketplace.view')) {
      tasks.push((async () => {
        const [totalListings, activeListings, totalOrders, pendingOrders, completedOrders, rentalListings, recentOrdersRes] =
          await Promise.all([
            safeCount(applyRange(sb.from('listings').select('*', { count: 'exact', head: true }), 'created_at', range)),
            safeCount(sb.from('listings').select('*', { count: 'exact', head: true }).eq('active', true)),
            safeCount(applyRange(sb.from('orders').select('*', { count: 'exact', head: true }), 'created_at', range)),
            safeCount(sb.from('orders').select('*', { count: 'exact', head: true }).in('status', ['pending_payment', 'paid_escrow', 'shipped'])),
            safeCount(sb.from('orders').select('*', { count: 'exact', head: true }).in('status', ['delivered', 'released'])),
            safeCount(sb.from('listings').select('*', { count: 'exact', head: true }).in('category', ['rental', 'equipment'])),
            sb.from('orders').select('id, buyer_id, seller_id, total_amount_inr, status, payment_mode, created_at').order('created_at', { ascending: false }).limit(5),
          ]);
        result.marketplace = { totalListings, activeListings, totalOrders, pendingOrders, completedOrders, rentalListings };
        result.activity.recentOrders = recentOrdersRes.data || [];
      })());
    }

    // Payments
    if (hasPerm(admin, 'payments.view')) {
      tasks.push((async () => {
        const [successful, pending, failed, refunded, capturedRes, recentTxRes] = await Promise.all([
          safeCount(applyRange(sb.from('payments').select('*', { count: 'exact', head: true }).eq('status', 'captured'), 'created_at', range)),
          safeCount(applyRange(sb.from('payments').select('*', { count: 'exact', head: true }).eq('status', 'created'), 'created_at', range)),
          safeCount(applyRange(sb.from('payments').select('*', { count: 'exact', head: true }).eq('status', 'failed'), 'created_at', range)),
          safeCount(applyRange(sb.from('payments').select('*', { count: 'exact', head: true }).eq('status', 'refunded'), 'created_at', range)),
          applyRange(sb.from('payments').select('amount_inr').eq('status', 'captured'), 'created_at', range),
          sb.from('payments').select('id, order_id, razorpay_payment_id, amount_inr, status, created_at').order('created_at', { ascending: false }).limit(5),
        ]);
        const totalValue = (capturedRes.data || []).reduce((sum, p) => sum + Number(p.amount_inr || 0), 0);
        result.payments = {
          successful, pending, failed, refundRequests: refunded, totalValue: Math.round(totalValue * 100) / 100,
        };
        result.activity.recentTransactions = recentTxRes.data || [];
      })());
    }

    // Community
    if (hasPerm(admin, 'community.view')) {
      tasks.push((async () => {
        const [totalPosts, totalComments, activeDiscussions, reportedContent, recentReportsRes] = await Promise.all([
          safeCount(applyRange(sb.from('posts').select('*', { count: 'exact', head: true }), 'created_at', range)),
          safeCount(applyRange(sb.from('comments').select('*', { count: 'exact', head: true }), 'created_at', range)),
          safeCount(applyRange(sb.from('discussions').select('*', { count: 'exact', head: true }), 'created_at', range)),
          safeCount(sb.from('content_reports').select('*', { count: 'exact', head: true }).in('status', ['pending', 'investigating'])),
          sb.from('content_reports').select('id, content_type, category, status, created_at').order('created_at', { ascending: false }).limit(5),
        ]);
        result.community = { totalPosts, totalComments, activeDiscussions, reportedContent };
        result.activity.recentReports = recentReportsRes.data || [];
      })());
    }

    // Krishi Bhavan
    if (hasPerm(admin, 'krishi.view')) {
      tasks.push((async () => {
        const [officers, verifiedFarmers, pendingFarmerVerifications, activeSchemes, announcements] = await Promise.all([
          safeCount(sb.from('user_roles').select('*', { count: 'exact', head: true }).eq('role', 'officer')),
          safeCount(sb.from('farmer_profiles').select('*', { count: 'exact', head: true }).eq('is_verified', true)),
          safeCount(sb.from('farmer_verifications').select('*', { count: 'exact', head: true }).eq('status', 'pending')),
          safeCount(applyRange(sb.from('schemes').select('*', { count: 'exact', head: true }), 'created_at', range)),
          safeCount(applyRange(sb.from('announcements').select('*', { count: 'exact', head: true }), 'created_at', range)),
        ]);
        result.krishiBhavan = { officers, verifiedFarmers, pendingFarmerVerifications, activeSchemes, announcements };
      })());
    }

    // Blockchain
    if (hasPerm(admin, 'blockchain.view')) {
      tasks.push((async () => {
        const [blocks, transactions] = await Promise.all([
          safeCount(sb.from('ledger_blocks').select('*', { count: 'exact', head: true })),
          safeCount(sb.from('ledger_transactions').select('*', { count: 'exact', head: true })),
        ]);
        result.blockchain = { blocks, transactions };
      })());
    }

    // Audit Logs
    if (hasPerm(admin, 'audit.view')) {
      tasks.push((async () => {
        const { data } = await sb
          .from('audit_logs')
          .select('id, actor_id, action, target_table, target_id, metadata, created_at')
          .order('created_at', { ascending: false })
          .limit(5);
        result.activity.recentAuditLogs = data || [];
      })());
    }

    await Promise.all(tasks);
    return { body: result };
  });

  // Backwards-compatible alias for /api/admin/stats
  route('GET', '/api/admin/stats', async ({ user, query }) => {
    const admin = await requireAdminPerm(user, 'dashboard.view');
    const sb = ensureAdminDb();
    const range = rangeToIso(query);
    const [users, farmers, buyers, sellers, experts, officers, listings, orders, blocks] = await Promise.all([
      safeCount(applyRange(sb.from('profiles').select('*', { count: 'exact', head: true }), 'created_at', range)),
      safeCount(sb.from('user_roles').select('*', { count: 'exact', head: true }).eq('role', 'farmer')),
      safeCount(sb.from('user_roles').select('*', { count: 'exact', head: true }).eq('role', 'consumer')),
      safeCount(sb.from('user_roles').select('*', { count: 'exact', head: true }).eq('role', 'vendor')),
      safeCount(sb.from('user_roles').select('*', { count: 'exact', head: true }).eq('role', 'mentor')),
      safeCount(sb.from('user_roles').select('*', { count: 'exact', head: true }).eq('role', 'officer')),
      safeCount(sb.from('listings').select('*', { count: 'exact', head: true })),
      safeCount(sb.from('orders').select('*', { count: 'exact', head: true })),
      safeCount(sb.from('ledger_blocks').select('*', { count: 'exact', head: true })),
    ]);
    return {
      body: {
        totals: { users, farmers, buyers, sellers, experts, officers, listings, orders, blocks },
        roles: admin.roles,
      },
    };
  });

  // ---------- Users Management (Paginated from Supabase) ----------
  route('GET', '/api/admin/users', async ({ user, query }) => {
    await requireAdminPerm(user, 'users.view');
    const sb = ensureAdminDb();
    const { page, limit, from, to } = paginate(query);
    const q = (query.get('q') || '').trim();
    const roleFilter = (query.get('role') || '').trim();
    const statusFilter = (query.get('status') || '').trim();

    // Exclude admin accounts from the Users tab (managed under Settings -> Admin Assignments).
    const [adminRoleRows, adminAssignRows] = await Promise.all([
      sb.from('user_roles').select('user_id').eq('role', 'admin'),
      sb.from('admin_user_assignments').select('user_id').eq('active', true),
    ]);
    const adminIds = [...new Set([
      ...(adminRoleRows.data || []).map((r) => r.user_id),
      ...(adminAssignRows.data || []).map((r) => r.user_id),
    ].filter(Boolean))];

    let req = sb
      .from('profiles')
      .select('id, name, email, account_status, last_active_at, created_at', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (adminIds.length) req = req.not('id', 'in', `(${adminIds.join(',')})`);
    if (q) req = req.or(`name.ilike.%${q}%,email.ilike.%${q}%`);
    if (statusFilter) req = req.eq('account_status', statusFilter);

    const { data, count, error } = await req;
    if (error) throw new HttpError(500, error.message);

    const ids = (data || []).map((u) => u.id);
    const [rolesRes, farmersRes] = ids.length
      ? await Promise.all([
          sb.from('user_roles').select('user_id, role').in('user_id', ids),
          sb.from('farmer_profiles').select('user_id, is_verified, farm_name').in('user_id', ids),
        ])
      : [{ data: [] }, { data: [] }];

    const roleMap = {};
    for (const r of rolesRes.data || []) {
      (roleMap[r.user_id] = roleMap[r.user_id] || []).push(r.role);
    }
    const farmerMap = Object.fromEntries((farmersRes.data || []).map((f) => [f.user_id, f]));

    let users = (data || []).map((u) => {
      const roles = roleMap[u.id] || [];
      const fp = farmerMap[u.id];
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        roles,
        role: roles[0] || 'member',
        status: u.account_status || 'active',
        verified: Boolean(fp?.is_verified),
        farmName: fp?.farm_name || '',
        lastActiveAt: u.last_active_at,
        createdAt: u.created_at,
      };
    });

    if (roleFilter) users = users.filter((u) => u.roles.includes(roleFilter));
    return { body: { users, page, limit, total: count || 0 } };
  });

  route('PATCH', '/api/admin/users/:id/status', async ({ user, params, body }) => {
    await requireAdminPerm(user, 'users.manage');
    const sb = ensureAdminDb();
    const allowed = ['active', 'suspended', 'restricted'];
    const status = allowed.includes(body.status) ? body.status : null;
    if (!status) throw new HttpError(400, 'Invalid account status');
    const { data, error } = await sb
      .from('profiles')
      .update({ account_status: status, updated_at: new Date().toISOString() })
      .eq('id', params.id)
      .select('id, account_status')
      .single();
    if (error || !data) throw new HttpError(404, 'User not found');
    await logAudit(user, `USER_${status.toUpperCase()}`, 'profiles', params.id, { reason: body.reason || '' });
    return { body: { ok: true, id: data.id, status: data.account_status } };
  });

  route('PATCH', '/api/admin/users/:id/verify', async ({ user, params, body }) => {
    await requireAdminPerm(user, 'verification.manage');
    const sb = ensureAdminDb();
    const verified = Boolean(body.verified);
    const { error } = await sb.from('farmer_profiles').upsert({
      user_id: params.id,
      is_verified: verified,
      verified_at: verified ? new Date().toISOString() : null,
      verified_by: verified ? user.supabaseId : null,
    }, { onConflict: 'user_id' });
    if (error) throw new HttpError(500, error.message);
    await logAudit(user, verified ? 'FARMER_VERIFIED' : 'FARMER_UNVERIFIED', 'farmer_profiles', params.id, { reason: body.reason || '' });
    return { body: { ok: true, id: params.id, verified } };
  });

  // ---------- Marketplace & Orders ----------
  route('GET', '/api/admin/marketplace', async ({ user, query }) => {
    await requireAdminPerm(user, 'marketplace.view');
    const sb = ensureAdminDb();
    const { page, limit, from, to } = paginate(query);
    const category = (query.get('category') || '').trim();
    const q = (query.get('q') || '').trim();

    let lq = sb
      .from('listings')
      .select('id, seller_id, title, category, price_inr, unit, stock, active, created_at', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);
    if (category) lq = lq.eq('category', category);
    if (q) lq = lq.ilike('title', `%${q}%`);

    const [listingsRes, ordersRes] = await Promise.all([
      lq,
      sb.from('orders').select('id, buyer_id, seller_id, total_amount_inr, status, payment_mode, created_at', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(0, 24),
    ]);

    return {
      body: {
        listings: listingsRes.data || [],
        listingsTotal: listingsRes.count || 0,
        orders: ordersRes.data || [],
        ordersTotal: ordersRes.count || 0,
        page,
        limit,
      },
    };
  });

  route('DELETE', '/api/admin/listings/:id', async ({ user, params, body }) => {
    await requireAdminPerm(user, 'marketplace.manage');
    const sb = ensureAdminDb();
    const { error } = await sb.from('listings').delete().eq('id', params.id);
    if (error) throw new HttpError(500, error.message);
    await logAudit(user, 'LISTING_REMOVED', 'listings', params.id, { reason: body?.reason || 'Removed by admin' });
    return { body: { ok: true } };
  });

  // ---------- Payments & Escrow (read-only verification + audited refunds) ----------
  route('GET', '/api/admin/payments', async ({ user, query }) => {
    await requireAdminPerm(user, 'payments.view');
    const sb = ensureAdminDb();
    const { page, limit, from, to } = paginate(query);
    const status = (query.get('status') || '').trim();

    let pq = sb
      .from('payments')
      .select('id, order_id, razorpay_order_id, razorpay_payment_id, amount_inr, status, refund_id, created_at', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);
    if (status) pq = pq.eq('status', status);

    const [listRes, capRes] = await Promise.all([
      pq,
      sb.from('payments').select('amount_inr').eq('status', 'captured'),
    ]);
    const totalCaptured = (capRes.data || []).reduce((s, p) => s + Number(p.amount_inr || 0), 0);

    return {
      body: {
        payments: listRes.data || [],
        total: listRes.count || 0,
        totalCaptured: Math.round(totalCaptured * 100) / 100,
        page,
        limit,
      },
    };
  });

  // ---------- Community & Moderation ----------
  route('GET', '/api/admin/community', async ({ user, query }) => {
    await requireAdminPerm(user, 'community.view');
    const sb = ensureAdminDb();
    const { page, limit, from, to } = paginate(query);

    const [postsRes, reportsRes, commentsCount, discussionsCount] = await Promise.all([
      sb.from('posts').select('id, author_id, type, title, body, pinned, created_at', { count: 'exact' })
        .order('created_at', { ascending: false }).range(from, to),
      sb.from('content_reports').select('id, reporter_id, reported_user_id, content_type, content_id, category, description, status, admin_notes, created_at', { count: 'exact' })
        .order('created_at', { ascending: false }).range(0, 49),
      safeCount(sb.from('comments').select('*', { count: 'exact', head: true })),
      safeCount(sb.from('discussions').select('*', { count: 'exact', head: true })),
    ]);

    return {
      body: {
        posts: postsRes.data || [],
        postsTotal: postsRes.count || 0,
        reports: reportsRes.data || [],
        reportsTotal: reportsRes.count || 0,
        commentsTotal: commentsCount,
        discussionsTotal: discussionsCount,
        page,
        limit,
      },
    };
  });

  route('PATCH', '/api/admin/reports/:id', async ({ user, params, body }) => {
    await requireAdminPerm(user, 'community.moderate');
    const sb = ensureAdminDb();
    const status = ['pending', 'investigating', 'resolved', 'dismissed'].includes(body.status) ? body.status : 'resolved';
    const { data, error } = await sb
      .from('content_reports')
      .update({
        status,
        admin_notes: String(body.notes || ''),
        assigned_moderator_id: user.supabaseId || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', params.id)
      .select()
      .single();
    if (error || !data) throw new HttpError(404, 'Report not found');
    await logAudit(user, 'REPORT_UPDATED', 'content_reports', params.id, { status, notes: body.notes || '' });
    return { body: { ok: true, report: data } };
  });

  route('DELETE', '/api/admin/posts/:id', async ({ user, params }) => {
    await requireAdminPerm(user, 'community.moderate');
    const sb = ensureAdminDb();
    const { error } = await sb.from('posts').delete().eq('id', params.id);
    if (error) throw new HttpError(500, error.message);
    await logAudit(user, 'POST_REMOVED', 'posts', params.id, {});
    return { body: { ok: true } };
  });

  // ---------- Krishi Bhavan Administration ----------
  route('GET', '/api/admin/krishi-bhavan', async ({ user }) => {
    await requireAdminPerm(user, 'krishi.view');
    const sb = ensureAdminDb();
    const [officersRes, verifRes, schemesRes, annRes, districtsRes] = await Promise.all([
      sb.from('officer_profiles').select('user_id, krishi_bhavan_name, designation, profiles(name, email)'),
      sb.from('farmer_verifications').select('id, farmer_id, document_path, status, review_note, created_at').order('created_at', { ascending: false }).limit(50),
      sb.from('schemes').select('id, title, description, eligibility, district_id, created_at').order('created_at', { ascending: false }).limit(50),
      sb.from('announcements').select('id, title, body, pinned, district_id, created_at').order('created_at', { ascending: false }).limit(50),
      sb.from('districts').select('id, name').order('name', { ascending: true }),
    ]);
    return {
      body: {
        officers: officersRes.data || [],
        verifications: verifRes.data || [],
        schemes: schemesRes.data || [],
        announcements: annRes.data || [],
        districts: districtsRes.data || [],
      },
    };
  });

  route('PATCH', '/api/admin/verifications/:id', async ({ user, params, body }) => {
    await requireAdminPerm(user, 'verification.manage', 'krishi.manage');
    const sb = ensureAdminDb();
    const status = ['approved', 'rejected'].includes(body.status) ? body.status : null;
    if (!status) throw new HttpError(400, 'Status must be approved or rejected');
    const { data, error } = await sb
      .from('farmer_verifications')
      .update({
        status,
        review_note: String(body.note || ''),
        reviewed_by: user.supabaseId || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', params.id)
      .select()
      .single();
    if (error || !data) throw new HttpError(404, 'Verification request not found');
    if (status === 'approved') {
      await sb.from('farmer_profiles').upsert({
        user_id: data.farmer_id,
        is_verified: true,
        verified_at: new Date().toISOString(),
        verified_by: user.supabaseId || null,
      }, { onConflict: 'user_id' });
    }
    await logAudit(user, `VERIFICATION_${status.toUpperCase()}`, 'farmer_verifications', params.id, { note: body.note || '' });
    return { body: { ok: true, verification: data } };
  });

  route('POST', '/api/admin/schemes', async ({ user, body }) => {
    await requireAdminPerm(user, 'krishi.manage');
    const sb = ensureAdminDb();
    const title = str(body.title, 'Title', { max: 160 });
    const description = str(body.description, 'Description', { max: 2000 });
    const { data, error } = await sb.from('schemes').insert({
      title,
      description,
      eligibility: str(body.eligibility, 'Eligibility', { max: 500, required: false }),
      district_id: body.district_id ? Number(body.district_id) : null,
      published_by: user.supabaseId,
    }).select().single();
    if (error) throw new HttpError(500, error.message);
    await logAudit(user, 'SCHEME_CREATED', 'schemes', data.id, { title });
    return { status: 201, body: { scheme: data } };
  });

  route('POST', '/api/admin/announcements', async ({ user, body }) => {
    await requireAdminPerm(user, 'krishi.manage');
    const sb = ensureAdminDb();
    const title = str(body.title, 'Title', { max: 160 });
    const msg = str(body.body, 'Body', { max: 4000 });
    const { data, error } = await sb.from('announcements').insert({
      title,
      body: msg,
      pinned: Boolean(body.pinned),
      district_id: body.district_id ? Number(body.district_id) : null,
      published_by: user.supabaseId,
    }).select().single();
    if (error) throw new HttpError(500, error.message);
    await logAudit(user, 'ANNOUNCEMENT_CREATED', 'announcements', data.id, { title });
    return { status: 201, body: { announcement: data } };
  });

  // ---------- Learn Hub ----------
  route('GET', '/api/admin/learn-hub', async ({ user }) => {
    await requireAdminPerm(user, 'learn.view');
    const sb = ensureAdminDb();
    const [resourcesRes, catsRes] = await Promise.all([
      sb.from('learning_resources').select('id, category_id, title, summary, video_url, offline_ready, created_at').order('created_at', { ascending: false }),
      sb.from('resource_categories').select('id, slug, name').order('name', { ascending: true }),
    ]);
    return { body: { resources: resourcesRes.data || [], categories: catsRes.data || [] } };
  });

  route('POST', '/api/admin/learn-hub', async ({ user, body }) => {
    await requireAdminPerm(user, 'learn.manage');
    const sb = ensureAdminDb();
    const title = str(body.title, 'Title', { max: 180 });
    const content = str(body.content_markdown, 'Content', { max: 10000 });
    const { data, error } = await sb.from('learning_resources').insert({
      title,
      summary: str(body.summary, 'Summary', { max: 500, required: false }),
      content_markdown: content,
      video_url: str(body.video_url, 'Video URL', { max: 300, required: false }),
      offline_ready: body.offline_ready !== false,
    }).select().single();
    if (error) throw new HttpError(500, error.message);
    await logAudit(user, 'LEARN_RESOURCE_CREATED', 'learning_resources', data.id, { title });
    return { status: 201, body: { resource: data } };
  });

  route('DELETE', '/api/admin/learn-hub/:id', async ({ user, params }) => {
    await requireAdminPerm(user, 'learn.manage');
    const sb = ensureAdminDb();
    const { error } = await sb.from('learning_resources').delete().eq('id', params.id);
    if (error) throw new HttpError(500, error.message);
    await logAudit(user, 'LEARN_RESOURCE_DELETED', 'learning_resources', params.id, {});
    return { body: { ok: true } };
  });

  // ---------- Seller & Work Hub ----------
  route('GET', '/api/admin/work-hub', async ({ user }) => {
    await requireAdminPerm(user, 'work.view');
    const sb = ensureAdminDb();
    const [storesRes, rentalsRes, jobsRes, appsRes] = await Promise.all([
      sb.from('stores').select('id, owner_id, name, description, district_id, created_at').order('created_at', { ascending: false }).limit(50),
      sb.from('rental_inventory').select('id, listing_id, daily_rate_inr, deposit_inr, available').limit(50),
      sb.from('job_listings').select('id, employer_id, title, wage_inr, active, created_at').order('created_at', { ascending: false }).limit(50),
      safeCount(sb.from('job_applications').select('*', { count: 'exact', head: true })),
    ]);
    return {
      body: {
        stores: storesRes.data || [],
        rentals: rentalsRes.data || [],
        jobs: jobsRes.data || [],
        applicationsTotal: appsRes,
      },
    };
  });

  // ---------- Notification Campaigns ----------
  route('GET', '/api/admin/notifications', async ({ user }) => {
    await requireAdminPerm(user, 'notifications.send');
    const sb = ensureAdminDb();
    const { data } = await sb
      .from('notification_campaigns')
      .select('id, title, body, target_scope, target_value, sent_at, created_at')
      .order('created_at', { ascending: false })
      .limit(50);
    return { body: { campaigns: data || [] } };
  });

  route('POST', '/api/admin/notifications', async ({ user, body }) => {
    await requireAdminPerm(user, 'notifications.send');
    const sb = ensureAdminDb();
    const title = str(body.title, 'Title', { max: 140 });
    const message = str(body.body, 'Message', { max: 2000 });
    const targetScope = ['all', 'district', 'role'].includes(body.target_scope || body.target) ? (body.target_scope || body.target) : 'all';
    const targetValue = String(body.target_value || '');
    const { data, error } = await sb.from('notification_campaigns').insert({
      title,
      body: message,
      target_scope: targetScope,
      target_value: targetValue,
      sent_at: new Date().toISOString(),
      created_by: user.supabaseId,
    }).select().single();
    if (error) throw new HttpError(500, error.message);
    await logAudit(user, 'NOTIFICATION_CAMPAIGN_SENT', 'notification_campaigns', data.id, { title, targetScope, targetValue });
    return { status: 201, body: { campaign: data } };
  });

  // ---------- Blockchain Monitoring (Read-Only from Supabase PostgreSQL) ----------
  route('GET', '/api/admin/blockchain', async ({ user, query }) => {
    await requireAdminPerm(user, 'blockchain.view');
    const sb = ensureAdminDb();
    const { page, limit, from, to } = paginate(query, 25);

    const [blocksRes, txsRes, totalTx] = await Promise.all([
      sb.from('ledger_blocks').select('block_index, timestamp_ms, previous_hash, nonce, hash, created_at', { count: 'exact' })
        .order('block_index', { ascending: true }).range(from, to),
      sb.from('ledger_transactions').select('tx_id, block_index, tx_type, payload, signature, created_at')
        .order('created_at', { ascending: false }).limit(25),
      safeCount(sb.from('ledger_transactions').select('*', { count: 'exact', head: true })),
    ]);

    const blocks = blocksRes.data || [];
    let valid = true;
    const issues = [];
    for (let i = 1; i < blocks.length; i++) {
      if (blocks[i].previous_hash !== blocks[i - 1].hash) {
        valid = false;
        issues.push(`Block ${blocks[i].block_index} previous_hash mismatch`);
      }
    }

    return {
      body: {
        valid,
        issues,
        blocks,
        blocksTotal: blocksRes.count || 0,
        transactions: txsRes.data || [],
        transactionsTotal: totalTx,
        localChainHeight: chain.chain.length,
        page,
        limit,
      },
    };
  });

  // ---------- Audit Logs (Immutable, Read-Only) ----------
  route('GET', '/api/admin/audit-logs', async ({ user, query }) => {
    await requireAdminPerm(user, 'audit.view');
    const sb = ensureAdminDb();
    const { page, limit, from, to } = paginate(query, 25);
    const { data, count, error } = await sb
      .from('audit_logs')
      .select('id, actor_id, action, target_table, target_id, metadata, created_at', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);
    if (error) throw new HttpError(500, error.message);
    return { body: { logs: data || [], total: count || 0, page, limit } };
  });

  // ---------- Admin Roles & Settings (Super Admin Only) ----------
  route('GET', '/api/admin/roles', async ({ user }) => {
    await requireAdminPerm(user, 'roles.manage');
    const sb = ensureAdminDb();
    const [rolesRes, permsRes, assignmentsRes] = await Promise.all([
      sb.from('admin_roles').select('id, slug, name, description, admin_role_permissions(admin_permissions(code, description))').order('id', { ascending: true }),
      sb.from('admin_permissions').select('id, code, description').order('code', { ascending: true }),
      sb.from('admin_user_assignments').select('user_id, admin_role_id, active, created_at, admin_roles(slug, name)'),
    ]);
    const assignedIds = [...new Set((assignmentsRes.data || []).map((a) => a.user_id))];
    const { data: assignedProfiles } = assignedIds.length
      ? await sb.from('profiles').select('id, name, email').in('id', assignedIds)
      : { data: [] };
    const profileMap = Object.fromEntries((assignedProfiles || []).map((p) => [p.id, p]));
    const assignments = (assignmentsRes.data || []).map((a) => ({
      ...a,
      profiles: profileMap[a.user_id] || null,
    }));
    return {
      body: {
        roles: rolesRes.data || [],
        permissions: permsRes.data || [],
        assignments,
      },
    };
  });

  route('POST', '/api/admin/roles/assign', async ({ user, body }) => {
    await requireAdminPerm(user, 'roles.manage');
    const sb = ensureAdminDb();
    const email = str(body.email, 'Email').toLowerCase();
    const roleSlug = str(body.role_slug, 'Role slug');

    const { data: profile } = await sb.from('profiles').select('id, email').eq('email', email).maybeSingle();
    if (!profile) throw new HttpError(404, `No profile found for ${email}`);
    const { data: role } = await sb.from('admin_roles').select('id, slug').eq('slug', roleSlug).maybeSingle();
    if (!role) throw new HttpError(404, `Unknown admin role: ${roleSlug}`);

    const active = body.active !== false;
    const { error } = await sb.from('admin_user_assignments').upsert({
      user_id: profile.id,
      admin_role_id: role.id,
      assigned_by: user.supabaseId || null,
      active,
    }, { onConflict: 'user_id,admin_role_id' });
    if (error) throw new HttpError(500, error.message);

    await logAudit(user, active ? 'ADMIN_ROLE_ASSIGNED' : 'ADMIN_ROLE_REVOKED', 'admin_user_assignments', profile.id, { email, roleSlug, active });
    return { body: { ok: true, userId: profile.id, roleSlug, active } };
  });

  route('GET', '/api/admin/settings', async ({ user }) => {
    await requireAdminPerm(user, 'settings.manage');
    const sb = ensureAdminDb();
    const { data } = await sb.from('admin_settings').select('key, value, updated_by, updated_at').order('key', { ascending: true });
    return { body: { settings: data || [] } };
  });

  route('PUT', '/api/admin/settings/:key', async ({ user, params, body }) => {
    await requireAdminPerm(user, 'settings.manage');
    const sb = ensureAdminDb();
    const { data, error } = await sb.from('admin_settings').upsert({
      key: params.key,
      value: body.value ?? {},
      updated_by: user.supabaseId || null,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'key' }).select().single();
    if (error) throw new HttpError(500, error.message);
    await logAudit(user, 'SETTING_UPDATED', 'admin_settings', params.key, { value: body.value ?? {} });
    return { body: { ok: true, setting: data } };
  });
}

module.exports = { registerAdmin };
