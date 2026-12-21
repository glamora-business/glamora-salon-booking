-- Win-back and birthday messages: opt-in per salon, one email per lapse and per birthday year, with unsubscribe.
alter table public.clients
  add column birthday date,
  add column marketing_opt_out boolean not null default false,
  add column win_back_sent_at timestamptz,
  add column birthday_sent_year int;

alter table public.businesses
  add column win_back_enabled boolean not null default false,
  add column win_back_days int not null default 60 check (win_back_days in (30, 45, 60, 90)),
  add column win_back_offer text check (char_length(win_back_offer) <= 140),
  add column birthday_enabled boolean not null default false,
  add column birthday_offer text check (char_length(birthday_offer) <= 140);

grant update (win_back_enabled, win_back_days, win_back_offer, birthday_enabled, birthday_offer) on public.businesses to authenticated;

-- Clients whose last completed visit is older than the salon's win-back window (but under a year ago),
-- who were not already messaged for that lapse, and who have nothing booked. Used only by the daily job.
create or replace function public.win_back_candidates(p_limit int default 200)
returns table (client_id uuid, full_name text, email text, business_id uuid, business_name text, slug text, offer text, last_visit timestamptz)
language sql stable security definer set search_path = public as $$
  select c.id, c.full_name, c.email, b.id, b.name, b.slug, b.win_back_offer, v.last_visit
  from public.businesses b
  join public.clients c on c.business_id = b.id
  cross join lateral (
    select max(a.ends_at) as last_visit
    from public.appointments a
    where a.client_id = c.id and a.status = 'completed' and not a.is_demo
  ) v
  where b.win_back_enabled and b.is_published and not b.is_suspended
    and (b.subscription_status = 'active' or (b.subscription_status = 'trialing' and b.trial_ends_at > now()))
    and c.email is not null and not c.marketing_opt_out and not c.is_demo
    and v.last_visit < now() - make_interval(days => b.win_back_days)
    and v.last_visit > now() - interval '365 days'
    and (c.win_back_sent_at is null or c.win_back_sent_at < v.last_visit)
    and not exists (
      select 1 from public.appointments f
      where f.client_id = c.id and f.status in ('booked', 'confirmed') and f.starts_at > now()
    )
  order by v.last_visit desc
  limit greatest(1, least(p_limit, 500));
$$;

-- Clients whose birthday is today (p_feb29 also matches 29 February on 28 February in non-leap years).
create or replace function public.birthday_candidates(p_month int, p_day int, p_year int, p_feb29 boolean default false, p_limit int default 200)
returns table (client_id uuid, full_name text, email text, business_id uuid, business_name text, slug text, offer text)
language sql stable security definer set search_path = public as $$
  select c.id, c.full_name, c.email, b.id, b.name, b.slug, b.birthday_offer
  from public.businesses b
  join public.clients c on c.business_id = b.id
  where b.birthday_enabled and b.is_published and not b.is_suspended
    and (b.subscription_status = 'active' or (b.subscription_status = 'trialing' and b.trial_ends_at > now()))
    and c.birthday is not null and c.email is not null and not c.marketing_opt_out and not c.is_demo
    and (
      (extract(month from c.birthday) = p_month and extract(day from c.birthday) = p_day)
      or (p_feb29 and extract(month from c.birthday) = 2 and extract(day from c.birthday) = 29)
    )
    and (c.birthday_sent_year is null or c.birthday_sent_year < p_year)
  limit greatest(1, least(p_limit, 500));
$$;

revoke execute on function public.win_back_candidates(int) from public, anon, authenticated;
revoke execute on function public.birthday_candidates(int, int, int, boolean, int) from public, anon, authenticated;
grant execute on function public.win_back_candidates(int) to service_role;
grant execute on function public.birthday_candidates(int, int, int, boolean, int) to service_role;
