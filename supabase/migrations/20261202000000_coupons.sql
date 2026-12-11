-- Promo codes and first-booking offers.
-- Discounts are always computed in the database (evaluate_coupon) so the client cannot tamper with them.

create type coupon_type as enum ('percent', 'flat');

create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  -- null business_id = a platform-wide coupon (managed with the service role, not by salons)
  business_id uuid references public.businesses on delete cascade,
  code text not null check (code = upper(code) and code ~ '^[A-Z0-9_-]{3,20}$'),
  description text,
  type coupon_type not null,
  value numeric(10, 2) not null check (value > 0 and (type <> 'percent' or value <= 100)),
  min_spend numeric(10, 2) not null default 0 check (min_spend >= 0),
  max_discount numeric(10, 2) check (max_discount is null or max_discount > 0),
  starts_at timestamptz not null default now(),
  expires_at timestamptz,
  max_uses int check (max_uses is null or max_uses > 0),
  per_user_limit int not null default 1 check (per_user_limit > 0),
  first_booking_only boolean not null default false,
  auto_apply boolean not null default false,
  funded_by text not null default 'salon' check (funded_by in ('salon', 'platform')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  check (expires_at is null or expires_at > starts_at)
);
create unique index coupons_code_scope_idx on public.coupons (code, coalesce(business_id, '00000000-0000-0000-0000-000000000000'::uuid));

create table public.coupon_redemptions (
  id uuid primary key default gen_random_uuid(),
  coupon_id uuid not null references public.coupons on delete cascade,
  appointment_id uuid not null unique references public.appointments on delete cascade,
  customer_id uuid not null references public.profiles on delete cascade,
  discount numeric(10, 2) not null check (discount >= 0),
  created_at timestamptz not null default now()
);
create index coupon_redemptions_coupon_idx on public.coupon_redemptions (coupon_id);
create index coupon_redemptions_customer_idx on public.coupon_redemptions (customer_id, coupon_id);

-- `price` on an appointment is what the customer pays (after discount); `discount` records what was taken off.
alter table public.appointments
  add column discount numeric(10, 2) not null default 0 check (discount >= 0),
  add column coupon_id uuid references public.coupons on delete set null;

alter table public.coupons enable row level security;
alter table public.coupon_redemptions enable row level security;

-- Salon owners manage their own coupons. Customers never list coupons (that would leak codes);
-- they can only test a code they already have through quote_coupon().
create policy "owner reads coupons" on public.coupons for select using (public.owns_business(business_id));
create policy "owner creates coupons" on public.coupons for insert with check (public.owns_business(business_id) and funded_by = 'salon');
create policy "owner updates coupons" on public.coupons for update
  using (public.owns_business(business_id)) with check (public.owns_business(business_id) and funded_by = 'salon');
create policy "owner deletes coupons" on public.coupons for delete using (public.owns_business(business_id));
create policy "owner reads redemptions" on public.coupon_redemptions for select
  using (exists (select 1 from public.coupons c where c.id = coupon_id and public.owns_business(c.business_id)));
create policy "customer reads own redemptions" on public.coupon_redemptions for select using (customer_id = auth.uid());

revoke all on public.coupons, public.coupon_redemptions from anon;
revoke insert, update, delete on public.coupon_redemptions from authenticated;

-- ---------------------------------------------------------------------------
-- Evaluation
-- ---------------------------------------------------------------------------
-- Returns one row: the best applicable coupon and its discount, or a message explaining why a typed code failed.
-- With p_code = null only auto-apply offers are considered. p_lock serialises concurrent redemptions of the
-- same coupon so usage limits cannot be exceeded.
create function public.evaluate_coupon(p_uid uuid, p_business uuid, p_price numeric, p_code text, p_lock boolean)
returns table (coupon_id uuid, discount numeric, message text)
language plpgsql security definer set search_path = public as $$
declare
  c coupons%rowtype;
  v_disc numeric;
  v_msg text;
  v_last_msg text;
  v_best_id uuid;
  v_best numeric := 0;
  v_used int;
  v_user_used int;
begin
  for c in
    select * from coupons
    where is_active and (business_id = p_business or business_id is null)
      and ((p_code is not null and code = upper(trim(p_code))) or (p_code is null and auto_apply))
    order by business_id nulls last
  loop
    if p_lock then perform 1 from coupons where id = c.id for update; end if;
    v_msg := null;
    v_disc := 0;

    select count(*) into v_used from coupon_redemptions r join appointments a on a.id = r.appointment_id
      where r.coupon_id = c.id and a.status <> 'cancelled';
    select count(*) into v_user_used from coupon_redemptions r join appointments a on a.id = r.appointment_id
      where r.coupon_id = c.id and r.customer_id = p_uid and a.status <> 'cancelled';

    if c.starts_at > now() then v_msg := 'This code is not active yet';
    elsif c.expires_at is not null and c.expires_at < now() then v_msg := 'This code has expired';
    elsif p_price < c.min_spend then v_msg := 'Spend at least ₹' || trim_scale(c.min_spend)::text || ' to use this code';
    elsif c.max_uses is not null and v_used >= c.max_uses then v_msg := 'This code has been fully redeemed';
    elsif v_user_used >= c.per_user_limit then v_msg := 'You have already used this code';
    elsif c.first_booking_only and exists (select 1 from appointments a where a.customer_id = p_uid and a.status <> 'cancelled')
      then v_msg := 'This offer is only for your first booking';
    else
      v_disc := case c.type when 'percent' then round(p_price * c.value / 100, 2) else c.value end;
      if c.max_discount is not null then v_disc := least(v_disc, c.max_discount); end if;
      v_disc := least(v_disc, p_price);
      if v_disc > v_best then v_best := v_disc; v_best_id := c.id; end if;
    end if;
    v_last_msg := coalesce(v_msg, v_last_msg);
  end loop;

  if v_best_id is not null then
    return query select v_best_id, v_best, null::text;
  elsif p_code is not null then
    return query select null::uuid, 0::numeric, coalesce(v_last_msg, 'That promo code is not valid for this salon');
  else
    return query select null::uuid, 0::numeric, null::text;
  end if;
end $$;
revoke execute on function public.evaluate_coupon from public, anon, authenticated;

-- Preview for the booking screen (does not reserve anything).
create function public.quote_coupon(p_business_id uuid, p_service_id uuid, p_code text default null)
returns table (coupon_id uuid, discount numeric, message text)
language plpgsql security definer set search_path = public as $$
declare v_price numeric;
begin
  if auth.uid() is null then raise exception 'Please sign in to use a promo code'; end if;
  select price into v_price from services where id = p_service_id and business_id = p_business_id and is_active and online_booking;
  if v_price is null then raise exception 'Service not available'; end if;
  return query select * from public.evaluate_coupon(auth.uid(), p_business_id, v_price, nullif(trim(p_code), ''), false);
end $$;
revoke execute on function public.quote_coupon from public, anon;
grant execute on function public.quote_coupon to authenticated;

-- ---------------------------------------------------------------------------
-- Booking with an optional promo code (replaces the 5-argument version)
-- ---------------------------------------------------------------------------
drop function public.book_appointment(uuid, uuid, timestamptz, uuid, text);

create function public.book_appointment(
  p_business_id uuid, p_service_id uuid, p_starts_at timestamptz,
  p_staff_id uuid default null, p_notes text default null, p_coupon_code text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_staff uuid;
  v_svc services%rowtype;
  v_profile profiles%rowtype;
  v_client uuid;
  v_id uuid;
  v_code text := nullif(trim(p_coupon_code), '');
  v_cp record;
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

  -- A typed code that does not work stops the booking; an auto-applied offer is simply used if it fits.
  select * into v_cp from public.evaluate_coupon(v_uid, p_business_id, v_svc.price, v_code, true);
  if v_code is not null and v_cp.coupon_id is null then raise exception '%', v_cp.message; end if;

  select * into v_profile from profiles where id = v_uid;

  insert into clients (business_id, profile_id, full_name, phone, email)
  values (p_business_id, v_uid, coalesce(nullif(v_profile.full_name, ''), split_part(v_profile.email, '@', 1), 'Guest'), v_profile.phone, v_profile.email)
  on conflict (business_id, profile_id) do update
    set phone = coalesce(clients.phone, excluded.phone), email = coalesce(clients.email, excluded.email)
  returning id into v_client;

  insert into appointments (business_id, client_id, customer_id, staff_id, service_id, starts_at, ends_at, blocked_until, status, source, price, discount, coupon_id, notes)
  values (
    p_business_id, v_client, v_uid, v_staff, p_service_id, p_starts_at,
    p_starts_at + make_interval(mins => v_svc.duration_min),
    p_starts_at + make_interval(mins => v_svc.duration_min + v_svc.buffer_min),
    'booked', 'online', v_svc.price - coalesce(v_cp.discount, 0), coalesce(v_cp.discount, 0), v_cp.coupon_id, nullif(p_notes, '')
  ) returning id into v_id;

  if v_cp.coupon_id is not null then
    insert into coupon_redemptions (coupon_id, appointment_id, customer_id, discount) values (v_cp.coupon_id, v_id, v_uid, v_cp.discount);
  end if;

  return v_id;
exception
  when exclusion_violation then
    raise exception 'That time was just booked by someone else. Please pick another slot.';
end $$;

revoke execute on function public.book_appointment from public, anon;
grant execute on function public.book_appointment to authenticated;
