-- Referral and loyalty rewards.
-- Rewards are personal, platform-funded coupons that reuse the existing coupon engine, so the discount is
-- still computed only in the database and auto-applies at booking.
--   * A friend who signs up with a referral code gets Rs 100 off their first booking.
--   * The referrer gets Rs 100 off once that friend's first booking is completed.
--   * Every 5th completed booking earns Rs 100 off.

-- ---------------------------------------------------------------------------
-- Referral codes on profiles
-- ---------------------------------------------------------------------------
create function public.gen_referral_code() returns text
language plpgsql security definer set search_path = public as $$
declare v_code text;
begin
  loop
    v_code := 'GL' || upper(substr(md5(gen_random_uuid()::text), 1, 6));
    exit when not exists (select 1 from public.profiles where referral_code = v_code);
  end loop;
  return v_code;
end $$;

alter table public.profiles
  add column referral_code text unique,
  add column referred_by uuid references public.profiles on delete set null;

update public.profiles set referral_code = public.gen_referral_code() where referral_code is null;

alter table public.profiles
  alter column referral_code set default public.gen_referral_code(),
  alter column referral_code set not null;

-- Profiles can be updated by their owner, so protect the referral columns: they only change inside the
-- functions below (which set a transaction-local flag), never through a direct update from the client.
create function public.guard_profile_referral() returns trigger
language plpgsql as $$
begin
  if (new.referral_code is distinct from old.referral_code or new.referred_by is distinct from old.referred_by)
     and coalesce(current_setting('glamora.referral_write', true), '') <> 'on' then
    raise exception 'Referral details cannot be edited';
  end if;
  return new;
end $$;
create trigger profiles_guard_referral before update on public.profiles
  for each row execute function public.guard_profile_referral();

-- ---------------------------------------------------------------------------
-- Personal reward coupons
-- ---------------------------------------------------------------------------
alter table public.coupons
  add column owner_user_id uuid references public.profiles on delete cascade,
  add column reward_kind text check (reward_kind in ('referral_friend', 'referral_referrer', 'loyalty')),
  -- What earned the reward: the referred friend (referrer reward) or the completed appointment (loyalty).
  add column reward_ref uuid;

-- One reward per trigger event, even if a booking is flipped between completed and not completed.
create unique index coupons_reward_once_idx on public.coupons (owner_user_id, reward_kind, reward_ref) where reward_ref is not null;
create unique index coupons_friend_reward_once_idx on public.coupons (owner_user_id) where reward_kind = 'referral_friend';

create policy "user reads own rewards" on public.coupons for select using (owner_user_id = auth.uid());

-- Same engine as before; the only change is that a personal coupon is valid for its owner alone.
create or replace function public.evaluate_coupon(p_uid uuid, p_business uuid, p_price numeric, p_code text, p_lock boolean)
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
      and (owner_user_id is null or owner_user_id = p_uid)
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

-- ---------------------------------------------------------------------------
-- Issuing rewards (internal)
-- ---------------------------------------------------------------------------
create function public.issue_reward(p_user uuid, p_kind text, p_ref uuid, p_description text) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_inserted int;
begin
  insert into coupons (business_id, code, description, type, value, min_spend, expires_at, max_uses, per_user_limit,
                       auto_apply, funded_by, owner_user_id, reward_kind, reward_ref)
  values (null, 'RW' || upper(substr(md5(gen_random_uuid()::text), 1, 10)), p_description, 'flat', 100, 300,
          now() + interval '90 days', 1, 1, true, 'platform', p_user, p_kind, p_ref)
  on conflict do nothing;
  get diagnostics v_inserted = row_count;
  return v_inserted > 0;
end $$;
revoke execute on function public.issue_reward from public, anon, authenticated;

-- Links a new customer to the person who referred them and gives them their welcome reward.
-- Never raises: an invalid code must not block signing up. Returns whether the code was applied.
create function public.link_referral(p_user uuid, p_code text) returns boolean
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

  perform public.issue_reward(p_user, 'referral_friend', null, 'Welcome reward: ₹100 off your first booking');
  perform public.notify(p_user, 'reward', 'You earned ₹100 off', 'Your welcome reward is ready and will apply to your first booking of ₹300 or more.', '/account/rewards');
  return true;
exception when others then
  perform set_config('glamora.referral_write', 'off', true);
  return false;
end $$;
revoke execute on function public.link_referral from public, anon, authenticated;

-- Used when someone already has an account (for example after signing in with Google).
create function public.apply_referral_code(p_code text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Please sign in'; end if;
  return public.link_referral(auth.uid(), p_code);
end $$;
revoke execute on function public.apply_referral_code from public, anon;
grant execute on function public.apply_referral_code to authenticated;

-- Email sign-ups carry the code in their metadata.
create or replace function public.handle_new_user() returns trigger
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
  perform public.link_referral(new.id, new.raw_user_meta_data ->> 'referral_code');
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Rewards earned by completed bookings
-- ---------------------------------------------------------------------------
create function public.rewards_on_completed() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_done int;
  v_referrer uuid;
begin
  if new.status <> 'completed' or new.customer_id is null then return new; end if;
  if tg_op = 'UPDATE' and old.status = 'completed' then return new; end if;

  select count(*) into v_done from appointments where customer_id = new.customer_id and status = 'completed';

  -- First completed booking of a referred friend rewards whoever referred them.
  if v_done = 1 then
    select referred_by into v_referrer from profiles where id = new.customer_id;
    if v_referrer is not null and public.issue_reward(v_referrer, 'referral_referrer', new.customer_id, 'Referral reward: ₹100 off your next booking') then
      perform public.notify(v_referrer, 'reward', 'A friend you referred just completed a booking', 'You earned ₹100 off your next booking.', '/account/rewards');
    end if;
  end if;

  -- Loyalty: every 5th completed booking.
  if v_done > 0 and v_done % 5 = 0 then
    if public.issue_reward(new.customer_id, 'loyalty', new.id, 'Loyalty reward: ₹100 off your next booking') then
      perform public.notify(new.customer_id, 'reward', 'Loyalty reward unlocked', 'You completed ' || v_done || ' bookings and earned ₹100 off.', '/account/rewards');
    end if;
  end if;
  return new;
end $$;
create trigger appointments_rewards after insert or update of status on public.appointments
  for each row execute function public.rewards_on_completed();
