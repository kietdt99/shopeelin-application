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
