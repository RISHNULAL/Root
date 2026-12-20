-- Root: Storage Buckets, Storage Policies, and Auth/Profile Triggers

-- 1. Storage Buckets
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('profile-images', 'profile-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('post-media', 'post-media', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'video/mp4']),
  ('story-media', 'story-media', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'video/mp4']),
  ('product-images', 'product-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('learning-media', 'learning-media', true, 20971520, array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'application/pdf']),
  ('verification-documents', 'verification-documents', false, 10485760, array['image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do nothing;

-- Public read for public buckets
create policy "Public media read" on storage.objects
  for select to anon, authenticated
  using (bucket_id in ('profile-images', 'post-media', 'story-media', 'product-images', 'learning-media'));

-- Authenticated users can upload/update/delete their own folder (<user_id>/...)
create policy "Users upload own media" on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('profile-images', 'post-media', 'story-media', 'product-images', 'verification-documents')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users update own media" on storage.objects
  for update to authenticated
  using ((storage.foldername(name))[1] = (select auth.uid())::text)
  with check ((storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Users delete own media" on storage.objects
  for delete to authenticated
  using ((storage.foldername(name))[1] = (select auth.uid())::text);

-- Private verification documents: only owner or officer can read
create policy "Verification docs owner or officer read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'verification-documents'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or public.has_role('officer')
    )
  );

-- 2. Auto-create profile row on new auth.users signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'name', split_part(coalesce(new.email, 'user'), '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. Enable Realtime on key tables
alter publication supabase_realtime add table
  public.posts,
  public.comments,
  public.likes,
  public.messages,
  public.orders,
  public.announcements,
  public.notifications;
