-- Owner-set monthly revenue target, shown as a progress card on the Today page.
alter table public.businesses
  add column if not exists monthly_revenue_goal numeric(12, 2)
    check (monthly_revenue_goal is null or monthly_revenue_goal >= 0);

grant insert (monthly_revenue_goal) on public.businesses to authenticated;
grant update (monthly_revenue_goal) on public.businesses to authenticated;
