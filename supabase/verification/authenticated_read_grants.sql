-- Returns no rows when app read access is covered by RLS, anon has no data
-- access, and plan creation stays limited to its two intended columns.
with expected(relation_name, allow_plan_insert) as (
  values
    ('profiles', false),
    ('payment_settings', false),
    ('billing_cycles', false),
    ('orders', false),
    ('payments', false),
    ('payment_allocations', false),
    ('installment_plans', true),
    ('installment_payments', false),
    ('ledger_entries', false),
    ('cycle_closings', false),
    ('report_email_send_requests', false),
    ('installment_summary', false)
), privileges as (
  select e.relation_name,
         e.allow_plan_insert,
         case when e.relation_name = 'installment_summary' then exists (
                select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
                where n.nspname = 'public' and c.relname = e.relation_name
                  and c.reloptions @> array['security_invoker=true']::text[]
              ) else coalesce((select c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
                               where n.nspname = 'public' and c.relname = e.relation_name), false)
         end as rls_enabled,
         (e.relation_name = 'installment_summary' or exists (
           select 1 from pg_policies p
           where p.schemaname = 'public'
             and p.tablename = e.relation_name
             and p.cmd = 'SELECT'
             and 'authenticated' = any (p.roles)
         )) as auth_select_policy,
         has_table_privilege('authenticated', format('public.%I', e.relation_name), 'select') as auth_select,
         has_table_privilege('anon', format('public.%I', e.relation_name), 'select') as anon_select,
         has_any_column_privilege('authenticated', format('public.%I', e.relation_name), 'insert') as auth_insert,
         has_table_privilege('authenticated', format('public.%I', e.relation_name), 'update') as auth_update,
         has_table_privilege('authenticated', format('public.%I', e.relation_name), 'delete') as auth_delete,
         has_table_privilege('authenticated', format('public.%I', e.relation_name), 'truncate') as auth_truncate,
         has_table_privilege('authenticated', format('public.%I', e.relation_name), 'trigger') as auth_trigger,
         has_table_privilege('authenticated', format('public.%I', e.relation_name), 'references') as auth_references,
         has_table_privilege('authenticated', format('public.%I', e.relation_name), 'maintain') as auth_maintain,
         has_table_privilege('anon', format('public.%I', e.relation_name), 'insert') as anon_table_insert,
         has_table_privilege('anon', format('public.%I', e.relation_name), 'update') as anon_update,
         has_table_privilege('anon', format('public.%I', e.relation_name), 'delete') as anon_delete,
         has_table_privilege('anon', format('public.%I', e.relation_name), 'truncate') as anon_truncate,
         has_table_privilege('anon', format('public.%I', e.relation_name), 'trigger') as anon_trigger,
         has_table_privilege('anon', format('public.%I', e.relation_name), 'references') as anon_references,
         has_table_privilege('anon', format('public.%I', e.relation_name), 'maintain') as anon_maintain,
         exists (
           select 1 from information_schema.column_privileges cp
           where cp.table_schema = 'public'
             and cp.table_name = e.relation_name
             and (
               (cp.grantee in ('PUBLIC', 'anon') and cp.privilege_type in ('SELECT', 'INSERT', 'UPDATE', 'DELETE', 'REFERENCES'))
               or (cp.grantee = 'authenticated' and cp.privilege_type in ('UPDATE', 'DELETE', 'REFERENCES'))
               or (cp.grantee = 'authenticated' and cp.privilege_type = 'INSERT'
                   and not (e.allow_plan_insert and cp.column_name in ('name', 'total_amount')))
             )
         ) as bad_column_privileges,
         has_column_privilege('authenticated', 'public.installment_plans', 'name', 'insert') as plan_name_insert,
         has_column_privilege('authenticated', 'public.installment_plans', 'total_amount', 'insert') as plan_amount_insert,
         exists (
           select 1 from information_schema.columns c
           where c.table_schema = 'public'
             and c.table_name = 'installment_plans'
             and c.column_name not in ('name', 'total_amount')
             and has_column_privilege('authenticated', 'public.installment_plans', c.column_name, 'insert')
         ) as plan_other_column_insert
  from expected e
)
select *
from privileges
where not auth_select
   or not rls_enabled
   or not auth_select_policy
   or anon_select
   or auth_insert <> allow_plan_insert
   or auth_update or auth_delete or auth_truncate or auth_trigger or auth_references or auth_maintain
   or anon_table_insert or anon_update or anon_delete or anon_truncate or anon_trigger or anon_references or anon_maintain
   or bad_column_privileges
   or (allow_plan_insert and (not plan_name_insert or not plan_amount_insert or plan_other_column_insert));
