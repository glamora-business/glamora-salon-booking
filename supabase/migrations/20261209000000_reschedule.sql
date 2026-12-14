-- Customers can move their own upcoming booking to another available slot.

alter table public.appointments add column reschedule_count smallint not null default 0;

create function public.reschedule_my_appointment(p_appointment_id uuid, p_new_starts_at timestamptz)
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

  -- Park this booking far in the future so its own slot does not count as taken while we look
  -- for a new one. The whole function is one transaction, so any error below puts it back.
  update appointments
    set starts_at = starts_at + interval '200 years',
        ends_at = ends_at + interval '200 years',
        blocked_until = blocked_until + interval '200 years'
    where id = v_appt.id;

  -- Prefer the same professional, otherwise anyone free at that time.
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
exception
  when exclusion_violation then
    raise exception 'That time was just booked by someone else. Please pick another slot.';
end $$;

revoke execute on function public.reschedule_my_appointment from public, anon;
grant execute on function public.reschedule_my_appointment to authenticated;
