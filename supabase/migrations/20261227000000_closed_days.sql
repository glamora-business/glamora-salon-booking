-- Closing the whole salon for some days (festival, holiday, family event).
-- A closure blocks every active professional through time_off, so slot search and booking need no change.
create table public.business_closures (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses on delete cascade,
  starts_on date not null,
  ends_on date not null,
  reason text check (char_length(reason) <= 80),
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on and ends_on <= starts_on + 60)
);
create index business_closures_business_idx on public.business_closures (business_id, ends_on);

alter table public.time_off add column closure_id uuid references public.business_closures on delete cascade;
create index time_off_closure_idx on public.time_off (closure_id) where closure_id is not null;

alter table public.business_closures enable row level security;
create policy "closures visible with the salon" on public.business_closures for select using (public.business_visible(business_id));
create policy "managers manage closures" on public.business_closures for all
  using (public.can_manage(business_id)) with check (public.can_manage(business_id));

-- Adds a closure and blocks the team. Returns the closure id and how many bookings already fall inside the dates.
create function public.close_salon(p_business_id uuid, p_starts_on date, p_ends_on date, p_reason text default null)
returns table (closure_id uuid, affected_bookings int)
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_from timestamptz := (p_starts_on + time '00:00') at time zone 'Asia/Kolkata';
  v_to timestamptz := ((p_ends_on + 1) + time '00:00') at time zone 'Asia/Kolkata';
  v_n int;
begin
  if not public.can_manage(p_business_id) then raise exception 'Only the owner or a manager can close the salon'; end if;
  if p_ends_on < p_starts_on then raise exception 'The last day must be on or after the first day'; end if;
  if p_ends_on > p_starts_on + 60 then raise exception 'A closure can be at most 61 days long'; end if;
  if p_ends_on < (now() at time zone 'Asia/Kolkata')::date then raise exception 'Choose dates that are not in the past'; end if;

  insert into business_closures (business_id, starts_on, ends_on, reason)
  values (p_business_id, p_starts_on, p_ends_on, nullif(trim(p_reason), ''))
  returning id into v_id;

  insert into time_off (staff_id, business_id, starts_at, ends_at, reason, closure_id)
  select s.id, p_business_id, v_from, v_to, coalesce(nullif(trim(p_reason), ''), 'Salon closed'), v_id
  from staff s where s.business_id = p_business_id and s.is_active;

  select count(*) into v_n from appointments a
  where a.business_id = p_business_id and a.status in ('booked', 'confirmed') and a.starts_at >= v_from and a.starts_at < v_to;

  return query select v_id, v_n;
end $$;
revoke execute on function public.close_salon from public, anon;
grant execute on function public.close_salon to authenticated;

-- A professional added while a closure is running is blocked for it too.
create function public.apply_closures_to_new_staff() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.is_active then
    insert into time_off (staff_id, business_id, starts_at, ends_at, reason, closure_id)
    select new.id, c.business_id, (c.starts_on + time '00:00') at time zone 'Asia/Kolkata',
           ((c.ends_on + 1) + time '00:00') at time zone 'Asia/Kolkata', coalesce(c.reason, 'Salon closed'), c.id
    from business_closures c where c.business_id = new.business_id and c.ends_on >= (now() at time zone 'Asia/Kolkata')::date;
  end if;
  return new;
end $$;
create trigger staff_apply_closures after insert on public.staff
  for each row execute function public.apply_closures_to_new_staff();
