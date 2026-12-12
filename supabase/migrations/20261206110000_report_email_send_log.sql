create table public.report_email_send_requests (
  request_id uuid primary key,
  created_by uuid not null references auth.users(id) on delete restrict,
  selected_recipients text[] not null,
  delivered_recipients text[] not null default '{}',
  status text not null check (status in ('sending', 'sent', 'partial', 'failed', 'unknown')),
  error_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint report_email_selected_recipients_valid check (
    cardinality(selected_recipients) between 1 and 2
    and selected_recipients <@ array['admin', 'viewer']::text[]
  ),
  constraint report_email_delivered_recipients_valid check (
    delivered_recipients <@ selected_recipients
  ),
  constraint report_email_error_code_safe check (
    error_code is null or error_code ~ '^[a-z_]{1,48}$'
  )
);
create index report_email_send_requests_created_at_idx
  on public.report_email_send_requests (created_at);

alter table public.report_email_send_requests enable row level security;

create policy "admins read report email send log"
  on public.report_email_send_requests
  for select to authenticated
  using (public.is_admin());

revoke all on table public.report_email_send_requests from public, anon, authenticated;
grant select on table public.report_email_send_requests to authenticated;
grant select, insert, update, delete on table public.report_email_send_requests to service_role;
