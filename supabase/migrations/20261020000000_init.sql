-- Glamora core schema: multi-tenant salon software + public marketplace.
-- Every business-owned table carries business_id and is protected by Row Level Security.

create extension if not exists btree_gist;

create type appointment_status as enum ('booked', 'confirmed', 'completed', 'cancelled', 'no_show');
create type appointment_source as enum ('online', 'walk_in', 'phone');
create type subscription_status as enum ('trialing', 'active', 'past_due', 'cancelled', 'expired');

-- ---------------------------------------------------------------------------
-- Profiles (one per auth user)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text,
  email text,
  phone text,
  avatar_url text,
  created_at timestamptz not null default now()
);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email, phone, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.email,
    new.raw_user_meta_data ->> 'phone',
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Businesses (one per owner for the MVP)
-- ---------------------------------------------------------------------------
create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles on delete cascade,
  name text not null,
  slug text not null unique,
  description text,
  category text not null default 'Hair salon',
  phone text,
  email text,
  address text,
  area text,
  city text not null,
  pincode text,
  cover_url text,
  is_published boolean not null default true,
  subscription_status subscription_status not null default 'trialing',
  trial_ends_at timestamptz not null default now() + interval '14 days',
  current_period_end timestamptz,
  razorpay_subscription_id text unique,
  created_at timestamptz not null default now()
);
create index businesses_city_idx on public.businesses (lower(city));

-- Billing columns may only be changed by the server (service role / webhook).
revoke insert, update on public.businesses from anon, authenticated;
grant insert (owner_id, name, slug, description, category, phone, email, address, area, city, pincode, cover_url, is_published)
  on public.businesses to authenticated;
grant update (name, slug, description, category, phone, email, address, area, city, pincode, cover_url, is_published)
  on public.businesses to authenticated;

create function public.owns_business(bid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from businesses where id = bid and owner_id = auth.uid());
$$;

-- Live = visible on the marketplace and bookable online.
create function public.business_is_live(bid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from businesses b
    where b.id = bid and b.is_published
      and (b.subscription_status = 'active'
        or (b.subscription_status = 'trialing' and b.trial_ends_at > now()))
  );
$$;

create function public.business_visible(bid uuid) returns boolean
language sql stable as $$
  select public.owns_business(bid) or public.business_is_live(bid);
$$;

-- ---------------------------------------------------------------------------
-- Team
-- ---------------------------------------------------------------------------
create table public.staff (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses on delete cascade,
  name text not null,
  title text,
  avatar_url text,
  color text not null default '#7c3aed',
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index staff_business_idx on public.staff (business_id);

create table public.staff_hours (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.staff on delete cascade,
  business_id uuid not null references public.businesses on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  start_time time not null,
  end_time time not null,
  check (end_time > start_time)
);
create index staff_hours_staff_idx on public.staff_hours (staff_id, weekday);

create table public.time_off (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.staff on delete cascade,
  business_id uuid not null references public.businesses on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text,
  check (ends_at > starts_at)
);
create index time_off_staff_idx on public.time_off (staff_id, starts_at);

-- ---------------------------------------------------------------------------
-- Services
-- ---------------------------------------------------------------------------
create table public.service_categories (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses on delete cascade,
  name text not null,
  sort_order int not null default 0
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses on delete cascade,
  category_id uuid references public.service_categories on delete set null,
  name text not null,
  description text,
  duration_min int not null check (duration_min between 5 and 600),
  price numeric(10, 2) not null default 0 check (price >= 0),
  buffer_min int not null default 0 check (buffer_min between 0 and 120),
  is_active boolean not null default true,
  online_booking boolean not null default true,
  created_at timestamptz not null default now()
);
create index services_business_idx on public.services (business_id);

create table public.staff_services (
  staff_id uuid not null references public.staff on delete cascade,
  service_id uuid not null references public.services on delete cascade,
  business_id uuid not null references public.businesses on delete cascade,
  primary key (staff_id, service_id)
);

-- ---------------------------------------------------------------------------
-- Clients (each salon's own CRM) and appointments
-- ---------------------------------------------------------------------------
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses on delete cascade,
  profile_id uuid references public.profiles on delete set null,
  full_name text not null,
  phone text,
  email text,
  notes text,
  created_at timestamptz not null default now(),
  unique (business_id, profile_id)
);
create index clients_business_idx on public.clients (business_id);

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses on delete cascade,
  client_id uuid not null references public.clients on delete cascade,
  customer_id uuid references public.profiles on delete set null,
  staff_id uuid not null references public.staff on delete cascade,
  service_id uuid not null references public.services on delete restrict,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  -- ends_at plus the service's cleanup buffer; used to block overlapping bookings.
  blocked_until timestamptz not null,
  status appointment_status not null default 'booked',
  source appointment_source not null default 'online',
  price numeric(10, 2) not null default 0,
  notes text,
  paid boolean not null default false,
  payment_method text,
  reminder_sent_at timestamptz,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at and blocked_until >= ends_at),
  -- One staff member can never be double-booked, even under concurrent requests.
  constraint appointments_no_overlap exclude using gist (
    staff_id with =,
    tstzrange(starts_at, blocked_until) with &&
  ) where (status not in ('cancelled', 'no_show'))
);
create index appointments_business_time_idx on public.appointments (business_id, starts_at);
create index appointments_customer_idx on public.appointments (customer_id, starts_at);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses on delete cascade,
  appointment_id uuid not null unique references public.appointments on delete cascade,
  customer_id uuid not null references public.profiles on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);
create index reviews_business_idx on public.reviews (business_id, created_at desc);

-- Razorpay webhook log (server-only).
create table public.billing_events (
  id uuid primary key default gen_random_uuid(),
  business_id uuid references public.businesses on delete set null,
  event text not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

-- Mobile push tokens (used by the Expo app later).
create table public.push_tokens (
  token text primary key,
  profile_id uuid not null references public.profiles on delete cascade,
  platform text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.businesses enable row level security;
alter table public.staff enable row level security;
alter table public.staff_hours enable row level security;
alter table public.time_off enable row level security;
alter table public.service_categories enable row level security;
alter table public.services enable row level security;
alter table public.staff_services enable row level security;
alter table public.clients enable row level security;
alter table public.appointments enable row level security;
alter table public.reviews enable row level security;
alter table public.billing_events enable row level security;
alter table public.push_tokens enable row level security;

create policy "own profile read" on public.profiles for select using (id = auth.uid());
create policy "own profile update" on public.profiles for update using (id = auth.uid());

create policy "visible businesses" on public.businesses for select
  using (owner_id = auth.uid() or public.business_is_live(id));
create policy "create own business" on public.businesses for insert
  with check (owner_id = auth.uid());
create policy "owner updates business" on public.businesses for update
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- Public catalogue tables: readable when the salon is live, writable by its owner.
create policy "read staff" on public.staff for select using (public.business_visible(business_id));
create policy "owner writes staff" on public.staff for all
  using (public.owns_business(business_id)) with check (public.owns_business(business_id));

create policy "read hours" on public.staff_hours for select using (public.business_visible(business_id));
create policy "owner writes hours" on public.staff_hours for all
  using (public.owns_business(business_id)) with check (public.owns_business(business_id));

create policy "owner time off" on public.time_off for all
  using (public.owns_business(business_id)) with check (public.owns_business(business_id));

create policy "read categories" on public.service_categories for select using (public.business_visible(business_id));
create policy "owner writes categories" on public.service_categories for all
  using (public.owns_business(business_id)) with check (public.owns_business(business_id));

create policy "read services" on public.services for select using (public.business_visible(business_id));
create policy "owner writes services" on public.services for all
  using (public.owns_business(business_id)) with check (public.owns_business(business_id));

create policy "read staff services" on public.staff_services for select using (public.business_visible(business_id));
create policy "owner writes staff services" on public.staff_services for all
  using (public.owns_business(business_id)) with check (public.owns_business(business_id));

create policy "owner clients" on public.clients for all
  using (public.owns_business(business_id)) with check (public.owns_business(business_id));
create policy "customer sees own client record" on public.clients for select using (profile_id = auth.uid());

create policy "owner appointments" on public.appointments for all
  using (public.owns_business(business_id)) with check (public.owns_business(business_id));
create policy "customer sees own appointments" on public.appointments for select using (customer_id = auth.uid());

create policy "public reviews" on public.reviews for select using (true);
create policy "customer reviews own past visit" on public.reviews for insert with check (
  customer_id = auth.uid() and exists (
    select 1 from public.appointments a
    where a.id = appointment_id and a.customer_id = auth.uid() and a.business_id = reviews.business_id
      and a.starts_at < now() and a.status not in ('cancelled', 'no_show')
  )
);

create policy "own push tokens" on public.push_tokens for all
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- ---------------------------------------------------------------------------
-- RPCs shared by web and mobile
-- ---------------------------------------------------------------------------

-- Marketplace search.
create function public.search_businesses(p_query text default null, p_city text default null, p_limit int default 24)
returns table (
  id uuid, name text, slug text, category text, area text, city text, cover_url text,
  rating numeric, review_count int, min_price numeric
)
language sql stable security definer set search_path = public as $$
  select b.id, b.name, b.slug, b.category, b.area, b.city, b.cover_url,
    round((select avg(r.rating) from reviews r where r.business_id = b.id), 1) as rating,
    (select count(*)::int from reviews r where r.business_id = b.id) as review_count,
    (select min(s.price) from services s where s.business_id = b.id and s.is_active and s.online_booking) as min_price
  from businesses b
  where public.business_is_live(b.id)
    and (coalesce(p_city, '') = '' or b.city ilike p_city || '%' or b.area ilike '%' || p_city || '%')
    and (coalesce(p_query, '') = ''
      or b.name ilike '%' || p_query || '%'
      or b.category ilike '%' || p_query || '%'
      or exists (select 1 from services s where s.business_id = b.id and s.is_active and s.name ilike '%' || p_query || '%'))
  order by review_count desc, b.created_at desc
  limit least(greatest(p_limit, 1), 100);
$$;

-- Bookable start times for one service on one IST day, per staff member.
create function public.get_available_slots(
  p_business_id uuid, p_service_id uuid, p_date date, p_staff_id uuid default null
)
returns table (staff_id uuid, slot_start timestamptz)
language sql stable security definer set search_path = public as $$
  with svc as (
    select s.duration_min, s.buffer_min from services s
    where s.id = p_service_id and s.business_id = p_business_id and s.is_active
      and (s.online_booking or public.owns_business(p_business_id))
      and public.business_visible(p_business_id)
  ),
  team as (
    select st.id from staff st
    join staff_services ss on ss.staff_id = st.id and ss.service_id = p_service_id
    where st.business_id = p_business_id and st.is_active
      and (p_staff_id is null or st.id = p_staff_id)
  ),
  windows as (
    select h.staff_id,
      (p_date + h.start_time) at time zone 'Asia/Kolkata' as ws,
      (p_date + h.end_time) at time zone 'Asia/Kolkata' as we
    from staff_hours h join team t on t.id = h.staff_id
    where h.weekday = extract(dow from p_date)
  ),
  candidates as (
    select w.staff_id, g as cs, svc.duration_min, svc.buffer_min
    from windows w cross join svc,
      generate_series(w.ws, w.we - make_interval(mins => svc.duration_min), interval '15 minutes') g
  )
  select distinct c.staff_id, c.cs
  from candidates c
  where c.cs > now() + interval '30 minutes'
    and not exists (
      select 1 from appointments a
      where a.staff_id = c.staff_id and a.status not in ('cancelled', 'no_show')
        and tstzrange(a.starts_at, a.blocked_until) && tstzrange(c.cs, c.cs + make_interval(mins => c.duration_min + c.buffer_min))
    )
    and not exists (
      select 1 from time_off t
      where t.staff_id = c.staff_id
        and tstzrange(t.starts_at, t.ends_at) && tstzrange(c.cs, c.cs + make_interval(mins => c.duration_min))
    )
  order by c.cs, c.staff_id;
$$;

-- Customer books online. Atomic: slot check + client upsert + insert.
create function public.book_appointment(
  p_business_id uuid, p_service_id uuid, p_starts_at timestamptz,
  p_staff_id uuid default null, p_notes text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_staff uuid;
  v_svc services%rowtype;
  v_profile profiles%rowtype;
  v_client uuid;
  v_id uuid;
begin
  if v_uid is null then raise exception 'Please sign in to book'; end if;
  if not public.business_is_live(p_business_id) then raise exception 'This salon is not taking online bookings'; end if;

  select * into v_svc from services
    where id = p_service_id and business_id = p_business_id and is_active and online_booking;
  if not found then raise exception 'Service not available'; end if;

  select s.staff_id into v_staff
    from public.get_available_slots(p_business_id, p_service_id, (p_starts_at at time zone 'Asia/Kolkata')::date, p_staff_id) s
    where s.slot_start = p_starts_at
    limit 1;
  if v_staff is null then raise exception 'That time is no longer available. Please pick another slot.'; end if;

  select * into v_profile from profiles where id = v_uid;

  insert into clients (business_id, profile_id, full_name, phone, email)
  values (p_business_id, v_uid, coalesce(nullif(v_profile.full_name, ''), split_part(v_profile.email, '@', 1), 'Guest'), v_profile.phone, v_profile.email)
  on conflict (business_id, profile_id) do update
    set phone = coalesce(clients.phone, excluded.phone), email = coalesce(clients.email, excluded.email)
  returning id into v_client;

  insert into appointments (business_id, client_id, customer_id, staff_id, service_id, starts_at, ends_at, blocked_until, status, source, price, notes)
  values (
    p_business_id, v_client, v_uid, v_staff, p_service_id, p_starts_at,
    p_starts_at + make_interval(mins => v_svc.duration_min),
    p_starts_at + make_interval(mins => v_svc.duration_min + v_svc.buffer_min),
    'booked', 'online', v_svc.price, nullif(p_notes, '')
  ) returning id into v_id;

  return v_id;
exception
  when exclusion_violation then
    raise exception 'That time was just booked by someone else. Please pick another slot.';
end $$;

-- Customer cancels their own upcoming appointment (at least 2 hours ahead).
create function public.cancel_my_appointment(p_appointment_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update appointments set status = 'cancelled'
  where id = p_appointment_id and customer_id = auth.uid()
    and status in ('booked', 'confirmed') and starts_at > now() + interval '2 hours';
  if not found then raise exception 'This appointment can no longer be cancelled online. Please call the salon.'; end if;
end $$;

revoke execute on function public.book_appointment from anon;
revoke execute on function public.cancel_my_appointment from anon;

-- ---------------------------------------------------------------------------
-- Storage: public bucket for salon photos, folder per business id
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public) values ('business-media', 'business-media', true)
on conflict (id) do nothing;

create policy "public read business media" on storage.objects for select
  using (bucket_id = 'business-media');
create policy "owner uploads business media" on storage.objects for insert to authenticated
  with check (bucket_id = 'business-media' and public.owns_business(((storage.foldername(name))[1])::uuid));
create policy "owner updates business media" on storage.objects for update to authenticated
  using (bucket_id = 'business-media' and public.owns_business(((storage.foldername(name))[1])::uuid));
create policy "owner deletes business media" on storage.objects for delete to authenticated
  using (bucket_id = 'business-media' and public.owns_business(((storage.foldername(name))[1])::uuid));
