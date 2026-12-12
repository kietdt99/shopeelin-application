-- Add the authenticated Admin preview wrapper and keep the plan array stable.
-- The underlying service-role snapshot and daily retention job are installed by
-- 20261206130000_report_email_snapshot_and_retention.sql.
create or replace function public.get_report_email_snapshot()
returns jsonb
language sql
stable
security invoker
set search_path = pg_catalog, public
as $$
  with retained_orders as (
    select id, billing_cycle_id, amount, status
    from public.orders
    where deleted_at is null
  ),
  allocations_by_order as (
    select allocation.order_id, sum(allocation.amount)::bigint as amount
    from public.payment_allocations allocation
    join retained_orders retained on retained.id = allocation.order_id
    group by allocation.order_id
  ),
  cycles_with_debt as (
    select cycle.id, cycle.label, cycle.starts_on, cycle.ends_on,
           sum(greatest(0, retained.amount - coalesce(allocation.amount, 0)))::bigint as amount
    from public.billing_cycles cycle
    join retained_orders retained
      on retained.billing_cycle_id = cycle.id and retained.status = 'unpaid'
    left join allocations_by_order allocation on allocation.order_id = retained.id
    group by cycle.id, cycle.label, cycle.starts_on, cycle.ends_on
    having sum(greatest(0, retained.amount - coalesce(allocation.amount, 0))) > 0
  )
  select jsonb_build_object(
    'timestamp', statement_timestamp(),
    'content', jsonb_build_object(
      'outstanding', greatest(
        0,
        coalesce((select sum(amount) from retained_orders where status <> 'cancelled'), 0)
        - coalesce((select sum(allocation.amount)
                    from public.payment_allocations allocation
                    join retained_orders retained on retained.id = allocation.order_id), 0)
        + coalesce((select sum(amount) from public.ledger_entries), 0)
      ),
      'cycles', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', id,
          'label', label,
          'starts_on', starts_on,
          'ends_on', ends_on,
          'amount', amount
        ) order by starts_on desc)
        from cycles_with_debt
      ), '[]'::jsonb),
      'plans', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', id,
          'name', name,
          'total_amount', total_amount,
          'total_paid', total_paid
        ) order by name, id)
        from public.installment_summary
        where total_amount > total_paid
      ), '[]'::jsonb)
    )
  );
$$;

revoke all on function public.get_report_email_snapshot() from public, anon, authenticated;
grant execute on function public.get_report_email_snapshot() to service_role;

create or replace function public.get_report_email_snapshot_for_admin()
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Only an authenticated admin can read the report snapshot'
      using errcode = '42501';
  end if;
  return public.get_report_email_snapshot();
end;
$$;
alter function public.get_report_email_snapshot_for_admin() owner to postgres;
revoke all on function public.get_report_email_snapshot_for_admin() from public, anon, authenticated, service_role;
grant execute on function public.get_report_email_snapshot_for_admin() to authenticated;
