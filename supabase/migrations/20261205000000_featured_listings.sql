-- Paid "Sponsored" placement in search and on the home page.
-- A listing is created as 'pending' with an amount fixed by the server, and only becomes
-- active once a verified Razorpay payment for that exact amount is recorded.

create table public.featured_listings (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  plan_days int not null check (plan_days in (7, 30)),
  amount numeric(10,2) not null check (amount >= 1),
  status text not null default 'pending' check (status in ('pending', 'active', 'failed')),
  starts_at timestamptz,
  ends_at timestamptz,
  razorpay_order_id text unique,
  razorpay_payment_id text unique,
  created_at timestamptz not null default now()
);
create index featured_listings_live_idx on public.featured_listings (business_id, ends_at) where status = 'active';

alter table public.featured_listings enable row level security;
-- Owners can read their own listings. All writes go through the server (service role).
create policy featured_listings_owner_read on public.featured_listings
  for select using (public.owns_business(business_id));
revoke insert, update, delete on public.featured_listings from anon, authenticated;

-- Marks a listing paid and schedules it. Idempotent. A new purchase starts when the current one ends.
-- Returns: activated | already | mismatch | unknown
create function public.activate_featured_listing(p_order_id text, p_payment_id text, p_amount numeric) returns text
language plpgsql security definer set search_path = public as $$
declare
  f featured_listings%rowtype;
  v_start timestamptz;
begin
  select * into f from featured_listings where razorpay_order_id = p_order_id for update;
  if not found then return 'unknown'; end if;
  if f.status = 'active' and f.razorpay_payment_id = p_payment_id then return 'already'; end if;
  if f.status <> 'pending' or p_amount <> f.amount then return 'mismatch'; end if;

  select greatest(now(), coalesce(max(ends_at), now())) into v_start
    from featured_listings where business_id = f.business_id and status = 'active';
  update featured_listings
    set status = 'active', razorpay_payment_id = p_payment_id,
        starts_at = v_start, ends_at = v_start + make_interval(days => f.plan_days)
    where id = f.id;
  return 'activated';
end $$;
revoke execute on function public.activate_featured_listing from public, anon, authenticated;
grant execute on function public.activate_featured_listing to service_role;

-- Search now reports whether a result is sponsored and shows up to 3 sponsored salons first.
-- Sponsored salons rotate hourly so one buyer cannot hold the top slot permanently.
drop function public.search_businesses(text, text, int);
create function public.search_businesses(p_query text default null, p_city text default null, p_limit int default 24)
returns table (
  id uuid, name text, slug text, category text, area text, city text, cover_url text,
  rating numeric, review_count int, min_price numeric, is_sponsored boolean
)
language sql stable security definer set search_path = public as $$
  with matches as (
    select b.id, b.name, b.slug, b.category, b.area, b.city, b.cover_url, b.created_at,
      round((select avg(r.rating) from reviews r where r.business_id = b.id), 1) as rating,
      (select count(*)::int from reviews r where r.business_id = b.id) as review_count,
      (select min(s.price) from services s where s.business_id = b.id and s.is_active and s.online_booking) as min_price,
      exists (select 1 from featured_listings f
              where f.business_id = b.id and f.status = 'active' and now() >= f.starts_at and now() < f.ends_at) as paid
    from businesses b
    where public.business_is_live(b.id)
      and (coalesce(p_city, '') = '' or b.city ilike p_city || '%' or b.area ilike '%' || p_city || '%')
      and (coalesce(p_query, '') = ''
        or b.name ilike '%' || p_query || '%'
        or b.category ilike '%' || p_query || '%'
        or exists (select 1 from services s where s.business_id = b.id and s.is_active and s.name ilike '%' || p_query || '%'))
  ), ranked as (
    select m.*, case when m.paid
        then row_number() over (partition by m.paid order by md5(m.id::text || date_trunc('hour', now())::text)) end as sponsor_rank
    from matches m
  )
  select r.id, r.name, r.slug, r.category, r.area, r.city, r.cover_url, r.rating, r.review_count, r.min_price,
         coalesce(r.sponsor_rank <= 3, false) as is_sponsored
  from ranked r
  order by coalesce(r.sponsor_rank <= 3, false) desc, r.sponsor_rank, r.review_count desc, r.created_at desc
  limit least(greatest(p_limit, 1), 100);
$$;
grant execute on function public.search_businesses to anon, authenticated;
