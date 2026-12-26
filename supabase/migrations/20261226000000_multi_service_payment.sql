-- Online payment for a visit with several services. One Razorpay order covers the whole visit.
-- The first appointment of the visit (the lead) carries the order and the amount; the others only share the
-- 15 minute hold and follow the lead when it is paid or cancelled.

-- The booking logic, without the pay-at-venue check, for use by book_appointments and start_paid_bookings.
create or replace function public.book_group_internal(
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
revoke execute on function public.book_group_internal from public, anon, authenticated;

create or replace function public.book_appointments(
  p_business_id uuid, p_service_ids uuid[], p_starts_at timestamptz,
  p_staff_id uuid default null, p_notes text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
begin
  if (select payment_mode from businesses where id = p_business_id) <> 'none' then
    raise exception 'This salon takes online payment, so please book through the payment step';
  end if;
  return public.book_group_internal(p_business_id, p_service_ids, p_starts_at, p_staff_id, p_notes);
end $$;

create or replace function public.start_paid_bookings(
  p_business_id uuid, p_service_ids uuid[], p_starts_at timestamptz,
  p_staff_id uuid default null, p_notes text default null
) returns table (appointment_id uuid, amount_due numeric)
language plpgsql security definer set search_path = public as $$
declare
  b businesses%rowtype;
  v_lead uuid;
  v_group uuid;
  v_total numeric;
  v_due numeric;
begin
  perform public.release_expired_holds();
  select * into b from businesses where id = p_business_id;
  if not found or b.payment_mode = 'none' then raise exception 'This salon does not take online payments'; end if;

  v_lead := public.book_group_internal(p_business_id, p_service_ids, p_starts_at, p_staff_id, p_notes);
  select booking_group_id into v_group from appointments where id = v_lead;
  select sum(price) into v_total from appointments where booking_group_id = v_group;
  v_due := case b.payment_mode when 'full' then v_total else round(v_total * b.deposit_percent / 100.0, 2) end;

  if v_due < 1 then
    return query select v_lead, 0::numeric;
    return;
  end if;
  update appointments
    set payment_status = 'pending', payment_expires_at = now() + interval '15 minutes',
        amount_due_online = case when id = v_lead then v_due else 0 end
    where booking_group_id = v_group;
  return query select v_lead, v_due;
end $$;
revoke execute on function public.start_paid_bookings from public, anon;
grant execute on function public.start_paid_bookings to authenticated;

-- Paying the lead confirms the whole visit.
create or replace function public.mark_payment_paid(p_order_id text, p_payment_id text, p_amount numeric) returns text
language plpgsql security definer set search_path = public as $$
declare
  a appointments%rowtype;
  v_total numeric;
begin
  select * into a from appointments where razorpay_order_id = p_order_id for update;
  if not found then return 'unknown'; end if;
  if a.payment_status in ('paid', 'refund_pending', 'refunded') and a.razorpay_payment_id = p_payment_id then return 'already'; end if;
  if p_amount <> a.amount_due_online then return 'mismatch'; end if;

  if a.status = 'cancelled' then
    update appointments set payment_status = 'refund_pending', amount_paid_online = p_amount, razorpay_payment_id = p_payment_id where id = a.id;
    return 'late_refund';
  end if;
  v_total := case when a.booking_group_id is null then a.price
                  else (select sum(price) from appointments where booking_group_id = a.booking_group_id) end;
  update appointments
    set payment_status = 'paid', amount_paid_online = p_amount, razorpay_payment_id = p_payment_id,
        payment_expires_at = null, paid = (p_amount >= v_total), payment_method = 'online'
    where id = a.id;
  if a.booking_group_id is not null then
    update appointments
      set payment_status = 'none', payment_expires_at = null, paid = (p_amount >= v_total), payment_method = 'online'
      where booking_group_id = a.booking_group_id and id <> a.id and payment_status = 'pending';
  end if;
  return 'paid';
end $$;
revoke execute on function public.mark_payment_paid from public, anon, authenticated;
grant execute on function public.mark_payment_paid to service_role;

-- Cancelling the lead of a visit cancels the other services too; the refund of the lead covers the whole visit.
create or replace function public.cancel_group_with_lead() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update appointments set status = 'cancelled'
    where booking_group_id = new.booking_group_id and id <> new.id and status <> 'cancelled';
  return null;
end $$;
create trigger appointments_c_cancel_group after update of status on public.appointments
  for each row
  when (new.status = 'cancelled' and old.status <> 'cancelled' and new.booking_group_id is not null and new.razorpay_order_id is not null)
  execute function public.cancel_group_with_lead();
