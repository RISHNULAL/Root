-- Root: Initial Normalized PostgreSQL Schema
-- Preserves all existing Root features, roles, marketplace, community, and blockchain ledger.

create extension if not exists "pgcrypto";

-- ============================================================================
-- A. AUTHENTICATION & USER MANAGEMENT
-- ============================================================================
create type app_role as enum ('farmer', 'consumer', 'officer', 'mentor', 'vendor', 'admin');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  legacy_id text unique,
  email text not null unique,
  name text not null,
  avatar_url text,
  bio text default '',
  wallet_address text unique,
  wallet_public_key text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid not null references public.profiles(id) on delete cascade,
  role app_role not null,
  assigned_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

create table public.farmer_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  farm_name text default '',
  years_farming integer,
  crops text[] default '{}',
  is_verified boolean not null default false,
  verified_at timestamptz,
  verified_by uuid references public.profiles(id)
);

create table public.buyer_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  preferred_district text default '',
  delivery_notes text default ''
);

create table public.officer_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  krishi_bhavan_name text not null default '',
  designation text not null default 'Agricultural Officer',
  employee_code text
);

create table public.expert_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  specialty text default '',
  years_experience integer,
  available_for_mentorship boolean not null default true
);

create table public.vendor_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  store_name text not null default '',
  gst_number text default '',
  verified boolean not null default false
);

-- ============================================================================
-- B. FARMER LOCATION MANAGEMENT
-- ============================================================================
create table public.districts (
  id serial primary key,
  name text not null unique,
  state text not null default 'Kerala'
);

create table public.local_bodies (
  id serial primary key,
  district_id integer not null references public.districts(id) on delete cascade,
  name text not null,
  type text not null default 'panchayat', -- panchayat, municipality, corporation, block
  unique (district_id, name)
);

create table public.officer_assignments (
  id uuid primary key default gen_random_uuid(),
  officer_id uuid not null references public.profiles(id) on delete cascade,
  district_id integer not null references public.districts(id) on delete cascade,
  local_body_id integer references public.local_bodies(id) on delete set null,
  assigned_at timestamptz not null default now(),
  unique (officer_id, district_id, local_body_id)
);

create table public.farm_locations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  district_id integer references public.districts(id),
  local_body_id integer references public.local_bodies(id),
  place text default '',
  -- Private exact coordinates (protected by RLS, never exposed in public queries)
  latitude double precision,
  longitude double precision,
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- C. SOCIAL FEEDS
-- ============================================================================
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  author_id uuid not null references public.profiles(id) on delete cascade,
  type text not null default 'update', -- update, harvest, official, seed, question
  title text default '',
  body text not null,
  district_id integer references public.districts(id),
  local_body_id integer references public.local_bodies(id),
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.post_media (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  storage_path text not null,
  media_type text not null default 'image', -- image, video
  created_at timestamptz not null default now()
);

create table public.stories (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null,
  caption text default '',
  expires_at timestamptz not null default (now() + interval '24 hours'),
  created_at timestamptz not null default now()
);

create table public.likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table public.saved_posts (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table public.post_tags (
  post_id uuid not null references public.posts(id) on delete cascade,
  tag text not null,
  primary key (post_id, tag)
);

-- ============================================================================
-- D. MARKETPLACE
-- ============================================================================
create table public.listings (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  seller_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  category text not null default 'produce', -- produce, seed, equipment, rental
  description text default '',
  price_inr numeric(12, 2) not null check (price_inr >= 0),
  unit text not null default 'kg',
  stock numeric(12, 2) not null default 0 check (stock >= 0),
  harvest_date date,
  district_id integer references public.districts(id),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.listing_media (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  storage_path text not null,
  created_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  buyer_id uuid not null references public.profiles(id) on delete restrict,
  seller_id uuid not null references public.profiles(id) on delete restrict,
  total_amount_inr numeric(12, 2) not null check (total_amount_inr >= 0),
  status text not null default 'pending_payment', -- pending_payment, paid_escrow, shipped, delivered, released, rejected, refunded, cancelled
  payment_mode text not null default 'razorpay', -- razorpay, demo_wallet
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete restrict,
  quantity numeric(12, 2) not null check (quantity > 0),
  unit_price_inr numeric(12, 2) not null check (unit_price_inr >= 0)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  razorpay_order_id text unique,
  razorpay_payment_id text unique,
  razorpay_signature text,
  amount_inr numeric(12, 2) not null,
  status text not null default 'created', -- created, captured, failed, refunded
  refund_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.shipments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  tracking_note text default '',
  shipped_at timestamptz,
  delivered_at timestamptz
);

create table public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null,
  changed_by uuid references public.profiles(id),
  note text default '',
  created_at timestamptz not null default now()
);

-- ============================================================================
-- E. COMMUNITY & FORUM
-- ============================================================================
create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text default '',
  district_id integer references public.districts(id),
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table public.discussions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.groups(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create table public.forum_questions (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  author_id uuid not null references public.profiles(id) on delete cascade,
  target_role text not null default 'any', -- any, officer, expert
  title text not null,
  body text not null,
  district_id integer references public.districts(id),
  created_at timestamptz not null default now()
);

create table public.answers (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.forum_questions(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  is_accepted boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.mentorship_requests (
  id uuid primary key default gen_random_uuid(),
  mentee_id uuid not null references public.profiles(id) on delete cascade,
  mentor_id uuid not null references public.profiles(id) on delete cascade,
  message text default '',
  status text not null default 'pending', -- pending, accepted, declined
  created_at timestamptz not null default now()
);

create table public.mentorship_relationships (
  id uuid primary key default gen_random_uuid(),
  mentor_id uuid not null references public.profiles(id) on delete cascade,
  mentee_id uuid not null references public.profiles(id) on delete cascade,
  started_at timestamptz not null default now(),
  unique (mentor_id, mentee_id)
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now()
);

create table public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (conversation_id, user_id)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- F. LEARN HUB
-- ============================================================================
create table public.resource_categories (
  id serial primary key,
  slug text not null unique,
  name text not null
);

create table public.learning_resources (
  id uuid primary key default gen_random_uuid(),
  category_id integer references public.resource_categories(id),
  title text not null,
  summary text default '',
  content_markdown text not null,
  video_url text default '',
  media_path text default '',
  offline_ready boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.resource_bookmarks (
  resource_id uuid not null references public.learning_resources(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (resource_id, user_id)
);

-- ============================================================================
-- G. KRISHI BHAVAN PORTAL
-- ============================================================================
create table public.schemes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  eligibility text default '',
  district_id integer references public.districts(id),
  published_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  title text not null,
  body text not null,
  pinned boolean not null default false,
  poster_path text default '',
  district_id integer references public.districts(id),
  published_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.farmer_verifications (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.profiles(id) on delete cascade,
  document_path text not null,
  status text not null default 'pending', -- pending, approved, rejected
  reviewed_by uuid references public.profiles(id),
  review_note text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.outreach_records (
  id uuid primary key default gen_random_uuid(),
  officer_id uuid not null references public.profiles(id),
  district_id integer references public.districts(id),
  title text not null,
  notes text default '',
  created_at timestamptz not null default now()
);

-- ============================================================================
-- H. SELLER & WORK HUB
-- ============================================================================
create table public.stores (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles(id) on delete cascade,
  name text not null,
  description text default '',
  district_id integer references public.districts(id),
  created_at timestamptz not null default now()
);

create table public.rental_inventory (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null unique references public.listings(id) on delete cascade,
  daily_rate_inr numeric(12, 2) not null check (daily_rate_inr >= 0),
  deposit_inr numeric(12, 2) not null default 0,
  available boolean not null default true
);

create table public.job_listings (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  employer_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text default '',
  wage_inr numeric(10, 2),
  district_id integer references public.districts(id),
  local_body_id integer references public.local_bodies(id),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.job_applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.job_listings(id) on delete cascade,
  applicant_id uuid not null references public.profiles(id) on delete cascade,
  note text default '',
  status text not null default 'applied', -- applied, accepted, rejected
  created_at timestamptz not null default now(),
  unique (job_id, applicant_id)
);

-- ============================================================================
-- I. BLOCKCHAIN & CORE ENGINE
-- ============================================================================
create table public.ledger_blocks (
  block_index integer primary key,
  timestamp_ms bigint not null,
  previous_hash text not null,
  nonce bigint not null,
  hash text not null unique,
  created_at timestamptz not null default now()
);

create table public.ledger_transactions (
  tx_id text primary key,
  block_index integer not null references public.ledger_blocks(block_index) on delete cascade,
  tx_type text not null,
  payload jsonb not null,
  signature text not null default '',
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text default '',
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  action text not null,
  target_table text,
  target_id text,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Helpful indexes for common queries
create index idx_posts_district_created on public.posts(district_id, created_at desc);
create index idx_listings_category_active on public.listings(category, active);
create index idx_orders_buyer on public.orders(buyer_id, created_at desc);
create index idx_orders_seller on public.orders(seller_id, created_at desc);
create index idx_messages_conversation on public.messages(conversation_id, created_at asc);
create index idx_notifications_user_unread on public.notifications(user_id, read, created_at desc);
