'use strict';

/**
 * Root Independent Admin Dashboard UI.
 * Routes: /admin/dashboard, /admin/users, /admin/marketplace, /admin/payments,
 * /admin/community, /admin/krishi-bhavan, /admin/learn-hub, /admin/work-hub,
 * /admin/notifications, /admin/analytics, /admin/blockchain, /admin/audit-logs, /admin/settings.
 * No login form lives here — unauthenticated users are redirected to /login.
 */
const svc = window.AdminService;

const NAV_ITEMS = [
  { id: 'dashboard', path: '/admin/dashboard', label: 'Dashboard', perm: 'dashboard.view' },
  { id: 'users', path: '/admin/users', label: 'Users', perm: 'users.view' },
  { id: 'marketplace', path: '/admin/marketplace', label: 'Marketplace', perm: 'marketplace.view' },
  { id: 'payments', path: '/admin/payments', label: 'Payments', perm: 'payments.view' },
  { id: 'community', path: '/admin/community', label: 'Community', perm: 'community.view' },
  { id: 'krishi-bhavan', path: '/admin/krishi-bhavan', label: 'Krishi Bhavan', perm: 'krishi.view' },
  { id: 'learn-hub', path: '/admin/learn-hub', label: 'Learn Hub', perm: 'learn.view' },
  { id: 'work-hub', path: '/admin/work-hub', label: 'Work Hub', perm: 'work.view' },
  { id: 'notifications', path: '/admin/notifications', label: 'Notifications', perm: 'notifications.send' },
  { id: 'analytics', path: '/admin/analytics', label: 'Analytics', perm: 'analytics.view' },
  { id: 'blockchain', path: '/admin/blockchain', label: 'Blockchain', perm: 'blockchain.view' },
  { id: 'audit-logs', path: '/admin/audit-logs', label: 'Audit Logs', perm: 'audit.view' },
  { id: 'settings', path: '/admin/settings', label: 'Settings', perm: 'roles.manage' },
];

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDate = (iso) => (iso ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
const fmtMoney = (n) => `₹ ${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const state = {
  user: null,
  admin: null,
  section: 'dashboard',
  range: 'all',
  search: '',
  page: 1,
  chart: null,
  cleanupRealtime: null,
};

function hasPerm(perm) {
  if (!state.admin) return false;
  if (state.admin.isSuperAdmin) return true;
  return !perm || state.admin.permissions.includes(perm);
}

function toast(msg, error = false) {
  const el = document.getElementById('admin-toast');
  el.textContent = msg;
  el.className = 'admin-toast show' + (error ? ' error' : '');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { el.className = 'admin-toast'; }, 3500);
}

function exportCsv(filename, rows) {
  if (!rows?.length) return toast('No rows to export', true);
  const keys = Object.keys(rows[0]);
  const csv = [keys.join(','), ...rows.map((r) => keys.map((k) => JSON.stringify(r[k] ?? '')).join(','))].join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = filename;
  a.click();
}

function sectionFromPath(pathname) {
  const seg = pathname.replace(/^\/admin\/?/, '').split('/')[0] || 'dashboard';
  return NAV_ITEMS.some((n) => n.id === seg) ? seg : 'dashboard';
}

function allowedNavItems() {
  return NAV_ITEMS.filter((item) => hasPerm(item.perm));
}

function renderNav() {
  const nav = document.getElementById('admin-nav');
  const items = allowedNavItems();
  nav.innerHTML = items.map((item) => `
    <button type="button" class="${state.section === item.id ? 'active' : ''}" data-sec="${item.id}" data-path="${item.path}">
      <span class="nav-label">${esc(item.label)}</span>
    </button>
  `).join('');

  nav.querySelectorAll('button').forEach((btn) => {
    btn.onclick = () => navigate(btn.dataset.sec, btn.dataset.path);
  });

  const active = NAV_ITEMS.find((n) => n.id === state.section);
  document.getElementById('breadcrumb').textContent = active ? active.label : 'Dashboard';
}

function navigate(section, path, { push = true } = {}) {
  state.section = section;
  state.page = 1;
  if (push && location.pathname !== path) {
    history.pushState({ section }, '', path);
  }
  document.getElementById('sidebar').classList.remove('open');
  renderNav();
  loadSection(false);
}

function skeletonHtml() {
  return `
    <div class="skeleton-grid">${'<div class="skeleton"></div>'.repeat(8)}</div>
    <div class="skeleton tall"></div>`;
}

function emptyHtml(msg) {
  return `<div class="empty-state">${esc(msg)}</div>`;
}

function pagerHtml(page, limit, total) {
  const totalPages = Math.max(1, Math.ceil((total || 0) / limit));
  if (totalPages <= 1) return '';
  return `
    <div class="pager">
      <button class="btn-secondary" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>Prev</button>
      <span>Page ${page} of ${totalPages} (${total} total)</span>
      <button class="btn-secondary" data-page="${page + 1}" ${page >= totalPages ? 'disabled' : ''}>Next</button>
    </div>`;
}

function wirePager(root) {
  root.querySelectorAll('[data-page]').forEach((btn) => {
    btn.onclick = () => {
      const p = Number(btn.dataset.page);
      if (p >= 1) { state.page = p; loadSection(true); }
    };
  });
}

function kpiCard(label, value) {
  return `<div class="kpi-card"><div class="label">${esc(label)}</div><div class="value">${esc(value)}</div></div>`;
}

async function renderDashboard(el, force) {
  const d = await svc.getDashboard(state.range, force);
  document.getElementById('last-updated').textContent = `Updated ${fmtDate(d.fetchedAt)}`;

  const parts = [];
  if (d.overview) {
    const o = d.overview;
    parts.push(`<div class="section-title">Platform Overview</div><div class="kpi-grid">
      ${kpiCard('Total Users', o.totalUsers)}
      ${kpiCard('Active Users', o.activeUsers)}
      ${kpiCard('Farmers', o.farmers)}
      ${kpiCard('Buyers', o.buyers)}
      ${kpiCard('Sellers', o.sellers)}
      ${kpiCard('Experts', o.experts)}
      ${kpiCard('Officers', o.officers)}
      ${kpiCard('Pending Verifications', o.pendingVerifications)}
    </div>`);
  }
  if (d.marketplace) {
    const m = d.marketplace;
    parts.push(`<div class="section-title">Marketplace</div><div class="kpi-grid">
      ${kpiCard('Total Listings', m.totalListings)}
      ${kpiCard('Active Listings', m.activeListings)}
      ${kpiCard('Total Orders', m.totalOrders)}
      ${kpiCard('Pending Orders', m.pendingOrders)}
      ${kpiCard('Completed Orders', m.completedOrders)}
      ${kpiCard('Rental Listings', m.rentalListings)}
    </div>`);
  }
  if (d.payments) {
    const p = d.payments;
    parts.push(`<div class="section-title">Payments</div><div class="kpi-grid">
      ${kpiCard('Successful Payments', p.successful)}
      ${kpiCard('Pending Payments', p.pending)}
      ${kpiCard('Failed Payments', p.failed)}
      ${kpiCard('Refund Requests', p.refundRequests)}
      ${kpiCard('Transaction Value', fmtMoney(p.totalValue))}
    </div>`);
  }
  if (d.community) {
    const c = d.community;
    parts.push(`<div class="section-title">Community</div><div class="kpi-grid">
      ${kpiCard('Total Posts', c.totalPosts)}
      ${kpiCard('Total Comments', c.totalComments)}
      ${kpiCard('Active Discussions', c.activeDiscussions)}
      ${kpiCard('Reported Content', c.reportedContent)}
    </div>`);
  }
  if (d.krishiBhavan) {
    const k = d.krishiBhavan;
    parts.push(`<div class="section-title">Krishi Bhavan</div><div class="kpi-grid">
      ${kpiCard('Registered Officers', k.officers)}
      ${kpiCard('Verified Farmers', k.verifiedFarmers)}
      ${kpiCard('Pending Verifications', k.pendingFarmerVerifications)}
      ${kpiCard('Active Schemes', k.activeSchemes)}
      ${kpiCard('Announcements', k.announcements)}
    </div>`);
  }
  if (d.blockchain) {
    parts.push(`<div class="section-title">Blockchain Ledger</div><div class="kpi-grid">
      ${kpiCard('Ledger Blocks', d.blockchain.blocks)}
      ${kpiCard('Ledger Transactions', d.blockchain.transactions)}
    </div>`);
  }

  parts.push(`<div class="panel">
    <div class="panel-head"><h3>District Activity (Supabase Live)</h3></div>
    ${d.districts.length ? '<div class="chart-wrap"><canvas id="districtChart"></canvas></div>' : emptyHtml('No districts recorded yet.')}
  </div>`);

  const act = d.activity || {};
  parts.push(`<div class="panel-grid">
    <div class="panel">
      <div class="panel-head"><h3>Recent Registrations</h3></div>
      ${act.recentRegistrations?.length
        ? `<table><thead><tr><th>Name</th><th>Email</th><th>Status</th><th>Joined</th></tr></thead><tbody>
          ${act.recentRegistrations.map((u) => `<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td><span class="pill ${u.account_status === 'active' ? '' : 'warn'}">${esc(u.account_status)}</span></td><td>${fmtDate(u.created_at)}</td></tr>`).join('')}
        </tbody></table>`
        : emptyHtml('No recent registrations.')}
    </div>
    <div class="panel">
      <div class="panel-head"><h3>Recent Orders</h3></div>
      ${act.recentOrders?.length
        ? `<table><thead><tr><th>Order</th><th>Amount</th><th>Status</th><th>Created</th></tr></thead><tbody>
          ${act.recentOrders.map((o) => `<tr><td><code>${esc(String(o.id).slice(0, 8))}</code></td><td>${fmtMoney(o.total_amount_inr)}</td><td><span class="pill">${esc(o.status)}</span></td><td>${fmtDate(o.created_at)}</td></tr>`).join('')}
        </tbody></table>`
        : emptyHtml('No orders recorded yet.')}
    </div>
  </div>`);

  parts.push(`<div class="panel-grid">
    <div class="panel">
      <div class="panel-head"><h3>Recent Transactions</h3></div>
      ${act.recentTransactions?.length
        ? `<table><thead><tr><th>Payment</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead><tbody>
          ${act.recentTransactions.map((tx) => `<tr><td><code>${esc(tx.razorpay_payment_id || String(tx.id).slice(0, 8))}</code></td><td>${fmtMoney(tx.amount_inr)}</td><td><span class="pill ${tx.status === 'captured' ? '' : tx.status === 'failed' ? 'danger' : 'warn'}">${esc(tx.status)}</span></td><td>${fmtDate(tx.created_at)}</td></tr>`).join('')}
        </tbody></table>`
        : emptyHtml('No transactions recorded yet.')}
    </div>
    <div class="panel">
      <div class="panel-head"><h3>Recent Administrative Actions</h3></div>
      ${act.recentAuditLogs?.length
        ? `<table><thead><tr><th>Action</th><th>Table</th><th>Date</th></tr></thead><tbody>
          ${act.recentAuditLogs.map((l) => `<tr><td>${esc(l.action)}</td><td>${esc(l.target_table || '—')}</td><td>${fmtDate(l.created_at)}</td></tr>`).join('')}
        </tbody></table>`
        : emptyHtml('No administrative actions logged yet.')}
    </div>
  </div>`);

  el.innerHTML = parts.join('');

  if (d.districts.length && window.Chart) {
    if (state.chart) state.chart.destroy();
    state.chart = new window.Chart(document.getElementById('districtChart'), {
      type: 'bar',
      data: {
        labels: d.districts.map((x) => x.name),
        datasets: [
          { label: 'Listings', data: d.districts.map((x) => x.listings), backgroundColor: '#1b5e20' },
          { label: 'Posts', data: d.districts.map((x) => x.posts), backgroundColor: '#43a047' },
          { label: 'Schemes', data: d.districts.map((x) => x.schemes), backgroundColor: '#81c784' },
        ],
      },
      options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } },
    });
  }
}

async function renderUsers(el, force) {
  const data = await svc.getUsers({ q: state.search, page: state.page, limit: 20, force });
  el.innerHTML = `<div class="panel">
    <div class="panel-head">
      <h3>Registered Users (${data.total})</h3>
      <button class="btn-secondary" id="csv-users">Export CSV</button>
    </div>
    ${data.users.length
      ? `<table><thead><tr><th>Name</th><th>Email</th><th>Roles</th><th>Status</th><th>Verified</th><th>Joined</th><th>Actions</th></tr></thead><tbody>
        ${data.users.map((u) => `<tr>
          <td>${esc(u.name)}</td>
          <td>${esc(u.email)}</td>
          <td>${esc(u.roles.join(', ') || 'member')}</td>
          <td><span class="pill ${u.status === 'active' ? '' : 'danger'}">${esc(u.status)}</span></td>
          <td>${u.verified ? '<span class="pill">Verified</span>' : '<span class="pill warn">Pending</span>'}</td>
          <td>${fmtDate(u.createdAt)}</td>
          <td>
            ${hasPerm('verification.manage') ? `<button class="btn-sm" data-verify="${esc(u.id)}" data-val="${!u.verified}">${u.verified ? 'Unverify' : 'Verify'}</button>` : ''}
            ${hasPerm('users.manage') ? `<button class="btn-danger" data-status="${esc(u.id)}" data-val="${u.status === 'suspended' ? 'active' : 'suspended'}">${u.status === 'suspended' ? 'Reactivate' : 'Suspend'}</button>` : ''}
          </td>
        </tr>`).join('')}
      </tbody></table>${pagerHtml(data.page, data.limit, data.total)}`
      : emptyHtml('No users match your search.')}
  </div>`;

  const csvBtn = document.getElementById('csv-users');
  if (csvBtn) csvBtn.onclick = () => exportCsv('root-users.csv', data.users);
  el.querySelectorAll('[data-verify]').forEach((b) => {
    b.onclick = async () => {
      await svc.setUserVerified(b.dataset.verify, b.dataset.val === 'true');
      toast('Verification status updated');
      loadSection(true);
    };
  });
  el.querySelectorAll('[data-status]').forEach((b) => {
    b.onclick = async () => {
      if (!confirm(`Set account status to ${b.dataset.val}?`)) return;
      await svc.setUserStatus(b.dataset.status, b.dataset.val);
      toast(`Account marked ${b.dataset.val}`);
      loadSection(true);
    };
  });
  wirePager(el);
}

async function renderMarketplace(el, force) {
  const data = await svc.getMarketplace({ q: state.search, page: state.page, limit: 20, force });
  el.innerHTML = `
    <div class="panel">
      <div class="panel-head"><h3>Listings (${data.listingsTotal})</h3></div>
      ${data.listings.length
        ? `<table><thead><tr><th>Title</th><th>Category</th><th>Price</th><th>Stock</th><th>Active</th><th>Actions</th></tr></thead><tbody>
          ${data.listings.map((l) => `<tr>
            <td>${esc(l.title)}</td><td>${esc(l.category)}</td><td>${fmtMoney(l.price_inr)} / ${esc(l.unit)}</td>
            <td>${esc(l.stock)}</td><td>${l.active ? 'Yes' : 'No'}</td>
            <td>${hasPerm('marketplace.manage') ? `<button class="btn-danger" data-del-listing="${esc(l.id)}">Remove</button>` : '—'}</td>
          </tr>`).join('')}
        </tbody></table>${pagerHtml(data.page, data.limit, data.listingsTotal)}`
        : emptyHtml('No marketplace listings found in Supabase.')}
    </div>
    <div class="panel">
      <div class="panel-head"><h3>Recent Orders (${data.ordersTotal})</h3></div>
      ${data.orders.length
        ? `<table><thead><tr><th>Order ID</th><th>Amount</th><th>Status</th><th>Mode</th><th>Created</th></tr></thead><tbody>
          ${data.orders.map((o) => `<tr><td><code>${esc(String(o.id).slice(0, 8))}</code></td><td>${fmtMoney(o.total_amount_inr)}</td><td><span class="pill">${esc(o.status)}</span></td><td>${esc(o.payment_mode)}</td><td>${fmtDate(o.created_at)}</td></tr>`).join('')}
        </tbody></table>`
        : emptyHtml('No orders recorded yet.')}
    </div>`;
  el.querySelectorAll('[data-del-listing]').forEach((b) => {
    b.onclick = async () => {
      if (!confirm('Remove this listing permanently?')) return;
      await svc.deleteListing(b.dataset.delListing);
      toast('Listing removed');
      loadSection(true);
    };
  });
  wirePager(el);
}

async function renderPayments(el, force) {
  const data = await svc.getPayments({ page: state.page, limit: 20, force });
  el.innerHTML = `
    <div class="kpi-grid">
      ${kpiCard('Total Payments', data.total)}
      ${kpiCard('Captured Value', fmtMoney(data.totalCaptured))}
    </div>
    <div class="panel">
      <div class="panel-head">
        <h3>Payment Transactions (Server-Verified)</h3>
        <button class="btn-secondary" id="csv-pay">Export CSV</button>
      </div>
      ${data.payments.length
        ? `<table><thead><tr><th>Razorpay Order</th><th>Payment ID</th><th>Amount</th><th>Status</th><th>Created</th></tr></thead><tbody>
          ${data.payments.map((p) => `<tr>
            <td><code>${esc(p.razorpay_order_id || '—')}</code></td>
            <td><code>${esc(p.razorpay_payment_id || '—')}</code></td>
            <td>${fmtMoney(p.amount_inr)}</td>
            <td><span class="pill ${p.status === 'captured' ? '' : p.status === 'failed' ? 'danger' : 'warn'}">${esc(p.status)}</span></td>
            <td>${fmtDate(p.created_at)}</td>
          </tr>`).join('')}
        </tbody></table>${pagerHtml(data.page, data.limit, data.total)}`
        : emptyHtml('No payments recorded in Supabase yet.')}
    </div>`;
  const csvBtn = document.getElementById('csv-pay');
  if (csvBtn) csvBtn.onclick = () => exportCsv('root-payments.csv', data.payments);
  wirePager(el);
}

async function renderCommunity(el, force) {
  const data = await svc.getCommunity({ page: state.page, limit: 20, force });
  el.innerHTML = `
    <div class="kpi-grid">
      ${kpiCard('Posts', data.postsTotal)}
      ${kpiCard('Comments', data.commentsTotal)}
      ${kpiCard('Discussions', data.discussionsTotal)}
      ${kpiCard('Reports', data.reportsTotal)}
    </div>
    <div class="panel">
      <div class="panel-head"><h3>Content Reports (${data.reportsTotal})</h3></div>
      ${data.reports.length
        ? `<table><thead><tr><th>Type</th><th>Category</th><th>Status</th><th>Submitted</th><th>Actions</th></tr></thead><tbody>
          ${data.reports.map((r) => `<tr>
            <td>${esc(r.content_type)}</td><td>${esc(r.category)}</td><td><span class="pill warn">${esc(r.status)}</span></td><td>${fmtDate(r.created_at)}</td>
            <td>${hasPerm('community.moderate') ? `<button class="btn-sm" data-resolve="${esc(r.id)}">Resolve</button> <button class="btn-secondary" data-dismiss="${esc(r.id)}">Dismiss</button>` : '—'}</td>
          </tr>`).join('')}
        </tbody></table>`
        : emptyHtml('No reported content.')}
    </div>
    <div class="panel">
      <div class="panel-head"><h3>Recent Posts (${data.postsTotal})</h3></div>
      ${data.posts.length
        ? `<table><thead><tr><th>Type</th><th>Title / Body</th><th>Created</th><th>Action</th></tr></thead><tbody>
          ${data.posts.map((p) => `<tr><td>${esc(p.type)}</td><td>${esc((p.title || p.body || '').slice(0, 80))}</td><td>${fmtDate(p.created_at)}</td><td>${hasPerm('community.moderate') ? `<button class="btn-danger" data-del-post="${esc(p.id)}">Remove</button>` : '—'}</td></tr>`).join('')}
        </tbody></table>`
        : emptyHtml('No posts published yet.')}
    </div>`;
  el.querySelectorAll('[data-resolve]').forEach((b) => {
    b.onclick = async () => { await svc.updateReport(b.dataset.resolve, 'resolved'); toast('Report resolved'); loadSection(true); };
  });
  el.querySelectorAll('[data-dismiss]').forEach((b) => {
    b.onclick = async () => { await svc.updateReport(b.dataset.dismiss, 'dismissed'); toast('Report dismissed'); loadSection(true); };
  });
  el.querySelectorAll('[data-del-post]').forEach((b) => {
    b.onclick = async () => { if (!confirm('Delete this post?')) return; await svc.deletePost(b.dataset.delPost); toast('Post deleted'); loadSection(true); };
  });
}

async function renderKrishi(el, force) {
  const data = await svc.getKrishiBhavan(force);
  el.innerHTML = `
    <div class="panel-grid">
      <div class="panel">
        <div class="panel-head"><h3>Publish Scheme</h3></div>
        ${hasPerm('krishi.manage')
          ? `<form id="scheme-form" class="form-stack">
              <input name="title" placeholder="Scheme title" required>
              <textarea name="description" placeholder="Description" rows="3" required></textarea>
              <input name="eligibility" placeholder="Eligibility (optional)">
              <button type="submit" class="btn-primary-inline">Publish Scheme</button>
            </form>`
          : emptyHtml('Read-only access.')}
      </div>
      <div class="panel">
        <div class="panel-head"><h3>Publish Announcement</h3></div>
        ${hasPerm('krishi.manage')
          ? `<form id="ann-form" class="form-stack">
              <input name="title" placeholder="Announcement title" required>
              <textarea name="body" placeholder="Message" rows="3" required></textarea>
              <label><input type="checkbox" name="pinned"> Pin announcement</label>
              <button type="submit" class="btn-primary-inline">Publish Announcement</button>
            </form>`
          : emptyHtml('Read-only access.')}
      </div>
    </div>
    <div class="panel">
      <div class="panel-head"><h3>Farmer Verification Requests (${data.verifications.length})</h3></div>
      ${data.verifications.length
        ? `<table><thead><tr><th>Farmer ID</th><th>Status</th><th>Submitted</th><th>Actions</th></tr></thead><tbody>
          ${data.verifications.map((v) => `<tr><td><code>${esc(String(v.farmer_id).slice(0, 8))}</code></td><td><span class="pill warn">${esc(v.status)}</span></td><td>${fmtDate(v.created_at)}</td>
            <td><button class="btn-sm" data-ver="${esc(v.id)}" data-st="approved">Approve</button> <button class="btn-danger" data-ver="${esc(v.id)}" data-st="rejected">Reject</button></td></tr>`).join('')}
        </tbody></table>`
        : emptyHtml('No farmer verification requests.')}
    </div>
    <div class="panel-grid">
      <div class="panel">
        <h3>Schemes (${data.schemes.length})</h3>
        ${data.schemes.length ? `<table><thead><tr><th>Title</th><th>Created</th></tr></thead><tbody>${data.schemes.map((s) => `<tr><td>${esc(s.title)}</td><td>${fmtDate(s.created_at)}</td></tr>`).join('')}</tbody></table>` : emptyHtml('No schemes published yet.')}
      </div>
      <div class="panel">
        <h3>Announcements (${data.announcements.length})</h3>
        ${data.announcements.length ? `<table><thead><tr><th>Title</th><th>Created</th></tr></thead><tbody>${data.announcements.map((a) => `<tr><td>${esc(a.title)}</td><td>${fmtDate(a.created_at)}</td></tr>`).join('')}</tbody></table>` : emptyHtml('No announcements published yet.')}
      </div>
    </div>`;

  const sf = document.getElementById('scheme-form');
  if (sf) sf.onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(sf);
    await svc.createScheme({ title: fd.get('title'), description: fd.get('description'), eligibility: fd.get('eligibility') });
    toast('Scheme published');
    loadSection(true);
  };
  const af = document.getElementById('ann-form');
  if (af) af.onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(af);
    await svc.createAnnouncement({ title: fd.get('title'), body: fd.get('body'), pinned: Boolean(fd.get('pinned')) });
    toast('Announcement published');
    loadSection(true);
  };
  el.querySelectorAll('[data-ver]').forEach((b) => {
    b.onclick = async () => { await svc.reviewVerification(b.dataset.ver, b.dataset.st); toast(`Verification ${b.dataset.st}`); loadSection(true); };
  });
}

async function renderLearnHub(el, force) {
  const data = await svc.getLearnHub(force);
  el.innerHTML = `
    ${hasPerm('learn.manage') ? `<div class="panel">
      <h3>Add Learning Resource</h3>
      <form id="learn-form" class="form-stack">
        <input name="title" placeholder="Resource title" required>
        <input name="summary" placeholder="Short summary">
        <textarea name="content_markdown" placeholder="Content (Markdown)" rows="4" required></textarea>
        <input name="video_url" placeholder="Video URL (optional)">
        <button type="submit" class="btn-primary-inline">Publish Resource</button>
      </form>
    </div>` : ''}
    <div class="panel">
      <h3>Learning Resources (${data.resources.length})</h3>
      ${data.resources.length
        ? `<table><thead><tr><th>Title</th><th>Offline Ready</th><th>Created</th><th>Action</th></tr></thead><tbody>
          ${data.resources.map((r) => `<tr><td>${esc(r.title)}</td><td>${r.offline_ready ? 'Yes' : 'No'}</td><td>${fmtDate(r.created_at)}</td><td>${hasPerm('learn.manage') ? `<button class="btn-danger" data-del-res="${esc(r.id)}">Delete</button>` : '—'}</td></tr>`).join('')}
        </tbody></table>`
        : emptyHtml('No learning resources created yet.')}
    </div>`;
  const lf = document.getElementById('learn-form');
  if (lf) lf.onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(lf);
    await svc.createResource(Object.fromEntries(fd));
    toast('Resource added');
    loadSection(true);
  };
  el.querySelectorAll('[data-del-res]').forEach((b) => {
    b.onclick = async () => { if (!confirm('Delete this resource?')) return; await svc.deleteResource(b.dataset.delRes); toast('Resource deleted'); loadSection(true); };
  });
}

async function renderWorkHub(el, force) {
  const data = await svc.getWorkHub(force);
  el.innerHTML = `
    <div class="kpi-grid">
      ${kpiCard('Stores', data.stores.length)}
      ${kpiCard('Rental Equipment', data.rentals.length)}
      ${kpiCard('Job Listings', data.jobs.length)}
      ${kpiCard('Job Applications', data.applicationsTotal)}
    </div>
    <div class="panel">
      <h3>Stores</h3>
      ${data.stores.length ? `<table><thead><tr><th>Name</th><th>Description</th><th>Created</th></tr></thead><tbody>${data.stores.map((s) => `<tr><td>${esc(s.name)}</td><td>${esc(s.description)}</td><td>${fmtDate(s.created_at)}</td></tr>`).join('')}</tbody></table>` : emptyHtml('No stores registered yet.')}
    </div>
    <div class="panel">
      <h3>Agricultural Jobs</h3>
      ${data.jobs.length ? `<table><thead><tr><th>Title</th><th>Wage</th><th>Active</th><th>Created</th></tr></thead><tbody>${data.jobs.map((j) => `<tr><td>${esc(j.title)}</td><td>${fmtMoney(j.wage_inr)}</td><td>${j.active ? 'Yes' : 'No'}</td><td>${fmtDate(j.created_at)}</td></tr>`).join('')}</tbody></table>` : emptyHtml('No job listings yet.')}
    </div>`;
}

async function renderNotifications(el, force) {
  const data = await svc.getNotifications(force);
  el.innerHTML = `
    <div class="panel">
      <h3>Send Notification Campaign</h3>
      <form id="notif-form" class="form-stack">
        <input name="title" placeholder="Title" required>
        <textarea name="body" placeholder="Message" rows="3" required></textarea>
        <select name="target_scope">
          <option value="all">All Users</option>
          <option value="role">Specific Role</option>
          <option value="district">Specific District</option>
        </select>
        <input name="target_value" placeholder="Target role or district (optional)">
        <button type="submit" class="btn-primary-inline">Send Campaign</button>
      </form>
    </div>
    <div class="panel">
      <h3>Past Campaigns (${data.campaigns.length})</h3>
      ${data.campaigns.length
        ? `<table><thead><tr><th>Title</th><th>Scope</th><th>Target</th><th>Sent</th></tr></thead><tbody>
          ${data.campaigns.map((c) => `<tr><td>${esc(c.title)}</td><td>${esc(c.target_scope)}</td><td>${esc(c.target_value || 'all')}</td><td>${fmtDate(c.sent_at || c.created_at)}</td></tr>`).join('')}
        </tbody></table>`
        : emptyHtml('No notification campaigns sent yet.')}
    </div>`;
  document.getElementById('notif-form').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    await svc.sendNotification(Object.fromEntries(fd));
    toast('Notification campaign sent');
    loadSection(true);
  };
}

async function renderBlockchain(el, force) {
  const data = await svc.getBlockchain({ page: state.page, limit: 25, force });
  el.innerHTML = `
    <div class="kpi-grid">
      ${kpiCard('Chain Integrity', data.valid ? 'VALID' : 'INVALID')}
      ${kpiCard('Ledger Blocks', data.blocksTotal)}
      ${kpiCard('Transactions', data.transactionsTotal)}
    </div>
    <div class="panel">
      <div class="panel-head">
        <h3>Read-Only Ledger Blocks</h3>
        <button class="btn-secondary" id="csv-blocks">Export CSV</button>
      </div>
      ${data.blocks.length
        ? `<table><thead><tr><th>Index</th><th>Hash</th><th>Previous Hash</th><th>Nonce</th><th>Timestamp</th></tr></thead><tbody>
          ${data.blocks.map((b) => `<tr><td>${b.block_index}</td><td><code>${esc(String(b.hash).slice(0, 20))}…</code></td><td><code>${esc(String(b.previous_hash).slice(0, 20))}…</code></td><td>${b.nonce}</td><td>${fmtDate(Number(b.timestamp_ms))}</td></tr>`).join('')}
        </tbody></table>${pagerHtml(data.page, data.limit, data.blocksTotal)}`
        : emptyHtml('No ledger blocks found in Supabase.')}
    </div>
    <div class="panel">
      <h3>Recent Ledger Transactions</h3>
      ${data.transactions.length
        ? `<table><thead><tr><th>TX ID</th><th>Block</th><th>Type</th><th>Signature</th></tr></thead><tbody>
          ${data.transactions.map((t) => `<tr><td><code>${esc(String(t.tx_id).slice(0, 16))}</code></td><td>${t.block_index}</td><td><span class="pill">${esc(t.tx_type)}</span></td><td><code>${esc(String(t.signature || '—').slice(0, 16))}</code></td></tr>`).join('')}
        </tbody></table>`
        : emptyHtml('No transactions recorded.')}
    </div>`;
  const csvBtn = document.getElementById('csv-blocks');
  if (csvBtn) csvBtn.onclick = () => exportCsv('root-ledger-blocks.csv', data.blocks);
  wirePager(el);
}

async function renderAuditLogs(el, force) {
  const data = await svc.getAuditLogs({ page: state.page, limit: 25, force });
  el.innerHTML = `<div class="panel">
    <div class="panel-head">
      <h3>Immutable Audit Logs (${data.total})</h3>
      <button class="btn-secondary" id="csv-audit">Export CSV</button>
    </div>
    ${data.logs.length
      ? `<table><thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Target</th><th>Metadata</th></tr></thead><tbody>
        ${data.logs.map((l) => `<tr><td>${fmtDate(l.created_at)}</td><td><code>${esc(String(l.actor_id || '—').slice(0, 8))}</code></td><td><span class="pill">${esc(l.action)}</span></td><td>${esc(l.target_table)}:${esc(String(l.target_id || '').slice(0, 10))}</td><td><code>${esc(JSON.stringify(l.metadata || {}))}</code></td></tr>`).join('')}
      </tbody></table>${pagerHtml(data.page, data.limit, data.total)}`
      : emptyHtml('No audit logs recorded yet.')}
  </div>`;
  const csvBtn = document.getElementById('csv-audit');
  if (csvBtn) csvBtn.onclick = () => exportCsv('root-audit-logs.csv', data.logs);
  wirePager(el);
}

async function renderSettings(el, force) {
  const [rolesData, settingsData] = await Promise.all([svc.getRoles(force), svc.getSettings(force)]);
  el.innerHTML = `
    <div class="panel-grid">
      <div class="panel">
        <h3>Assign Admin Role</h3>
        <form id="assign-role-form" class="form-stack">
          <input name="email" type="email" placeholder="User email" required>
          <select name="role_slug">
            ${rolesData.roles.map((r) => `<option value="${esc(r.slug)}">${esc(r.name)}</option>`).join('')}
          </select>
          <button type="submit" class="btn-primary-inline">Assign Role</button>
        </form>
      </div>
      <div class="panel">
        <h3>Active Admin Assignments (${rolesData.assignments.length})</h3>
        ${rolesData.assignments.length
          ? `<table><thead><tr><th>Admin</th><th>Role</th><th>Active</th></tr></thead><tbody>
            ${rolesData.assignments.map((a) => `<tr><td>${esc(a.profiles?.email || a.user_id)}</td><td><span class="pill">${esc(a.admin_roles?.name || a.admin_role_id)}</span></td><td>${a.active ? 'Yes' : 'No'}</td></tr>`).join('')}
          </tbody></table>`
          : emptyHtml('No admin role assignments.')}
      </div>
    </div>
    <div class="panel">
      <h3>RBAC Matrix (${rolesData.permissions.length} permissions)</h3>
      <table><thead><tr><th>Role</th><th>Description</th><th>Permissions</th></tr></thead><tbody>
        ${rolesData.roles.map((r) => `<tr><td><strong>${esc(r.name)}</strong></td><td>${esc(r.description)}</td><td>${(r.admin_role_permissions || []).map((rp) => `<span class="pill">${esc(rp.admin_permissions?.code)}</span>`).join(' ') || '—'}</td></tr>`).join('')}
      </tbody></table>
    </div>
    <div class="panel">
      <h3>Platform Settings (${settingsData.settings.length})</h3>
      ${settingsData.settings.length
        ? `<table><thead><tr><th>Key</th><th>Value</th><th>Updated</th></tr></thead><tbody>${settingsData.settings.map((s) => `<tr><td>${esc(s.key)}</td><td><code>${esc(JSON.stringify(s.value))}</code></td><td>${fmtDate(s.updated_at)}</td></tr>`).join('')}</tbody></table>`
        : emptyHtml('No custom settings configured yet.')}
    </div>`;

  document.getElementById('assign-role-form').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    await svc.assignRole({ email: fd.get('email'), role_slug: fd.get('role_slug'), active: true });
    toast('Admin role assigned');
    loadSection(true);
  };
}

async function loadSection(force = false) {
  const el = document.getElementById('admin-content');
  el.innerHTML = skeletonHtml();
  try {
    const handlers = {
      dashboard: renderDashboard,
      analytics: renderDashboard,
      users: renderUsers,
      marketplace: renderMarketplace,
      payments: renderPayments,
      community: renderCommunity,
      'krishi-bhavan': renderKrishi,
      'learn-hub': renderLearnHub,
      'work-hub': renderWorkHub,
      notifications: renderNotifications,
      blockchain: renderBlockchain,
      'audit-logs': renderAuditLogs,
      settings: renderSettings,
    };
    const fn = handlers[state.section] || renderDashboard;
    await fn(el, force);
  } catch (err) {
    el.innerHTML = `<div class="error-banner">
      <span>${esc(err.message || 'Failed to load dashboard data.')}</span>
      <button class="btn-secondary" id="retry-btn">Retry</button>
    </div>`;
    document.getElementById('retry-btn').onclick = () => loadSection(true);
  }
}

async function boot() {
  if (!svc.hasToken()) {
    location.href = '/login';
    return;
  }

  try {
    const me = await svc.getMe();
    if (!me?.admin?.isAdmin) {
      document.getElementById('admin-boot').hidden = true;
      document.getElementById('admin-denied').hidden = false;
      return;
    }
    state.user = me.user;
    state.admin = me.admin;
    state.section = sectionFromPath(location.pathname);

    if (location.pathname === '/admin' || location.pathname === '/admin/') {
      history.replaceState({ section: 'dashboard' }, '', '/admin/dashboard');
    }

    document.getElementById('admin-boot').hidden = true;
    document.getElementById('admin-shell').hidden = false;
    document.getElementById('admin-email').textContent = me.user.email;
    document.getElementById('admin-role-badges').innerHTML = (me.admin.roles || [])
      .map((r) => `<span class="role-chip">${esc(r.name)}</span>`).join('');

    renderNav();
    await loadSection(true);

    // Realtime subscription for live updates on permitted changes
    state.cleanupRealtime = await svc.subscribeRealtime(() => {
      svc.invalidateCache();
      if (state.section === 'dashboard') loadSection(true);
    });
  } catch (err) {
    document.getElementById('admin-boot').hidden = true;
    if (err.status === 403) {
      document.getElementById('admin-denied').hidden = false;
      return;
    }
    location.href = '/login';
  }
}

window.addEventListener('popstate', () => {
  state.section = sectionFromPath(location.pathname);
  renderNav();
  loadSection(false);
});

document.getElementById('admin-logout').onclick = () => svc.logout();
document.getElementById('denied-logout').onclick = () => svc.logout();
document.getElementById('toggle-sidebar').onclick = () => document.getElementById('sidebar').classList.toggle('collapsed');
document.getElementById('mobile-menu').onclick = () => document.getElementById('sidebar').classList.toggle('open');
document.getElementById('refresh-btn').onclick = () => loadSection(true);
document.getElementById('date-range').onchange = (e) => { state.range = e.target.value; loadSection(true); };

let searchTimer;
document.getElementById('global-search').oninput = (e) => {
  state.search = e.target.value;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    if (state.section === 'users' || state.section === 'marketplace') {
      state.page = 1;
      loadSection(true);
    }
  }, 250);
};

boot();
