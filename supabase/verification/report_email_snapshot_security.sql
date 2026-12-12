-- Run after 20261206140000_report_email_admin_snapshot_and_stable_plan_order.sql.
-- Expected: one RPC row with SECURITY INVOKER, STABLE, restricted search_path,
-- and no EXECUTE for anon/authenticated. Expected: one daily UTC Cron job.
select
  p.oid::regprocedure as function_name,
  p.prosecdef as security_definer,
  p.provolatile as volatility,
  p.proconfig as function_settings,
  has_function_privilege('anon', p.oid, 'EXECUTE') as anon_can_execute,
  has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated_can_execute,
  has_function_privilege('service_role', p.oid, 'EXECUTE') as service_role_can_execute
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname = 'get_report_email_snapshot';

select jobname, schedule, command, active
from cron.job
where jobname = 'report-email-send-request-retention';

-- Expected: RLS enabled; anon cannot read; authenticated can SELECT but cannot
-- write; service_role can manage the log. The policy must be Admin-only.
select
  c.relrowsecurity as rls_enabled,
  has_table_privilege('anon', 'public.report_email_send_requests', 'select') as anon_can_select,
  has_table_privilege('authenticated', 'public.report_email_send_requests', 'select') as authenticated_can_select,
  has_table_privilege('authenticated', 'public.report_email_send_requests', 'insert') as authenticated_can_insert,
  has_table_privilege('authenticated', 'public.report_email_send_requests', 'update') as authenticated_can_update,
  has_table_privilege('authenticated', 'public.report_email_send_requests', 'delete') as authenticated_can_delete,
  has_table_privilege('service_role', 'public.report_email_send_requests', 'insert') as service_role_can_insert,
  has_table_privilege('service_role', 'public.report_email_send_requests', 'update') as service_role_can_update,
  has_table_privilege('service_role', 'public.report_email_send_requests', 'delete') as service_role_can_delete
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname = 'report_email_send_requests';

select policyname, roles, cmd, qual
from pg_policies
where schemaname = 'public'
  and tablename = 'report_email_send_requests';

-- Confirm a real retention-job execution (a configured schedule alone is not
-- evidence that cleanup has succeeded).
select d.runid, d.status, d.start_time, d.end_time, d.return_message
from cron.job_run_details d
join cron.job j on j.jobid = d.jobid
where j.jobname = 'report-email-send-request-retention'
order by d.start_time desc
limit 5;

select
  p.oid::regprocedure as function_name,
  p.prosecdef as security_definer,
  p.provolatile as volatility,
  p.proconfig as function_settings,
  has_function_privilege('anon', p.oid, 'EXECUTE') as anon_can_execute,
  has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated_can_execute,
  has_function_privilege('service_role', p.oid, 'EXECUTE') as service_role_can_execute
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname = 'get_report_email_snapshot_for_admin';
