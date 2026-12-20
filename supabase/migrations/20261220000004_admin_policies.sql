-- Root: Admin Read-All Policies
-- Allows users with the 'admin' role in public.user_roles to view all project records.

create policy "Admin read all orders" on public.orders
  for select to authenticated using (public.has_role('admin'));

create policy "Admin read all order_items" on public.order_items
  for select to authenticated using (public.has_role('admin'));

create policy "Admin read all payments" on public.payments
  for select to authenticated using (public.has_role('admin'));

create policy "Admin read all shipments" on public.shipments
  for select to authenticated using (public.has_role('admin'));

create policy "Admin read all order_status_history" on public.order_status_history
  for select to authenticated using (public.has_role('admin'));

create policy "Admin read all farm_locations" on public.farm_locations
  for select to authenticated using (public.has_role('admin'));

create policy "Admin read all farmer_verifications" on public.farmer_verifications
  for select to authenticated using (public.has_role('admin'));

create policy "Admin read all outreach_records" on public.outreach_records
  for select to authenticated using (public.has_role('admin'));

create policy "Admin read all saved_posts" on public.saved_posts
  for select to authenticated using (public.has_role('admin'));

create policy "Admin read all conversations" on public.conversations
  for select to authenticated using (public.has_role('admin'));

create policy "Admin read all conversation_members" on public.conversation_members
  for select to authenticated using (public.has_role('admin'));

create policy "Admin read all messages" on public.messages
  for select to authenticated using (public.has_role('admin'));

create policy "Admin read all notifications" on public.notifications
  for select to authenticated using (public.has_role('admin'));

create policy "Admin read all job_applications" on public.job_applications
  for select to authenticated using (public.has_role('admin'));

create policy "Admin read all mentorship_requests" on public.mentorship_requests
  for select to authenticated using (public.has_role('admin'));

create policy "Admin read all mentorship_relationships" on public.mentorship_relationships
  for select to authenticated using (public.has_role('admin'));
