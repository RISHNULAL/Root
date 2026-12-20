-- Root: Row Level Security (RLS) Policies
-- Follows Supabase best practices: TO authenticated / TO anon, USING + WITH CHECK on updates.

-- Helper function: check if current user has a specific role
create or replace function public.has_role(target_role app_role)
returns boolean
language sql
stable
security invoker
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = (select auth.uid())
      and role = target_role
  );
$$;

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.farmer_profiles enable row level security;
alter table public.buyer_profiles enable row level security;
alter table public.officer_profiles enable row level security;
alter table public.expert_profiles enable row level security;
alter table public.vendor_profiles enable row level security;
alter table public.districts enable row level security;
alter table public.local_bodies enable row level security;
alter table public.officer_assignments enable row level security;
alter table public.farm_locations enable row level security;
alter table public.posts enable row level security;
alter table public.post_media enable row level security;
alter table public.stories enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;
alter table public.saved_posts enable row level security;
alter table public.post_tags enable row level security;
alter table public.listings enable row level security;
alter table public.listing_media enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.shipments enable row level security;
alter table public.order_status_history enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.discussions enable row level security;
alter table public.forum_questions enable row level security;
alter table public.answers enable row level security;
alter table public.mentorship_requests enable row level security;
alter table public.mentorship_relationships enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.resource_categories enable row level security;
alter table public.learning_resources enable row level security;
alter table public.resource_bookmarks enable row level security;
alter table public.schemes enable row level security;
alter table public.announcements enable row level security;
alter table public.farmer_verifications enable row level security;
alter table public.outreach_records enable row level security;
alter table public.stores enable row level security;
alter table public.rental_inventory enable row level security;
alter table public.job_listings enable row level security;
alter table public.job_applications enable row level security;
alter table public.ledger_blocks enable row level security;
alter table public.ledger_transactions enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;

-- ============================================================================
-- A. PROFILES & ROLES
-- ============================================================================
create policy "Profiles are publicly readable" on public.profiles
  for select to anon, authenticated using (true);

create policy "Users can update own profile" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "User roles are readable by authenticated users" on public.user_roles
  for select to authenticated using (true);

-- Non-privileged self-assignment only; officer/admin must be assigned by service_role
create policy "Users can self-assign basic roles" on public.user_roles
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and role in ('farmer', 'consumer', 'mentor', 'vendor')
  );

create policy "Farmer profiles public read" on public.farmer_profiles
  for select to anon, authenticated using (true);
create policy "Farmer profiles owner update" on public.farmer_profiles
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Buyer profiles owner access" on public.buyer_profiles
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Officer profiles public read" on public.officer_profiles
  for select to anon, authenticated using (true);

create policy "Expert profiles public read" on public.expert_profiles
  for select to anon, authenticated using (true);
create policy "Expert profiles owner update" on public.expert_profiles
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Vendor profiles public read" on public.vendor_profiles
  for select to anon, authenticated using (true);
create policy "Vendor profiles owner update" on public.vendor_profiles
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ============================================================================
-- B. LOCATIONS (protect exact farm coordinates)
-- ============================================================================
create policy "Districts public read" on public.districts
  for select to anon, authenticated using (true);
create policy "Local bodies public read" on public.local_bodies
  for select to anon, authenticated using (true);

create policy "Farm locations owner only" on public.farm_locations
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Officer assignments readable by officers" on public.officer_assignments
  for select to authenticated
  using ((select auth.uid()) = officer_id or public.has_role('admin'));

-- ============================================================================
-- C. SOCIAL FEEDS
-- ============================================================================
create policy "Posts public read" on public.posts
  for select to anon, authenticated using (true);
create policy "Posts author insert" on public.posts
  for insert to authenticated with check ((select auth.uid()) = author_id);
create policy "Posts author update" on public.posts
  for update to authenticated
  using ((select auth.uid()) = author_id)
  with check ((select auth.uid()) = author_id);
create policy "Posts author delete" on public.posts
  for delete to authenticated using ((select auth.uid()) = author_id);

create policy "Post media public read" on public.post_media
  for select to anon, authenticated using (true);
create policy "Stories public read" on public.stories
  for select to anon, authenticated using (expires_at > now());
create policy "Stories author insert" on public.stories
  for insert to authenticated with check ((select auth.uid()) = author_id);

create policy "Likes public read" on public.likes
  for select to anon, authenticated using (true);
create policy "Likes owner manage" on public.likes
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Comments public read" on public.comments
  for select to anon, authenticated using (true);
create policy "Comments author insert" on public.comments
  for insert to authenticated with check ((select auth.uid()) = author_id);

create policy "Saved posts owner only" on public.saved_posts
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Post tags public read" on public.post_tags
  for select to anon, authenticated using (true);

-- ============================================================================
-- D. MARKETPLACE
-- ============================================================================
create policy "Listings public read" on public.listings
  for select to anon, authenticated using (true);
create policy "Listings seller manage" on public.listings
  for all to authenticated
  using ((select auth.uid()) = seller_id)
  with check ((select auth.uid()) = seller_id);

create policy "Listing media public read" on public.listing_media
  for select to anon, authenticated using (true);

create policy "Orders participant read" on public.orders
  for select to authenticated
  using ((select auth.uid()) in (buyer_id, seller_id));

create policy "Order items participant read" on public.order_items
  for select to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (select auth.uid()) in (o.buyer_id, o.seller_id)
    )
  );

create policy "Payments participant read" on public.payments
  for select to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (select auth.uid()) in (o.buyer_id, o.seller_id)
    )
  );

create policy "Shipments participant read" on public.shipments
  for select to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (select auth.uid()) in (o.buyer_id, o.seller_id)
    )
  );

create policy "Order history participant read" on public.order_status_history
  for select to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (select auth.uid()) in (o.buyer_id, o.seller_id)
    )
  );

-- ============================================================================
-- E. COMMUNITY, FORUM & MESSAGING
-- ============================================================================
create policy "Groups public read" on public.groups
  for select to anon, authenticated using (true);
create policy "Group members read" on public.group_members
  for select to authenticated using (true);
create policy "Group members self join" on public.group_members
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "Discussions public read" on public.discussions
  for select to anon, authenticated using (true);
create policy "Discussions author insert" on public.discussions
  for insert to authenticated with check ((select auth.uid()) = author_id);

create policy "Forum questions public read" on public.forum_questions
  for select to anon, authenticated using (true);
create policy "Forum questions author insert" on public.forum_questions
  for insert to authenticated with check ((select auth.uid()) = author_id);

create policy "Answers public read" on public.answers
  for select to anon, authenticated using (true);
create policy "Answers author insert" on public.answers
  for insert to authenticated with check ((select auth.uid()) = author_id);

create policy "Mentorship requests participant access" on public.mentorship_requests
  for all to authenticated
  using ((select auth.uid()) in (mentee_id, mentor_id))
  with check ((select auth.uid()) in (mentee_id, mentor_id));

create policy "Mentorship relationships participant read" on public.mentorship_relationships
  for select to authenticated
  using ((select auth.uid()) in (mentee_id, mentor_id));

create policy "Conversations member read" on public.conversations
  for select to authenticated
  using (
    exists (
      select 1 from public.conversation_members cm
      where cm.conversation_id = id and cm.user_id = (select auth.uid())
    )
  );

create policy "Conversation members read" on public.conversation_members
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Messages conversation member read" on public.messages
  for select to authenticated
  using (
    exists (
      select 1 from public.conversation_members cm
      where cm.conversation_id = conversation_id and cm.user_id = (select auth.uid())
    )
  );
create policy "Messages conversation member insert" on public.messages
  for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and exists (
      select 1 from public.conversation_members cm
      where cm.conversation_id = conversation_id and cm.user_id = (select auth.uid())
    )
  );

-- ============================================================================
-- F. LEARN HUB
-- ============================================================================
create policy "Resource categories public read" on public.resource_categories
  for select to anon, authenticated using (true);
create policy "Learning resources public read" on public.learning_resources
  for select to anon, authenticated using (true);
create policy "Resource bookmarks owner only" on public.resource_bookmarks
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ============================================================================
-- G. KRISHI BHAVAN PORTAL
-- ============================================================================
create policy "Schemes public read" on public.schemes
  for select to anon, authenticated using (true);
create policy "Schemes officer insert" on public.schemes
  for insert to authenticated
  with check (public.has_role('officer') and (select auth.uid()) = published_by);

create policy "Announcements public read" on public.announcements
  for select to anon, authenticated using (true);
create policy "Announcements officer insert" on public.announcements
  for insert to authenticated
  with check (public.has_role('officer') and (select auth.uid()) = published_by);

create policy "Farmer verifications owner or officer read" on public.farmer_verifications
  for select to authenticated
  using ((select auth.uid()) = farmer_id or public.has_role('officer'));
create policy "Farmer verifications owner insert" on public.farmer_verifications
  for insert to authenticated
  with check ((select auth.uid()) = farmer_id);

create policy "Outreach records officer only" on public.outreach_records
  for all to authenticated
  using (public.has_role('officer'))
  with check (public.has_role('officer') and (select auth.uid()) = officer_id);

-- ============================================================================
-- H. SELLER & WORK HUB
-- ============================================================================
create policy "Stores public read" on public.stores
  for select to anon, authenticated using (true);
create policy "Stores owner manage" on public.stores
  for all to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "Rental inventory public read" on public.rental_inventory
  for select to anon, authenticated using (true);

create policy "Job listings public read" on public.job_listings
  for select to anon, authenticated using (true);
create policy "Job listings employer manage" on public.job_listings
  for all to authenticated
  using ((select auth.uid()) = employer_id)
  with check ((select auth.uid()) = employer_id);

create policy "Job applications participant read" on public.job_applications
  for select to authenticated
  using (
    (select auth.uid()) = applicant_id
    or exists (
      select 1 from public.job_listings j
      where j.id = job_id and j.employer_id = (select auth.uid())
    )
  );
create policy "Job applications applicant insert" on public.job_applications
  for insert to authenticated
  with check ((select auth.uid()) = applicant_id);

-- ============================================================================
-- I. BLOCKCHAIN, NOTIFICATIONS & AUDIT
-- ============================================================================
create policy "Ledger blocks public read" on public.ledger_blocks
  for select to anon, authenticated using (true);
create policy "Ledger transactions public read" on public.ledger_transactions
  for select to anon, authenticated using (true);

create policy "Notifications owner only" on public.notifications
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Audit logs admin only" on public.audit_logs
  for select to authenticated using (public.has_role('admin'));
