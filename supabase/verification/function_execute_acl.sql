-- Read-only ACL check for app-owned public functions.
-- Run with: supabase db query --remote=<project-ref> --read-only --file supabase/verification/function_execute_acl.sql
-- Expected result: zero rows. Update this allowlist when an app function is added.
with expected(signature, authenticated_allowed) as (
  values
    ('cancel_order(uuid,bigint,text)', true),
    ('close_billing_cycle(uuid)', true),
    ('create_order_with_snapshot(date,text,bigint,boolean,uuid,text,jsonb)', true),
    ('get_report_email_snapshot_for_admin()', true),
    ('get_report_email_snapshot()', false),
    ('guard_allocated_order_financial_fields()', false),
    ('guard_billing_cycle_date_update()', false),
    ('guard_installment_payment_insert()', false),
    ('handle_new_user()', false),
    ('is_admin()', true),
    ('is_valid_order_item_snapshot(jsonb)', true),
    ('normalize_shopee_order_url()', false),
    ('record_full_order_payment(uuid[],date,text)', false),
    ('record_installment_payment(uuid,date,bigint,text)', true),
    ('record_order_payment(uuid[],bigint,date,text)', true),
    ('reject_app_hard_delete()', false),
    ('reject_closed_cycle_order_write()', false),
    ('reject_installment_payment_update()', false),
    ('reopen_billing_cycle(uuid)', true),
    ('restore_deleted_order(uuid)', true),
    ('serialize_order_write()', false),
    ('shopee_order_id_from_url(text)', true),
    ('soft_delete_order(uuid)', true),
    ('update_installment_payment_settings(text)', true),
    ('update_installment_plan_qr(uuid,text)', true),
    ('update_my_display_name(text)', true),
    ('update_my_profile(text,text)', true),
    ('update_order_for_delivery(uuid,date,text,bigint,text,text)', true),
    ('update_order(uuid,date,text,bigint,uuid,text,text)', false),
    ('update_payment_settings(text,text)', true),
    ('validate_order_cycle_and_description()', false)
), actual as (
  select p.oid::regprocedure::text as signature,
    has_function_privilege('anon', p.oid, 'EXECUTE') as anon_allowed,
    has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated_allowed,
    exists (
      select 1
      from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) acl
      where acl.grantee = 0 and acl.privilege_type = 'EXECUTE'
    ) as public_allowed
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.prokind = 'f'
    and p.oid::regprocedure::text <> 'rls_auto_enable()'
), violations as (
  select coalesce(e.signature, a.signature) as signature,
    a.anon_allowed,
    a.public_allowed,
    a.authenticated_allowed,
    e.authenticated_allowed as expected_authenticated_allowed
  from expected e
  full outer join actual a using (signature)
  where e.signature is null
     or a.signature is null
     or a.anon_allowed
     or a.public_allowed
     or a.authenticated_allowed is distinct from e.authenticated_allowed
), optional_event_trigger as (
  select p.oid::regprocedure::text as signature,
    has_function_privilege('anon', p.oid, 'EXECUTE') as anon_allowed,
    exists (
      select 1
      from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) acl
      where acl.grantee = 0 and acl.privilege_type = 'EXECUTE'
    ) as public_allowed,
    has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated_allowed
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.prokind = 'f'
    and p.oid::regprocedure::text = 'rls_auto_enable()'
)
select * from violations
union all
select signature, anon_allowed, public_allowed, authenticated_allowed, false
from optional_event_trigger
where anon_allowed or public_allowed or authenticated_allowed
order by 1;
