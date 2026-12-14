-- Waitlist: customers ask to be told when a time opens up for a service on a given day.

create table public.waitlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  business_id uuid not null references public.businesses on delete cascade,
  service_id uuid not null references public.services on delete cascade,
  wanted_date date not null,
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, service_id, wanted_date)
);
create index waitlist_lookup_idx on public.waitlist (business_id, wanted_date) where notified_at is null;
create index waitlist_user_idx on public.waitlist (user_id, wanted_date);

alter table public.waitlist enable row level security;
create policy "read own waitlist" on public.waitlist for select using (user_id = auth.uid());
create policy "join waitlist" on public.waitlist for insert
  with check (
    user_id = auth.uid()
    and public.business_visible(business_id)
    and wanted_date >= (now() at time zone 'Asia/Kolkata')::date
    and wanted_date <= (now() at time zone 'Asia/Kolkata')::date + 30
    and exists (select 1 from services s where s.id = service_id and s.business_id = waitlist.business_id and s.is_active and s.online_booking)
  );
create policy "leave waitlist" on public.waitlist for delete using (user_id = auth.uid());

-- At most 10 open entries per customer.
create function public.waitlist_limit() returns trigger language plpgsql as $$
begin
  if (select count(*) from waitlist where user_id = new.user_id
        and wanted_date >= (now() at time zone 'Asia/Kolkata')::date) >= 10 then
    raise exception 'You can be on up to 10 waitlists at a time.';
  end if;
  return new;
end $$;
create trigger waitlist_limit_trg before insert on public.waitlist
  for each row execute function public.waitlist_limit();

-- Tells waiting customers about a day at a salon, but only when their service really has a free slot now.
create function public.notify_waitlist(p_business uuid, p_date date) returns void
language plpgsql security definer set search_path = public as $$
declare
  w record;
  v_biz businesses%rowtype;
  v_service text;
begin
  -- Housekeeping: drop entries for days that have passed.
  delete from waitlist where wanted_date < (now() at time zone 'Asia/Kolkata')::date;

  select * into v_biz from businesses where id = p_business;
  if not found then return; end if;

  for w in select * from waitlist where business_id = p_business and wanted_date = p_date and notified_at is null loop
    if exists (select 1 from public.get_available_slots(p_business, w.service_id, p_date, null)) then
      select name into v_service from services where id = w.service_id;
      perform public.notify(w.user_id, 'waitlist_open', 'A time opened up',
        'A slot is now free for ' || coalesce(v_service, 'your service') || ' at ' || v_biz.name || ' on ' ||
        to_char(p_date, 'DD Mon') || '. Book it before it is gone.',
        '/s/' || v_biz.slug || '/book?service=' || w.service_id || '&date=' || p_date);
      update waitlist set notified_at = now() where id = w.id;
    end if;
  end loop;
end $$;
revoke execute on function public.notify_waitlist from public, anon, authenticated;

-- When a booking is cancelled, or moved by the salon, its old time may free up.
create function public.waitlist_on_appointment_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- Ignore the temporary "parked" state used while a customer reschedules (see reschedule_my_appointment).
  if old.starts_at > now() + interval '100 years' or new.starts_at > now() + interval '100 years' then
    return new;
  end if;
  if (new.status = 'cancelled' and old.status <> 'cancelled') or new.starts_at <> old.starts_at then
    perform public.notify_waitlist(new.business_id, (old.starts_at at time zone 'Asia/Kolkata')::date);
  end if;
  return new;
end $$;
create trigger appointments_waitlist after update of status, starts_at on public.appointments
  for each row execute function public.waitlist_on_appointment_change();

-- Same function as before, plus a waitlist notification for the time this booking freed up.
create or replace function public.reschedule_my_appointment(p_appointment_id uuid, p_new_starts_at timestamptz)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_appt appointments%rowtype;
  v_svc services%rowtype;
  v_staff uuid;
  v_owner uuid;
  v_biz text;
  v_when text;
begin
  if auth.uid() is null then raise exception 'Please sign in'; end if;

  select * into v_appt from appointments
    where id = p_appointment_id and customer_id = auth.uid() and status in ('booked', 'confirmed')
    for update;
  if not found then raise exception 'This appointment cannot be rescheduled online.'; end if;
  if v_appt.starts_at <= now() + interval '2 hours' then
    raise exception 'It is too late to reschedule online. Please call the salon.';
  end if;
  if v_appt.reschedule_count >= 2 then
    raise exception 'This booking has already been rescheduled twice. Please call the salon.';
  end if;
  if p_new_starts_at <= now() + interval '2 hours' then
    raise exception 'Please pick a time at least 2 hours from now.';
  end if;

  select * into v_svc from services where id = v_appt.service_id;

  update appointments
    set starts_at = starts_at + interval '200 years',
        ends_at = ends_at + interval '200 years',
        blocked_until = blocked_until + interval '200 years'
    where id = v_appt.id;

  select s.staff_id into v_staff
    from public.get_available_slots(v_appt.business_id, v_appt.service_id,
                                    (p_new_starts_at at time zone 'Asia/Kolkata')::date, null) s
    where s.slot_start = p_new_starts_at
    order by (s.staff_id = v_appt.staff_id) desc
    limit 1;
  if v_staff is null then raise exception 'That time is no longer available. Please pick another slot.'; end if;

  update appointments
    set starts_at = p_new_starts_at,
        ends_at = p_new_starts_at + make_interval(mins => v_svc.duration_min),
        blocked_until = p_new_starts_at + make_interval(mins => v_svc.duration_min + v_svc.buffer_min),
        staff_id = v_staff,
        reschedule_count = reschedule_count + 1,
        reminder_sent_at = null
    where id = v_appt.id;

  select b.owner_id, b.name into v_owner, v_biz from businesses b where b.id = v_appt.business_id;
  v_when := to_char(p_new_starts_at at time zone 'Asia/Kolkata', 'DD Mon, HH12:MI AM');
  perform public.notify(v_owner, 'booking_rescheduled', 'Booking rescheduled',
    'A customer moved ' || coalesce(v_svc.name, 'a booking') || ' to ' || v_when || '.', '/business/calendar');
  perform public.notify(v_appt.customer_id, 'booking_rescheduled', 'Booking rescheduled',
    'Your ' || coalesce(v_svc.name, 'appointment') || ' at ' || coalesce(v_biz, 'the salon') || ' is now on ' || v_when || '.', '/account');

  -- The old time is free again: tell anyone waiting for that day.
  perform public.notify_waitlist(v_appt.business_id, (v_appt.starts_at at time zone 'Asia/Kolkata')::date);
exception
  when exclusion_violation then
    raise exception 'That time was just booked by someone else. Please pick another slot.';
end $$;
