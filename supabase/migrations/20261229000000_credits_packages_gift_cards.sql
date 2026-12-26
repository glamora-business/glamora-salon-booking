-- Credit wallet, gift cards, packages and memberships, and referral credits (issue #15).
--
-- Rules the database enforces, whatever the app does:
--   * A wallet balance can never be negative (check constraint) and every change is written to an append-only
--     ledger in the same transaction. A ledger row can never be changed or deleted.
--   * Every credit movement carries a unique idempotency key, so a retried request cannot apply twice.
--   * A gift card is redeemed under a row lock and flips to 'redeemed' in the same transaction that credits the
--     wallet, so it cannot be redeemed twice.
--   * A package session is taken under a row lock and recorded in an append-only event log.
--
-- Credit is not cash: it is spent on bookings only and is never paid out. Who settles credit-paid bookings with the
-- salon is a business decision (see the notes in the pull request); `appointments.credit_applied` records the amounts.

-- ---------------------------------------------------------------------------
-- Wallet and ledger
-- ---------------------------------------------------------------------------
create table public.credit_wallets (
  user_id uuid primary key references public.profiles on delete cascade,
  balance numeric(10, 2) not null default 0 check (balance >= 0),
  updated_at timestamptz not null default now()
);

create table public.credit_ledger (
  id uuid primary key default gen_random_uuid(),
  -- No cascade: ledger history must outlive everything else. A user with history cannot be hard-deleted.
  user_id uuid not null references public.profiles on delete restrict,
  amount numeric(10, 2) not null check (amount <> 0),
  balance_after numeric(10, 2) not null check (balance_after >= 0),
  kind text not null check (kind in ('gift_card', 'referral_friend', 'referral_referrer', 'booking', 'booking_refund', 'adjustment')),
  -- Where credit came from. Null for spending.
  source text check (source in ('platform', 'gift_card')),
  ref_type text,
  ref_id uuid,
  note text,
  idempotency_key text not null unique,
  created_at timestamptz not null default now(),
  check ((amount > 0 and source is not null) or (amount < 0 and source is null))
);
create index credit_ledger_user_idx on public.credit_ledger (user_id, created_at desc);

create function public.block_ledger_change() returns trigger
language plpgsql as $$
begin
  raise exception 'Ledger rows cannot be changed or deleted';
end $$;
create trigger credit_ledger_append_only before update or delete on public.credit_ledger
  for each row execute function public.block_ledger_change();
create trigger credit_ledger_no_truncate before truncate on public.credit_ledger
  for each statement execute function public.block_ledger_change();

alter table public.credit_wallets enable row level security;
alter table public.credit_ledger enable row level security;
create policy "user reads own wallet" on public.credit_wallets for select using (user_id = auth.uid());
create policy "user reads own ledger" on public.credit_ledger for select using (user_id = auth.uid());
revoke all on public.credit_wallets, public.credit_ledger from anon, authenticated;
grant select on public.credit_wallets, public.credit_ledger to authenticated;

-- The only way credit moves. Internal: called by the functions below, never by the browser.
-- Returns false (and does nothing) when this idempotency key was already applied.
create function public.credit_apply(
  p_user uuid, p_amount numeric, p_kind text, p_source text,
  p_ref_type text, p_ref_id uuid, p_key text, p_note text default null
) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_balance numeric;
begin
  if p_amount is null or p_amount = 0 then raise exception 'Credit amount must not be zero'; end if;
  insert into credit_wallets (user_id) values (p_user) on conflict do nothing;
  -- The row lock serialises every movement for this user.
  select balance into v_balance from credit_wallets where user_id = p_user for update;
  if exists (select 1 from credit_ledger where idempotency_key = p_key) then return false; end if;
  if v_balance + p_amount < 0 then raise exception 'Not enough credit'; end if;
  update credit_wallets set balance = v_balance + p_amount, updated_at = now() where user_id = p_user;
  insert into credit_ledger (user_id, amount, balance_after, kind, source, ref_type, ref_id, note, idempotency_key)
  values (p_user, p_amount, v_balance + p_amount, p_kind, case when p_amount > 0 then p_source end, p_ref_type, p_ref_id, p_note, p_key);
  return true;
end $$;
revoke execute on function public.credit_apply from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Gift cards
-- ---------------------------------------------------------------------------
-- 16 characters from an alphabet without look-alikes (no I, O, 0, 1): about 79 bits of randomness.
create function public.gen_gift_code() returns text
language plpgsql as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  hex text;
  out text;
  i int;
begin
  loop
    hex := replace(gen_random_uuid()::text, '-', '');
    out := '';
    for i in 0..15 loop
      out := out || substr(alphabet, (get_byte(decode(substr(hex, i * 2 + 1, 2), 'hex'), 0) % 32) + 1, 1);
    end loop;
    exit when not exists (select 1 from public.gift_cards where code = out);
  end loop;
  return out;
end $$;

create table public.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  kind text not null check (kind in ('gift_card', 'package')),
  package_id uuid,
  amount numeric(10, 2) not null check (amount >= 1),
  -- Gift card recipient details. Only used when the order is fulfilled.
  details jsonb not null default '{}',
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed')),
  razorpay_order_id text unique,
  razorpay_payment_id text unique,
  fulfilled_id uuid,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index purchase_orders_user_idx on public.purchase_orders (user_id, created_at desc);
alter table public.purchase_orders enable row level security;
create policy "user reads own orders" on public.purchase_orders for select using (user_id = auth.uid());
revoke all on public.purchase_orders from anon, authenticated;
grant select on public.purchase_orders to authenticated;

create table public.gift_cards (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-HJ-NP-Z2-9]{16}$'),
  amount numeric(10, 2) not null check (amount >= 1),
  status text not null default 'active' check (status in ('active', 'redeemed', 'void')),
  expires_at timestamptz not null,
  buyer_id uuid references public.profiles on delete set null,
  recipient_name text,
  recipient_email text,
  message text check (message is null or char_length(message) <= 300),
  order_id uuid unique references public.purchase_orders on delete set null,
  redeemed_by uuid references public.profiles on delete set null,
  redeemed_at timestamptz,
  created_at timestamptz not null default now(),
  check ((status = 'redeemed') = (redeemed_at is not null))
);
alter table public.gift_cards enable row level security;
-- The buyer can see the cards they bought (to share or resend the code). Nobody else can list cards.
create policy "buyer reads own gift cards" on public.gift_cards for select using (buyer_id = auth.uid());
revoke all on public.gift_cards from anon, authenticated;
grant select on public.gift_cards to authenticated;

create table public.gift_card_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now()
);
create index gift_card_attempts_idx on public.gift_card_attempts (user_id, created_at desc);
alter table public.gift_card_attempts enable row level security;
revoke all on public.gift_card_attempts from anon, authenticated;

-- Redeems a code into the signed-in user's wallet. Wrong guesses are limited (8 an hour) so codes cannot be brute-forced.
-- Returns a result instead of raising, so that a failed attempt is still recorded.
create function public.redeem_gift_card(p_code text) returns table (ok boolean, amount numeric, message text)
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  g gift_cards%rowtype;
begin
  if v_uid is null then raise exception 'Please sign in'; end if;
  if (select count(*) from gift_card_attempts a where a.user_id = v_uid and a.created_at > now() - interval '1 hour') >= 8 then
    return query select false, 0::numeric, 'Too many attempts. Please try again in an hour.';
    return;
  end if;
  select * into g from gift_cards where code = v_code for update;
  if not found or g.status <> 'active' or g.expires_at <= now() then
    insert into gift_card_attempts (user_id) values (v_uid);
    return query select false, 0::numeric, 'That gift card code is not valid, has expired or was already used.';
    return;
  end if;
  update gift_cards set status = 'redeemed', redeemed_by = v_uid, redeemed_at = now() where id = g.id;
  perform public.credit_apply(v_uid, g.amount, 'gift_card', 'gift_card', 'gift_card', g.id, 'gc:' || g.id);
  return query select true, g.amount, null::text;
end $$;
revoke execute on function public.redeem_gift_card from public, anon;
grant execute on function public.redeem_gift_card to authenticated;

-- ---------------------------------------------------------------------------
-- Packages and memberships (one salon each, so they are prepaid services of a single merchant)
-- ---------------------------------------------------------------------------
create table public.packages (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  description text check (description is null or char_length(description) <= 300),
  -- sessions: "5 facials for a fixed price". membership: a percentage off every service for a period.
  kind text not null check (kind in ('sessions', 'membership')),
  service_id uuid references public.services on delete restrict,
  sessions int check (sessions between 2 and 50),
  discount_percent int check (discount_percent between 5 and 50),
  price numeric(10, 2) not null check (price >= 1),
  validity_days int not null check (validity_days between 30 and 730),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  check (
    (kind = 'sessions' and service_id is not null and sessions is not null and discount_percent is null)
    or (kind = 'membership' and discount_percent is not null and sessions is null and service_id is null)
  )
);
create index packages_business_idx on public.packages (business_id) where is_active;
alter table public.purchase_orders add constraint purchase_orders_package_fk foreign key (package_id) references public.packages on delete set null;

alter table public.packages enable row level security;
create policy "read packages" on public.packages for select
  using ((is_active and public.business_is_live(business_id)) or public.can_manage(business_id));
create policy "managers create packages" on public.packages for insert with check (public.can_manage(business_id));
create policy "managers update packages" on public.packages for update
  using (public.can_manage(business_id)) with check (public.can_manage(business_id));
revoke all on public.packages from anon;
revoke insert, update, delete on public.packages from authenticated;
grant select on public.packages to anon, authenticated;
grant insert (business_id, name, description, kind, service_id, sessions, discount_percent, price, validity_days) on public.packages to authenticated;
-- What was sold stays as sold: only the name, description, price, validity and visibility can change afterwards.
grant update (name, description, price, validity_days, is_active) on public.packages to authenticated;

create table public.package_purchases (
  id uuid primary key default gen_random_uuid(),
  package_id uuid references public.packages on delete set null,
  business_id uuid not null references public.businesses on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  order_id uuid unique references public.purchase_orders on delete set null,
  kind text not null check (kind in ('sessions', 'membership')),
  name text not null,
  service_id uuid references public.services on delete set null,
  sessions_total int not null default 0 check (sessions_total >= 0),
  sessions_used int not null default 0,
  discount_percent int,
  coupon_id uuid references public.coupons on delete set null,
  price_paid numeric(10, 2) not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  check (sessions_used >= 0 and sessions_used <= sessions_total)
);
create index package_purchases_user_idx on public.package_purchases (user_id, expires_at);
create index package_purchases_business_idx on public.package_purchases (business_id, created_at desc);
alter table public.package_purchases enable row level security;
create policy "user reads own packages" on public.package_purchases for select using (user_id = auth.uid());
create policy "managers read sold packages" on public.package_purchases for select using (public.can_manage(business_id));
revoke all on public.package_purchases from anon, authenticated;
grant select on public.package_purchases to authenticated;

create table public.package_events (
  id uuid primary key default gen_random_uuid(),
  purchase_id uuid not null references public.package_purchases on delete cascade,
  delta int not null check (delta in (-1, 1)),
  kind text not null check (kind in ('redeem', 'restore')),
  appointment_id uuid,
  idempotency_key text not null unique,
  created_at timestamptz not null default now()
);
create index package_events_purchase_idx on public.package_events (purchase_id, created_at);
create trigger package_events_append_only before update or delete on public.package_events
  for each row execute function public.block_ledger_change();
alter table public.package_events enable row level security;
create policy "user reads own package events" on public.package_events for select
  using (exists (select 1 from public.package_purchases p where p.id = purchase_id and (p.user_id = auth.uid() or public.can_manage(p.business_id))));
revoke all on public.package_events from anon, authenticated;
grant select on public.package_events to authenticated;

-- ---------------------------------------------------------------------------
-- Paying for gift cards and packages
-- ---------------------------------------------------------------------------
-- Called by the server once Razorpay confirms the exact amount. Idempotent.
-- Returns: fulfilled | already | mismatch | unknown
create function public.fulfill_purchase(p_order_id text, p_payment_id text, p_amount numeric) returns text
language plpgsql security definer set search_path = public as $$
declare
  o purchase_orders%rowtype;
  pk packages%rowtype;
  v_id uuid;
  v_coupon uuid;
  v_expires timestamptz;
begin
  select * into o from purchase_orders where razorpay_order_id = p_order_id for update;
  if not found then return 'unknown'; end if;
  if o.status = 'paid' then
    return case when o.razorpay_payment_id = p_payment_id then 'already' else 'mismatch' end;
  end if;
  if o.status <> 'pending' or p_amount <> o.amount then return 'mismatch'; end if;

  if o.kind = 'gift_card' then
    insert into gift_cards (code, amount, expires_at, buyer_id, recipient_name, recipient_email, message, order_id)
    values (
      public.gen_gift_code(), o.amount, now() + interval '1 year', o.user_id,
      nullif(o.details ->> 'recipient_name', ''), nullif(o.details ->> 'recipient_email', ''), nullif(o.details ->> 'message', ''), o.id
    ) returning id into v_id;
  else
    select * into pk from packages where id = o.package_id;
    if not found then return 'mismatch'; end if;
    v_expires := now() + make_interval(days => pk.validity_days);
    if pk.kind = 'membership' then
      -- A membership is a personal, auto-applied percentage coupon for this salon, paid for by the salon's own offer.
      insert into coupons (business_id, code, description, type, value, min_spend, expires_at, max_uses, per_user_limit, auto_apply, funded_by, owner_user_id)
      values (pk.business_id, 'MB' || upper(substr(md5(gen_random_uuid()::text), 1, 10)), pk.name || ' membership', 'percent', pk.discount_percent, 0,
              v_expires, null, 100000, true, 'salon', o.user_id)
      returning id into v_coupon;
    end if;
    insert into package_purchases (package_id, business_id, user_id, order_id, kind, name, service_id, sessions_total, discount_percent, coupon_id, price_paid, expires_at)
    values (pk.id, pk.business_id, o.user_id, o.id, pk.kind, pk.name, pk.service_id, coalesce(pk.sessions, 0), pk.discount_percent, v_coupon, o.amount, v_expires)
    returning id into v_id;
  end if;

  update purchase_orders set status = 'paid', razorpay_payment_id = p_payment_id, paid_at = now(), fulfilled_id = v_id where id = o.id;
  return 'fulfilled';
end $$;
revoke execute on function public.fulfill_purchase from public, anon, authenticated;
grant execute on function public.fulfill_purchase to service_role;

-- ---------------------------------------------------------------------------
-- Spending credit and package sessions on a booking
-- ---------------------------------------------------------------------------
alter table public.appointments
  add column credit_applied numeric(10, 2) not null default 0 check (credit_applied >= 0),
  add column package_purchase_id uuid references public.package_purchases on delete set null;
create index appointments_package_idx on public.appointments (package_purchase_id) where package_purchase_id is not null;

-- Same protection as the other payment columns: only the server-side functions change them.
create or replace function public.guard_payment_columns() returns trigger
language plpgsql as $$
begin
  if current_user in ('authenticated', 'anon') and (
    new.payment_status, new.amount_due_online, new.amount_paid_online, new.razorpay_order_id,
    new.razorpay_payment_id, new.razorpay_refund_id, new.payment_expires_at, new.credit_applied, new.package_purchase_id
  ) is distinct from (
    old.payment_status, old.amount_due_online, old.amount_paid_online, old.razorpay_order_id,
    old.razorpay_payment_id, old.razorpay_refund_id, old.payment_expires_at, old.credit_applied, old.package_purchase_id
  ) then
    raise exception 'Payment details can only be changed by the server';
  end if;
  return new;
end $$;

-- Pays for (part of) a booking with wallet credit. For a visit with several services, pass the first appointment.
-- Returns the amount of credit used (0 when nothing could be applied).
create function public.use_credit_on_booking(p_appointment_id uuid, p_max numeric default null) returns numeric
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  a appointments%rowtype;
  v_lead uuid;
  v_total numeric;
  v_balance numeric;
  v_amt numeric;
  v_due numeric;
  v_covered boolean;
begin
  if v_uid is null then raise exception 'Please sign in'; end if;
  select * into a from appointments where id = p_appointment_id for update;
  if not found or a.customer_id is distinct from v_uid then raise exception 'Booking not found'; end if;
  if a.status not in ('booked', 'confirmed') or a.paid or a.credit_applied > 0 or a.package_purchase_id is not null
     or a.amount_paid_online > 0 or a.payment_status not in ('none', 'pending') then
    return 0;
  end if;
  if a.booking_group_id is not null then
    select id into v_lead from appointments where booking_group_id = a.booking_group_id order by starts_at, id limit 1;
    if v_lead <> a.id then raise exception 'Use the first appointment of the visit'; end if;
    select sum(price) into v_total from appointments where booking_group_id = a.booking_group_id;
  else
    v_total := a.price;
  end if;

  select coalesce(balance, 0) into v_balance from credit_wallets where user_id = v_uid;
  v_amt := round(least(coalesce(p_max, v_total), v_total, coalesce(v_balance, 0)), 2);
  if v_amt <= 0 then return 0; end if;

  v_due := greatest(a.amount_due_online - v_amt, 0);
  -- Razorpay cannot charge less than 1 rupee: leave a rupee to pay rather than a sliver.
  if a.payment_status = 'pending' and v_due > 0 and v_due < 1 then
    v_amt := v_amt - (1 - v_due);
    v_due := 1;
    if v_amt <= 0 then return 0; end if;
  end if;

  perform public.credit_apply(v_uid, -v_amt, 'booking', null, 'appointment', a.id, 'bk:' || gen_random_uuid());
  v_covered := v_amt >= v_total;

  update appointments
    set credit_applied = v_amt,
        amount_due_online = v_due,
        payment_status = case when payment_status = 'pending' and v_due = 0 then 'none' else payment_status end,
        payment_expires_at = case when payment_status = 'pending' and v_due = 0 then null else payment_expires_at end,
        paid = v_covered,
        payment_method = case when v_covered then 'credit' else payment_method end
    where id = a.id;
  -- The other services of the visit follow the first one.
  if a.booking_group_id is not null then
    update appointments
      set payment_status = case when v_due = 0 then 'none' else payment_status end,
          payment_expires_at = case when v_due = 0 then null else payment_expires_at end,
          paid = v_covered, payment_method = case when v_covered then 'credit' else payment_method end
      where booking_group_id = a.booking_group_id and id <> a.id and payment_status in ('none', 'pending');
  end if;
  return v_amt;
end $$;
revoke execute on function public.use_credit_on_booking from public, anon;
grant execute on function public.use_credit_on_booking to authenticated;

-- Uses one package session for an appointment. The checks are shared by the customer and the salon front desk.
create function public.package_redeem_internal(p_appointment_id uuid, p_purchase_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  a appointments%rowtype;
  pp package_purchases%rowtype;
begin
  select * into a from appointments where id = p_appointment_id for update;
  if not found then raise exception 'Booking not found'; end if;
  select * into pp from package_purchases where id = p_purchase_id for update;
  if not found then raise exception 'Package not found'; end if;

  if a.customer_id is null or a.customer_id <> pp.user_id then raise exception 'This package belongs to someone else'; end if;
  if pp.kind <> 'sessions' or pp.business_id <> a.business_id or pp.service_id is distinct from a.service_id then
    raise exception 'This package does not cover that service';
  end if;
  if a.booking_group_id is not null then raise exception 'Package sessions cannot be used for a visit with several services'; end if;
  if a.status not in ('booked', 'confirmed') then raise exception 'This booking can no longer use a package session'; end if;
  if a.package_purchase_id is not null or a.credit_applied > 0 or a.amount_paid_online > 0 then
    raise exception 'This booking is already paid for';
  end if;
  if pp.expires_at < a.starts_at then raise exception 'This package expires before that appointment'; end if;
  if pp.sessions_used >= pp.sessions_total then raise exception 'No sessions left in this package'; end if;

  update package_purchases set sessions_used = sessions_used + 1 where id = pp.id;
  insert into package_events (purchase_id, delta, kind, appointment_id, idempotency_key)
  values (pp.id, -1, 'redeem', a.id, 'redeem:' || a.id || ':' || gen_random_uuid());

  -- A promo that was applied at booking is given back: the session pays for the visit in full.
  if a.coupon_id is not null then
    delete from coupon_redemptions where appointment_id = a.id;
  end if;
  update appointments
    set price = price + discount, discount = 0, coupon_id = null,
        package_purchase_id = pp.id, paid = true, payment_method = 'package',
        payment_status = 'none', amount_due_online = 0, payment_expires_at = null
    where id = a.id;
end $$;
revoke execute on function public.package_redeem_internal from public, anon, authenticated;

create function public.redeem_package_session(p_appointment_id uuid, p_purchase_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Please sign in'; end if;
  if not exists (select 1 from appointments where id = p_appointment_id and customer_id = auth.uid()) then
    raise exception 'Booking not found';
  end if;
  perform public.package_redeem_internal(p_appointment_id, p_purchase_id);
end $$;
revoke execute on function public.redeem_package_session from public, anon;
grant execute on function public.redeem_package_session to authenticated;

-- The same, done by the salon's front desk for a customer who comes in.
create function public.redeem_package_session_for_salon(p_appointment_id uuid, p_purchase_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_biz uuid;
begin
  select business_id into v_biz from appointments where id = p_appointment_id;
  if v_biz is null or not public.can_operate(v_biz) then raise exception 'Not allowed'; end if;
  perform public.package_redeem_internal(p_appointment_id, p_purchase_id);
end $$;
revoke execute on function public.redeem_package_session_for_salon from public, anon;
grant execute on function public.redeem_package_session_for_salon to authenticated;

-- Cancelling gives back what the booking used: wallet credit returns to the wallet, a package session to the package.
-- Runs after the payment guard and the online refund trigger (names sort alphabetically).
create function public.return_credit_on_cancel() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'cancelled' and old.status <> 'cancelled' then
    if old.credit_applied > 0 and old.customer_id is not null then
      perform public.credit_apply(old.customer_id, old.credit_applied, 'booking_refund', 'platform', 'appointment', old.id, 'bkr:' || gen_random_uuid());
      new.credit_applied := 0;
      if old.payment_method = 'credit' then new.paid := false; new.payment_method := null; end if;
    end if;
    if old.package_purchase_id is not null then
      update package_purchases set sessions_used = sessions_used - 1 where id = old.package_purchase_id and sessions_used > 0;
      insert into package_events (purchase_id, delta, kind, appointment_id, idempotency_key)
      values (old.package_purchase_id, 1, 'restore', old.id, 'restore:' || old.id || ':' || gen_random_uuid());
      new.package_purchase_id := null;
      if old.payment_method = 'package' then new.paid := false; new.payment_method := null; end if;
    end if;
  end if;
  return new;
end $$;
create trigger appointments_c_return_credit before update of status on public.appointments
  for each row execute function public.return_credit_on_cancel();

-- ---------------------------------------------------------------------------
-- Referral credits
-- ---------------------------------------------------------------------------
-- Both the new customer and the person who referred them get ₹100 of wallet credit after the new customer's first
-- completed booking of at least ₹300. (Keep in step with packages/core/src/rewards.ts.) The welcome coupon at
-- sign-up is retired; coupons already issued stay valid.
create or replace function public.link_referral(p_user uuid, p_code text) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_referrer uuid;
  v_code text := upper(trim(coalesce(p_code, '')));
begin
  if v_code = '' then return false; end if;
  select id into v_referrer from profiles where referral_code = v_code;
  if v_referrer is null or v_referrer = p_user then return false; end if;
  if exists (select 1 from profiles where id = p_user and referred_by is not null) then return false; end if;
  if exists (select 1 from appointments where customer_id = p_user and status <> 'cancelled') then return false; end if;

  perform set_config('glamora.referral_write', 'on', true);
  update profiles set referred_by = v_referrer where id = p_user;
  perform set_config('glamora.referral_write', 'off', true);

  perform public.notify(p_user, 'reward', 'Referral applied', 'You will get ₹100 credit after your first completed booking of ₹300 or more.', '/account/wallet');
  return true;
exception when others then
  perform set_config('glamora.referral_write', 'off', true);
  return false;
end $$;

create or replace function public.rewards_on_completed() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_done int;
  v_qualifying int;
  v_referrer uuid;
begin
  if new.status <> 'completed' or new.customer_id is null then return new; end if;
  if tg_op = 'UPDATE' and old.status = 'completed' then return new; end if;

  select count(*), count(*) filter (where price >= 300) into v_done, v_qualifying
    from appointments where customer_id = new.customer_id and status = 'completed';

  -- First qualifying booking of a referred friend: credit for them and for whoever referred them.
  if new.price >= 300 and v_qualifying = 1 then
    select referred_by into v_referrer from profiles where id = new.customer_id;
    if v_referrer is not null then
      if public.credit_apply(new.customer_id, 100, 'referral_friend', 'platform', 'profile', v_referrer, 'ref-friend:' || new.customer_id) then
        perform public.notify(new.customer_id, 'reward', 'You earned ₹100 credit', 'Your referral credit is in your wallet and applies to your next booking.', '/account/wallet');
      end if;
      if public.credit_apply(v_referrer, 100, 'referral_referrer', 'platform', 'profile', new.customer_id, 'ref-referrer:' || new.customer_id) then
        perform public.notify(v_referrer, 'reward', 'A friend you referred just completed a booking', 'You earned ₹100 credit in your wallet.', '/account/wallet');
      end if;
    end if;
  end if;

  -- Loyalty: every 5th completed booking (unchanged).
  if v_done > 0 and v_done % 5 = 0 then
    if public.issue_reward(new.customer_id, 'loyalty', new.id, 'Loyalty reward: ₹100 off your next booking') then
      perform public.notify(new.customer_id, 'reward', 'Loyalty reward unlocked', 'You completed ' || v_done || ' bookings and earned ₹100 off.', '/account/rewards');
    end if;
  end if;
  return new;
end $$;
