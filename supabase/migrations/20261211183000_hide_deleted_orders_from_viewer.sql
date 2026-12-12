-- Keep soft-deleted order history available to Admin while excluding it from
-- Viewer reads. The row remains stored and Admin can still restore it.
drop policy if exists "read orders" on public.orders;

create policy "read orders" on public.orders
  for select to authenticated
  using (public.is_admin() or deleted_at is null);
