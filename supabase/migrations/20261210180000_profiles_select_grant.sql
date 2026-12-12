-- Make the intended profile read path explicit instead of depending on
-- project-level default privileges. RLS still restricts Viewer rows to self.
alter table public.profiles enable row level security;
revoke all privileges on table public.profiles from public, anon;
revoke insert, update, delete, truncate on table public.profiles from authenticated;
grant select on table public.profiles to authenticated;
