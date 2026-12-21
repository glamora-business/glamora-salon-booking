-- Several services in one visit. Each service is still its own appointment row (so the calendar, invoices, reminders
-- and reports keep working), booked back to back with the same professional and tied together by booking_group_id.
alter table public.appointments add column booking_group_id uuid;
create index appointments_booking_group_idx on public.appointments (booking_group_id) where booking_group_id is not null;

-- Start times when one professional can do all the services, one after another, in the order given.
create or replace function public.get_available_slots_multi(
  p_business_id uuid, p_service_ids uuid[], p_date date, p_staff_id uuid default null
)
returns table (staff_id uuid, slot_start timestamptz)
language sql stable security definer set search_path = public as $$
  with wanted as (
    select array_agg(distinct x) as ids, count(distinct x) as n from unnest(p_service_ids) x
  ),
  svc as (
    select
      sum(s.duration_min)::int as total_min,
      (array_agg(s.buffer_min order by array_position(p_service_ids, s.id) desc))[1] as last_buffer,
      count(*) as found
    from services s, wanted w
    where s.id = any (w.ids) and s.business_id = p_business_id and s.is_active
      and (s.online_booking or public.owns_business(p_business_id))
      and public.business_visible(p_business_id)
  ),
  team as (
    select st.id from staff st, wanted w
    where st.business_id = p_business_id and st.is_active
      and (p_staff_id is null or st.id = p_staff_id)
      and (select count(*) from staff_services ss where ss.staff_id = st.id and ss.service_id = any (w.ids)) = w.n
  ),
  windows as (
    select h.staff_id,
      (p_date + h.start_time) at time zone 'Asia/Kolkata' as ws,
      (p_date + h.end_time) at time zone 'Asia/Kolkata' as we
    from staff_hours h join team t on t.id = h.staff_id
    where h.weekday = extract(dow from p_date)
  ),
  candidates as (
    select w.staff_id, g as cs, svc.total_min, svc.last_buffer
    from windows w cross join svc cross join wanted,
      generate_series(w.ws, w.we - make_interval(mins => svc.total_min), interval '15 minutes') g
    where svc.found = wanted.n and wanted.n between 1 and 5
  )
  select distinct c.staff_id, c.cs
  from candidates c
  where c.cs > now() + interval '30 minutes'
    and not exists (
      select 1 from appointments a
      where a.staff_id = c.staff_id and a.status not in ('cancelled', 'no_show')
        and tstzrange(a.starts_at, a.blocked_until) && tstzrange(c.cs, c.cs + make_interval(mins => c.total_min + c.last_buffer))
    )
    and not exists (
      select 1 from time_off t
      where t.staff_id = c.staff_id
        and tstzrange(t.starts_at, t.ends_at) && tstzrange(c.cs, c.cs + make_interval(mins => c.total_min))
    )
  order by c.cs, c.staff_id;
$$;

-- Customer books two to five services in one go. Atomic: slot check, client upsert and every insert succeed together.
-- Only for salons that take payment at the venue; online payment and promo codes stay single-service for now.
create or replace function public.book_appointments(
  p_business_id uuid, p_service_ids uuid[], p_starts_at timestamptz,
  p_staff_id uuid default null, p_notes text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_staff uuid;
  v_profile profiles%rowtype;
  v_client uuid;
  v_group uuid := gen_random_uuid();
  v_first uuid;
  v_id uuid;
  v_svc services%rowtype;
  v_n int := coalesce(cardinality(p_service_ids), 0);
  v_i int := 0;
  v_start timestamptz := p_starts_at;
  v_end timestamptz;
  v_sid uuid;
begin
  if v_uid is null then raise exception 'Please sign in to book'; end if;
  if v_n < 2 or v_n > 5 then raise exception 'Choose between 2 and 5 services'; end if;
  if (select count(distinct x) from unnest(p_service_ids) x) <> v_n then raise exception 'Each service can be chosen once'; end if;
  if not public.business_is_live(p_business_id) then raise exception 'This salon is not taking online bookings'; end if;
  if (select payment_mode from businesses where id = p_business_id) <> 'none' then
    raise exception 'This salon takes online payment, so please book one service at a time';
  end if;

  select s.staff_id into v_staff
    from public.get_available_slots_multi(p_business_id, p_service_ids, (p_starts_at at time zone 'Asia/Kolkata')::date, p_staff_id) s
    where s.slot_start = p_starts_at
    limit 1;
  if v_staff is null then raise exception 'That time is no longer available. Please pick another slot.'; end if;

  select * into v_profile from profiles where id = v_uid;
  insert into clients (business_id, profile_id, full_name, phone, email)
  values (p_business_id, v_uid, coalesce(nullif(v_profile.full_name, ''), split_part(v_profile.email, '@', 1), 'Guest'), v_profile.phone, v_profile.email)
  on conflict (business_id, profile_id) do update
    set phone = coalesce(clients.phone, excluded.phone), email = coalesce(clients.email, excluded.email)
  returning id into v_client;

  foreach v_sid in array p_service_ids loop
    v_i := v_i + 1;
    select * into v_svc from services where id = v_sid and business_id = p_business_id and is_active and online_booking;
    if not found then raise exception 'Service not available'; end if;
    v_end := v_start + make_interval(mins => v_svc.duration_min);
    insert into appointments (business_id, client_id, customer_id, staff_id, service_id, starts_at, ends_at, blocked_until, status, source, price, notes, booking_group_id)
    values (
      p_business_id, v_client, v_uid, v_staff, v_sid, v_start, v_end,
      case when v_i = v_n then v_end + make_interval(mins => v_svc.buffer_min) else v_end end,
      'booked', 'online', v_svc.price, nullif(p_notes, ''), v_group
    ) returning id into v_id;
    if v_first is null then v_first := v_id; end if;
    v_start := v_end;
  end loop;

  return v_first;
exception
  when exclusion_violation then
    raise exception 'That time was just booked by someone else. Please pick another slot.';
end $$;

revoke execute on function public.get_available_slots_multi from public;
grant execute on function public.get_available_slots_multi to anon, authenticated;
revoke execute on function public.book_appointments from public, anon;
grant execute on function public.book_appointments to authenticated;
