-- Platform admin: the Glamora team's own back office (/admin).
-- Admins are set by SQL only:  update profiles set platform_role = 'super_admin' where email = '...';

alter table public.profiles
  add column platform_role text check (platform_role in ('super_admin', 'support'));

-- Nobody can give themselves a platform role from the browser. Only the service role or SQL can.
create function public.guard_platform_role() returns trigger
language plpgsql as $$
begin
  if new.platform_role is distinct from old.platform_role and current_user in ('authenticated', 'anon') then
    raise exception 'Platform role cannot be edited';
  end if;
  return new;
end $$;
create trigger profiles_guard_platform_role before update on public.profiles
  for each row execute function public.guard_platform_role();

create function public.is_platform_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and platform_role is not null);
$$;

-- Support inbox: internal notes on messages and callback leads.
alter table public.contact_messages add column admin_note text check (char_length(admin_note) <= 1000);
alter table public.callback_requests add column admin_note text check (char_length(admin_note) <= 1000);

-- Review moderation. Hidden reviews disappear from the salon page and from ratings.
alter table public.reviews add column is_hidden boolean not null default false;
drop policy "public reviews" on public.reviews;
create policy "public reviews" on public.reviews for select
  using (not is_hidden or customer_id = auth.uid() or public.owns_business(business_id));

-- Audit trail of everything an admin does. Written and read by the server only.
create table public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.profiles on delete set null,
  action text not null,
  target_table text not null,
  target_id text,
  details jsonb,
  created_at timestamptz not null default now()
);
create index admin_audit_log_created_idx on public.admin_audit_log (created_at desc);
alter table public.admin_audit_log enable row level security;
revoke all on public.admin_audit_log from anon, authenticated;

-- Search ratings must ignore hidden reviews.
drop function public.search_businesses(text, text, int);
create function public.search_businesses(p_query text default null, p_city text default null, p_limit int default 24)
returns table (
  id uuid, name text, slug text, category text, area text, city text, cover_url text,
  rating numeric, review_count int, min_price numeric, is_sponsored boolean
)
language sql stable security definer set search_path = public as $$
  with matches as (
    select b.id, b.name, b.slug, b.category, b.area, b.city, b.cover_url, b.created_at,
      round((select avg(r.rating) from reviews r where r.business_id = b.id and not r.is_hidden), 1) as rating,
      (select count(*)::int from reviews r where r.business_id = b.id and not r.is_hidden) as review_count,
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

-- Suspension is set by admins only (not in any column grant), so an owner cannot undo it
-- by re-publishing. A suspended salon is hidden from the marketplace and cannot be booked online.
alter table public.businesses add column is_suspended boolean not null default false;
create or replace function public.business_is_live(bid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from businesses b
    where b.id = bid and b.is_published and not b.is_suspended
      and (b.subscription_status = 'active'
        or (b.subscription_status = 'trialing' and b.trial_ends_at > now()))
  );
$$;
