-- Root: Granular Admin Permissions, Role Mappings, Indexes, and Helper Functions

-- 1. Seed Admin Permissions
insert into public.admin_permissions (code, description) values
  ('dashboard.view', 'View admin dashboard overview'),
  ('users.view', 'View registered users and profiles'),
  ('users.manage', 'Suspend, reactivate, and edit user account status'),
  ('verification.manage', 'Approve or reject user and farmer verifications'),
  ('marketplace.view', 'View listings, rentals, and orders'),
  ('marketplace.manage', 'Approve, reject, or remove listings'),
  ('payments.view', 'View payments, refunds, and financial summaries'),
  ('payments.manage', 'Initiate refunds and manage payment disputes'),
  ('community.view', 'View posts, comments, discussions, and reports'),
  ('community.moderate', 'Moderate posts, comments, and resolve reports'),
  ('krishi.view', 'View officers, verifications, schemes, and announcements'),
  ('krishi.manage', 'Manage officers, schemes, and official announcements'),
  ('learn.view', 'View Learn Hub resources and categories'),
  ('learn.manage', 'Create, update, and delete Learn Hub resources'),
  ('work.view', 'View stores, rental inventory, jobs, and applications'),
  ('work.manage', 'Manage stores, rentals, and job listings'),
  ('notifications.send', 'Create and send notification campaigns'),
  ('analytics.view', 'View platform analytics and export reports'),
  ('blockchain.view', 'Inspect ledger blocks, transactions, and integrity'),
  ('audit.view', 'View immutable administrative audit logs'),
  ('roles.manage', 'Assign and revoke admin roles and permissions'),
  ('settings.manage', 'Update platform administrative settings')
on conflict (code) do nothing;

-- 2. Map Roles to Permissions
with mapping(role_slug, perm_code) as (
  values
    -- Super Admin: all permissions
    ('super_admin', 'dashboard.view'),
    ('super_admin', 'users.view'),
    ('super_admin', 'users.manage'),
    ('super_admin', 'verification.manage'),
    ('super_admin', 'marketplace.view'),
    ('super_admin', 'marketplace.manage'),
    ('super_admin', 'payments.view'),
    ('super_admin', 'payments.manage'),
    ('super_admin', 'community.view'),
    ('super_admin', 'community.moderate'),
    ('super_admin', 'krishi.view'),
    ('super_admin', 'krishi.manage'),
    ('super_admin', 'learn.view'),
    ('super_admin', 'learn.manage'),
    ('super_admin', 'work.view'),
    ('super_admin', 'work.manage'),
    ('super_admin', 'notifications.send'),
    ('super_admin', 'analytics.view'),
    ('super_admin', 'blockchain.view'),
    ('super_admin', 'audit.view'),
    ('super_admin', 'roles.manage'),
    ('super_admin', 'settings.manage'),
    -- User Admin
    ('user_admin', 'dashboard.view'),
    ('user_admin', 'users.view'),
    ('user_admin', 'users.manage'),
    ('user_admin', 'verification.manage'),
    ('user_admin', 'analytics.view'),
    ('user_admin', 'audit.view'),
    -- Marketplace Admin
    ('marketplace_admin', 'dashboard.view'),
    ('marketplace_admin', 'marketplace.view'),
    ('marketplace_admin', 'marketplace.manage'),
    ('marketplace_admin', 'work.view'),
    ('marketplace_admin', 'work.manage'),
    ('marketplace_admin', 'analytics.view'),
    ('marketplace_admin', 'blockchain.view'),
    -- Finance Admin
    ('finance_admin', 'dashboard.view'),
    ('finance_admin', 'payments.view'),
    ('finance_admin', 'payments.manage'),
    ('finance_admin', 'marketplace.view'),
    ('finance_admin', 'analytics.view'),
    ('finance_admin', 'blockchain.view'),
    ('finance_admin', 'audit.view'),
    -- Content Moderator
    ('content_moderator', 'dashboard.view'),
    ('content_moderator', 'community.view'),
    ('content_moderator', 'community.moderate'),
    ('content_moderator', 'users.view'),
    ('content_moderator', 'notifications.send'),
    -- Krishi Bhavan Admin
    ('krishi_bhavan_admin', 'dashboard.view'),
    ('krishi_bhavan_admin', 'krishi.view'),
    ('krishi_bhavan_admin', 'krishi.manage'),
    ('krishi_bhavan_admin', 'verification.manage'),
    ('krishi_bhavan_admin', 'users.view'),
    ('krishi_bhavan_admin', 'notifications.send'),
    ('krishi_bhavan_admin', 'analytics.view'),
    -- Content Admin
    ('content_admin', 'dashboard.view'),
    ('content_admin', 'learn.view'),
    ('content_admin', 'learn.manage'),
    ('content_admin', 'notifications.send')
)
insert into public.admin_role_permissions (role_id, permission_id)
select r.id, p.id
from mapping m
join public.admin_roles r on r.slug = m.role_slug
join public.admin_permissions p on p.code = m.perm_code
on conflict do nothing;

-- 3. Performance Indexes for Admin Queries & Aggregation
create index if not exists idx_profiles_created_at on public.profiles(created_at desc);
create index if not exists idx_profiles_status on public.profiles(account_status);
create index if not exists idx_user_roles_role on public.user_roles(role);
create index if not exists idx_orders_status_created on public.orders(status, created_at desc);
create index if not exists idx_payments_status_created on public.payments(status, created_at desc);
create index if not exists idx_listings_created_at on public.listings(created_at desc);
create index if not exists idx_content_reports_status_created on public.content_reports(status, created_at desc);
create index if not exists idx_farmer_verifications_status on public.farmer_verifications(status, created_at desc);
create index if not exists idx_audit_logs_created_at on public.audit_logs(created_at desc);
create index if not exists idx_posts_created_at on public.posts(created_at desc);
create index if not exists idx_announcements_created_at on public.announcements(created_at desc);
create index if not exists idx_schemes_created_at on public.schemes(created_at desc);

-- 4. Permission Check Helper (security invoker, safe with RLS)
create or replace function public.has_admin_permission(perm_code text)
returns boolean
language sql
stable
security invoker
as $$
  select exists (
    select 1
    from public.admin_user_assignments a
    join public.admin_roles r on r.id = a.admin_role_id
    left join public.admin_role_permissions rp on rp.role_id = r.id
    left join public.admin_permissions p on p.id = rp.permission_id
    where a.user_id = (select auth.uid())
      and a.active = true
      and (r.slug = 'super_admin' or p.code = perm_code)
  );
$$;

-- 5. Update Audit Logs Policies (append-only for admins; never updatable/deletable)
drop policy if exists "Audit logs admin only" on public.audit_logs;
create policy "Admins read audit logs" on public.audit_logs
  for select to authenticated
  using (public.has_role('admin') or public.has_admin_permission('audit.view'));

create policy "Admins append audit logs" on public.audit_logs
  for insert to authenticated
  with check (
    (select auth.uid()) = actor_id
    and (public.has_role('admin') or public.has_admin_permission('dashboard.view'))
  );
