-- Root: Super Admin Panel Schema & RBAC
-- Extends existing schema with granular admin roles, content reports, campaigns, and settings.

alter table public.profiles
  add column if not exists account_status text not null default 'active',
  add column if not exists last_active_at timestamptz;

create table if not exists public.admin_roles (
  id serial primary key,
  slug text not null unique, -- super_admin, user_admin, marketplace_admin, finance_admin, content_moderator, krishi_bhavan_admin, content_admin
  name text not null,
  description text default ''
);

create table if not exists public.admin_permissions (
  id serial primary key,
  code text not null unique,
  description text default ''
);

create table if not exists public.admin_role_permissions (
  role_id integer not null references public.admin_roles(id) on delete cascade,
  permission_id integer not null references public.admin_permissions(id) on delete cascade,
  primary key (role_id, permission_id)
);

create table if not exists public.admin_user_assignments (
  user_id uuid not null references public.profiles(id) on delete cascade,
  admin_role_id integer not null references public.admin_roles(id) on delete cascade,
  assigned_by uuid references public.profiles(id),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (user_id, admin_role_id)
);

create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reported_user_id uuid references public.profiles(id) on delete set null,
  content_type text not null, -- post, comment, listing, forum_question, user
  content_id text not null,
  category text not null, -- spam, fraud, abuse, misinformation, other
  description text default '',
  assigned_moderator_id uuid references public.profiles(id),
  status text not null default 'pending', -- pending, investigating, resolved, dismissed
  admin_notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notification_campaigns (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  target_scope text not null default 'all', -- all, district, role
  target_value text default '',
  scheduled_for timestamptz,
  sent_at timestamptz,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.admin_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);

create table if not exists public.fraud_alerts (
  id uuid primary key default gen_random_uuid(),
  alert_type text not null, -- duplicate_account, duplicate_listing, unusual_tx, repeated_complaints
  severity text not null default 'medium', -- low, medium, high
  target_id text not null,
  summary text not null,
  status text not null default 'open', -- open, reviewed, dismissed
  reviewed_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- Seed the 7 Admin Roles
insert into public.admin_roles (slug, name, description) values
  ('super_admin', 'Super Admin', 'Complete platform control'),
  ('user_admin', 'User Admin', 'User management and verification'),
  ('marketplace_admin', 'Marketplace Admin', 'Products, rentals, orders and disputes'),
  ('finance_admin', 'Finance Admin', 'Payments, refunds and financial reports'),
  ('content_moderator', 'Content Moderator', 'Feed, posts, comments and forum moderation'),
  ('krishi_bhavan_admin', 'Krishi Bhavan Admin', 'Officers, farmers, schemes and announcements'),
  ('content_admin', 'Content Admin', 'Learn Hub and educational resources')
on conflict (slug) do nothing;

-- Enable RLS
alter table public.admin_roles enable row level security;
alter table public.admin_permissions enable row level security;
alter table public.admin_role_permissions enable row level security;
alter table public.admin_user_assignments enable row level security;
alter table public.content_reports enable row level security;
alter table public.notification_campaigns enable row level security;
alter table public.admin_settings enable row level security;
alter table public.fraud_alerts enable row level security;

create policy "Admins read admin_roles" on public.admin_roles
  for select to authenticated using (public.has_role('admin'));
create policy "Admins read admin_permissions" on public.admin_permissions
  for select to authenticated using (public.has_role('admin'));
create policy "Admins read admin_role_permissions" on public.admin_role_permissions
  for select to authenticated using (public.has_role('admin'));
create policy "Admins read admin_user_assignments" on public.admin_user_assignments
  for select to authenticated using (public.has_role('admin'));

create policy "Users can submit content_reports" on public.content_reports
  for insert to authenticated with check ((select auth.uid()) = reporter_id);
create policy "Admins manage content_reports" on public.content_reports
  for all to authenticated
  using (public.has_role('admin'))
  with check (public.has_role('admin'));

create policy "Admins manage notification_campaigns" on public.notification_campaigns
  for all to authenticated
  using (public.has_role('admin'))
  with check (public.has_role('admin'));

create policy "Admins manage admin_settings" on public.admin_settings
  for all to authenticated
  using (public.has_role('admin'))
  with check (public.has_role('admin'));

create policy "Admins manage fraud_alerts" on public.fraud_alerts
  for all to authenticated
  using (public.has_role('admin'))
  with check (public.has_role('admin'));
