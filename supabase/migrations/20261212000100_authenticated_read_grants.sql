-- Remove non-read privileges from API roles and remove any anon/public reads.
-- Preserve existing authenticated SELECT grants while bringing the missing
-- read grants into line with the app's direct PostgREST queries.
revoke insert, update, delete, truncate, references, trigger, maintain
  on table public.profiles, public.payment_settings, public.billing_cycles, public.orders,
  public.payments, public.payment_allocations, public.installment_plans, public.installment_payments,
  public.ledger_entries, public.cycle_closings, public.report_email_send_requests
  from public, anon, authenticated;
revoke select on table public.profiles, public.payment_settings, public.billing_cycles, public.orders,
  public.payments, public.payment_allocations, public.installment_plans, public.installment_payments,
  public.ledger_entries, public.cycle_closings, public.report_email_send_requests, public.installment_summary
  from public, anon;
revoke insert, update, delete, truncate, references, trigger, maintain
  on table public.installment_summary from public, anon, authenticated;

grant select on table public.profiles, public.payment_settings, public.billing_cycles, public.orders,
  public.payments, public.payment_allocations, public.installment_plans, public.installment_payments,
  public.ledger_entries, public.cycle_closings, public.report_email_send_requests, public.installment_summary
  to authenticated;

-- Admin installment creation is column-limited and separately guarded by the
-- existing "admin inserts plans" RLS policy.
grant insert (name, total_amount) on table public.installment_plans to authenticated;
