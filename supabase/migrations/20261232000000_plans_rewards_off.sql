-- Two subscription plans (Starter, Pro) and referral/loyalty rewards switched off until launch.

-- ---------------------------------------------------------------------------
-- Plans
-- ---------------------------------------------------------------------------
-- Existing salons were sold the single plan, which is Pro. Like the other billing columns these are not in any
-- grant to authenticated users, so only the server (service role) can change them.
alter table public.businesses
  add column plan text not null default 'pro' check (plan in ('starter', 'pro')),
  add column billing_period text not null default 'monthly' check (billing_period in ('monthly', 'yearly')),
  add column is_founding boolean not null default false;

-- A paid Starter salon has no online booking payments or offers. A free trial keeps everything.
create function public.apply_plan_limits() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.plan = 'starter' and new.subscription_status <> 'trialing' then
    new.payment_mode := 'none';
  end if;
  return new;
end $$;
create trigger businesses_plan_limits before insert or update on public.businesses
  for each row execute function public.apply_plan_limits();

create function public.pause_starter_offers() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.plan = 'starter' and new.subscription_status <> 'trialing' then
    -- Personal coupons (paid memberships, rewards already earned) are left alone.
    update coupons set is_active = false where business_id = new.id and is_active and owner_user_id is null;
  end if;
  return new;
end $$;
create trigger businesses_pause_offers after update of plan, subscription_status on public.businesses
  for each row execute function public.pause_starter_offers();

-- Active staff per plan: Starter 3, Pro and trial 15. Salons already over the limit keep their team;
-- they just cannot add or reactivate anyone.
create function public.enforce_staff_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_limit int;
  v_count int;
begin
  if not new.is_active then return new; end if;
  if tg_op = 'UPDATE' and old.is_active and old.business_id = new.business_id then return new; end if;

  -- Lock the salon so two additions at once cannot both pass the count.
  select case when subscription_status <> 'trialing' and plan = 'starter' then 3 else 15 end
    into v_limit from businesses where id = new.business_id for update;
  select count(*) into v_count from staff where business_id = new.business_id and is_active and id <> new.id;
  if v_count >= v_limit then
    raise exception 'STAFF_LIMIT: your plan allows up to % active staff', v_limit;
  end if;
  return new;
end $$;
create trigger staff_plan_limit before insert or update on public.staff
  for each row execute function public.enforce_staff_limit();

-- ---------------------------------------------------------------------------
-- Rewards off
-- ---------------------------------------------------------------------------
-- Stop new referral links, referral wallet credit and loyalty coupons. Credit and coupons already issued stay
-- valid. Turn rewards back on by recreating the trigger and link_referral from 20261229000000.
create or replace function public.link_referral(p_user uuid, p_code text) returns boolean
language sql security definer set search_path = public as $$
  select false;
$$;

drop trigger appointments_rewards on public.appointments;
