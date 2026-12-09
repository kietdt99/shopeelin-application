-- Synthetic installment examples for the isolated Local Docker database only.
-- This file is copied only by scripts/dev/start-local-supabase.ps1 and is not
-- part of the hosted Supabase migration chain.
with desired(name, total_amount, total_paid) as (
  values
    ('Vinfast Feliz 2025', 35000000::bigint, 7000000::bigint),
    ('Macbook Pro 2027', 70000000::bigint, 21000000::bigint)
), inserted as (
  insert into public.installment_plans (name, total_amount)
  select desired.name, desired.total_amount
  from desired
  where not exists (
    select 1 from public.installment_plans existing where existing.name = desired.name
  )
  returning id, name
)
insert into public.installment_payments (plan_id, paid_at, amount, note)
select inserted.id, current_date, desired.total_paid, 'Dữ liệu mẫu Local'
from inserted
join desired using (name);
