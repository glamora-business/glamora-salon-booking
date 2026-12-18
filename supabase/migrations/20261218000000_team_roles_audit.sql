-- Team access roles (manager, receptionist, stylist) and an audit log of important changes.
-- The owner keeps full control. Everything below is additive: existing owner behaviour is unchanged.

-- ---------------------------------------------------------------------------
-- Members: people who sign in to help run a salon
-- ---------------------------------------------------------------------------
create table public.business_members (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses on delete cascade,
  user_id uuid references public.profiles on delete cascade,
  invited_email text not null check (invited_email = lower(invited_email) and char_length(invited_email) between 5 and 120),
  role text not null check (role in ('manager', 'receptionist', 'stylist')),
  staff_id uuid references public.staff on delete set null,
  created_at timestamptz not null default now()
);
create unique index business_members_email_idx on public.business_members (business_id, invited_email);
-- A person works for one salon at a time (the same rule as owners: one business each).
create unique index business_members_user_idx on public.business_members (user_id) where user_id is not null;
create index business_members_business_idx on public.business_members (business_id);
alter table public.business_members enable row level security;

-- The signed-in user's role in a salon: 'owner', a member role, or null.
create function public.member_role(bid uuid) returns text
language sql stable security definer set search_path = public as $$
  select case
    when exists (select 1 from businesses where id = bid and owner_id = auth.uid()) then 'owner'
    else (select m.role from business_members m where m.business_id = bid and m.user_id = auth.uid() limit 1)
  end;
$$;
create function public.can_manage(bid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.member_role(bid) in ('owner', 'manager'), false);
$$;
create function public.can_operate(bid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.member_role(bid) in ('owner', 'manager', 'receptionist'), false);
$$;
create function public.is_team(bid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.member_role(bid) is not null;
$$;
-- The staff calendar a stylist is linked to (null for other roles).
create function public.my_staff_id(bid uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select m.staff_id from business_members m where m.business_id = bid and m.user_id = auth.uid() and m.role = 'stylist' limit 1;
$$;

-- Links invitations sent to the signed-in user's verified email address to their account.
create function public.claim_team_invites() returns int
language plpgsql security definer set search_path = public as $$
declare v_email text; v_n int;
begin
  if auth.uid() is null then return 0; end if;
  select lower(email) into v_email from auth.users where id = auth.uid() and email_confirmed_at is not null;
  if v_email is null then return 0; end if;
  update business_members set user_id = auth.uid()
    where user_id is null and invited_email = v_email
      and not exists (select 1 from business_members x where x.user_id = auth.uid());
  get diagnostics v_n = row_count;
  return v_n;
end $$;
revoke execute on function public.claim_team_invites from public, anon;
grant execute on function public.claim_team_invites to authenticated;

create policy "owner manages members" on public.business_members for all
  using (public.owns_business(business_id))
  with check (
    public.owns_business(business_id)
    and (staff_id is null or exists (select 1 from public.staff s where s.id = staff_id and s.business_id = business_members.business_id))
  );
create policy "member reads own membership" on public.business_members for select using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Let team members work inside the salon they belong to
-- ---------------------------------------------------------------------------
create or replace function public.business_visible(bid uuid) returns boolean
language sql stable as $$
  select public.owns_business(bid) or public.is_team(bid) or public.business_is_live(bid);
$$;

drop policy "visible businesses" on public.businesses;
create policy "visible businesses" on public.businesses for select
  using (owner_id = auth.uid() or public.business_is_live(id) or public.is_team(id));

-- Managers run the catalogue and the team.
drop policy "owner writes staff" on public.staff;
create policy "managers write staff" on public.staff for all
  using (public.can_manage(business_id)) with check (public.can_manage(business_id));
drop policy "owner writes hours" on public.staff_hours;
create policy "managers write hours" on public.staff_hours for all
  using (public.can_manage(business_id)) with check (public.can_manage(business_id));
drop policy "owner time off" on public.time_off;
create policy "managers manage time off" on public.time_off for all
  using (public.can_manage(business_id)) with check (public.can_manage(business_id));
create policy "team reads time off" on public.time_off for select using (public.is_team(business_id));
drop policy "owner writes categories" on public.service_categories;
create policy "managers write categories" on public.service_categories for all
  using (public.can_manage(business_id)) with check (public.can_manage(business_id));
drop policy "owner writes services" on public.services;
create policy "managers write services" on public.services for all
  using (public.can_manage(business_id)) with check (public.can_manage(business_id));
drop policy "owner writes staff services" on public.staff_services;
create policy "managers write staff services" on public.staff_services for all
  using (public.can_manage(business_id)) with check (public.can_manage(business_id));

-- Reception desk: clients and appointments.
drop policy "owner clients" on public.clients;
create policy "operators manage clients" on public.clients for all
  using (public.can_operate(business_id)) with check (public.can_operate(business_id));
create policy "stylist sees own clients" on public.clients for select using (
  public.my_staff_id(business_id) is not null
  and exists (
    select 1 from public.appointments a
    where a.client_id = clients.id and a.business_id = clients.business_id and a.staff_id = public.my_staff_id(clients.business_id)
  )
);

drop policy "owner appointments" on public.appointments;
create policy "operators manage appointments" on public.appointments for all
  using (public.can_operate(business_id)) with check (public.can_operate(business_id));
create policy "stylist sees own appointments" on public.appointments for select
  using (staff_id = public.my_staff_id(business_id));

-- ---------------------------------------------------------------------------
-- Audit log: who changed what, written by triggers only
-- ---------------------------------------------------------------------------
create table public.audit_log (
  id bigint generated always as identity primary key,
  business_id uuid not null references public.businesses on delete cascade,
  actor_id uuid references public.profiles on delete set null,
  -- Who acted, captured at the time: a team member's name, 'Customer', or 'System'.
  actor_label text not null default 'System',
  action text not null check (action in ('insert', 'update', 'delete')),
  table_name text not null,
  record_id uuid,
  changes jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_business_idx on public.audit_log (business_id, created_at desc);
alter table public.audit_log enable row level security;
revoke insert, update, delete on public.audit_log from anon, authenticated;
create policy "managers read audit log" on public.audit_log for select using (public.can_manage(business_id));

-- Never blocks the change being audited: if logging fails, the original write still goes through.
create function public.audit_row() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_row jsonb; v_bid uuid; v_changes jsonb; v_actor text;
begin
  v_row := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  v_bid := nullif(v_row ->> 'business_id', '')::uuid;
  if v_bid is null then return null; end if;
  if tg_op = 'UPDATE' then
    select coalesce(jsonb_object_agg(n.key, jsonb_build_object('from', o.value, 'to', n.value)), '{}'::jsonb)
      into v_changes
      from jsonb_each(to_jsonb(new)) n
      join jsonb_each(to_jsonb(old)) o on o.key = n.key
      where n.value is distinct from o.value;
    if v_changes = '{}'::jsonb then return null; end if;
  else
    v_changes := v_row;
  end if;
  if auth.uid() is null then
    v_actor := 'System';
  elsif public.member_role(v_bid) is not null then
    select coalesce(nullif(p.full_name, ''), p.email, 'Team member') into v_actor from profiles p where p.id = auth.uid();
    v_actor := coalesce(v_actor, 'Team member');
  else
    v_actor := 'Customer';
  end if;
  insert into audit_log (business_id, actor_id, actor_label, action, table_name, record_id, changes)
    values (v_bid, auth.uid(), v_actor, lower(tg_op), tg_table_name, nullif(v_row ->> 'id', '')::uuid, v_changes);
  return null;
exception when others then
  return null;
end $$;

create trigger audit_appointments after insert or update or delete on public.appointments for each row execute function public.audit_row();
create trigger audit_services after insert or update or delete on public.services for each row execute function public.audit_row();
create trigger audit_staff after insert or update or delete on public.staff for each row execute function public.audit_row();
create trigger audit_clients after insert or update or delete on public.clients for each row execute function public.audit_row();
create trigger audit_coupons after insert or update or delete on public.coupons for each row execute function public.audit_row();
create trigger audit_members after insert or update or delete on public.business_members for each row execute function public.audit_row();
