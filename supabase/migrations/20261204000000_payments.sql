-- Online payments at booking (Razorpay Orders): pay in full or a deposit to confirm a booking.
-- A new paid booking holds its slot for 15 minutes. Payment is confirmed server-side only.

alter table public.businesses
  add column payment_mode text not null default 'none' check (payment_mode in ('none', 'deposit', 'full')),
  add column deposit_percent int not null default 30 check (deposit_percent between 10 and 100);
grant update (payment_mode, deposit_percent) on public.businesses to authenticated;

alter table public.appointments
  add column payment_status text not null default 'none'
    check (payment_status in ('none', 'pending', 'paid', 'refund_pending', 'refunded', 'failed')),
  add column amount_due_online numeric(10, 2) not null default 0,
  add column amount_paid_online numeric(10, 2) not null default 0,
  add column razorpay_order_id text unique,
  add column razorpay_payment_id text unique,
  add column razorpay_refund_id text,
  add column payment_expires_at timestamptz;
create index appointments_payment_pending_idx on public.appointments (payment_expires_at) where payment_status = 'pending';

-- Owners and customers may edit their own appointments, but never the payment fields.
-- Server-side code (service role) and the security-definer functions below are not affected.
create function public.guard_payment_columns() returns trigger
language plpgsql as $$
begin
  if current_user in ('authenticated', 'anon') and (
    new.payment_status, new.amount_due_online, new.amount_paid_online, new.razorpay_order_id,
    new.razorpay_payment_id, new.razorpay_refund_id, new.payment_expires_at
  ) is distinct from (
    old.payment_status, old.amount_due_online, old.amount_paid_online, old.razorpay_order_id,
    old.razorpay_payment_id, old.razorpay_refund_id, old.payment_expires_at
  ) then
    raise exception 'Payment details can only be changed by the server';
  end if;
  return new;
end $$;
-- Trigger names sort alphabetically; this one must run before the refund trigger below.
create trigger appointments_a_guard_payment before update on public.appointments
  for each row execute function public.guard_payment_columns();

-- Cancelling a paid booking queues a full refund of the online amount (customer cancellations are only allowed
-- 2+ hours ahead, and a salon cancelling always refunds). No-shows are not refunded.
create function public.queue_refund_on_cancel() returns trigger
language plpgsql as $$
begin
  if new.status = 'cancelled' and old.status <> 'cancelled' and old.payment_status = 'paid' then
    new.payment_status := 'refund_pending';
  end if;
  return new;
end $$;
create trigger appointments_b_queue_refund before update of status on public.appointments
  for each row execute function public.queue_refund_on_cancel();

-- Frees slots held by bookings whose payment window has passed. Harmless to call from anywhere.
create function public.release_expired_holds() returns int
language plpgsql security definer set search_path = public as $$
declare v_n int;
begin
  update appointments set status = 'cancelled', payment_status = 'failed'
    where payment_status = 'pending' and payment_expires_at < now() and status <> 'cancelled';
  get diagnostics v_n = row_count;
  return v_n;
end $$;
grant execute on function public.release_expired_holds to anon, authenticated;

-- Books like book_appointment, then puts the booking on a 15-minute payment hold.
create function public.start_paid_booking(
  p_business_id uuid, p_service_id uuid, p_starts_at timestamptz,
  p_staff_id uuid default null, p_notes text default null, p_coupon_code text default null
) returns table (appointment_id uuid, amount_due numeric)
language plpgsql security definer set search_path = public as $$
declare
  b businesses%rowtype;
  v_id uuid;
  v_price numeric;
  v_due numeric;
begin
  perform public.release_expired_holds();
  select * into b from businesses where id = p_business_id;
  if not found or b.payment_mode = 'none' then raise exception 'This salon does not take online payments'; end if;

  v_id := public.book_appointment(p_business_id, p_service_id, p_starts_at, p_staff_id, p_notes, p_coupon_code);
  select price into v_price from appointments where id = v_id;
  v_due := case b.payment_mode when 'full' then v_price else round(v_price * b.deposit_percent / 100.0, 2) end;

  -- Razorpay's minimum charge is ₹1; a fully discounted booking simply needs no payment.
  if v_due < 1 then
    return query select v_id, 0::numeric;
    return;
  end if;
  update appointments set payment_status = 'pending', amount_due_online = v_due, payment_expires_at = now() + interval '15 minutes'
    where id = v_id;
  return query select v_id, v_due;
end $$;
revoke execute on function public.start_paid_booking from public, anon;
grant execute on function public.start_paid_booking to authenticated;

-- Called by the server (checkout confirmation and the Razorpay webhook). Idempotent.
-- Returns: paid | already | late_refund | mismatch | unknown
create function public.mark_payment_paid(p_order_id text, p_payment_id text, p_amount numeric) returns text
language plpgsql security definer set search_path = public as $$
declare a appointments%rowtype;
begin
  select * into a from appointments where razorpay_order_id = p_order_id for update;
  if not found then return 'unknown'; end if;
  if a.payment_status in ('paid', 'refund_pending', 'refunded') and a.razorpay_payment_id = p_payment_id then return 'already'; end if;
  if p_amount <> a.amount_due_online then return 'mismatch'; end if;

  if a.status = 'cancelled' then
    -- Money arrived after the hold expired or the booking was cancelled: keep the record and refund it.
    update appointments set payment_status = 'refund_pending', amount_paid_online = p_amount, razorpay_payment_id = p_payment_id where id = a.id;
    return 'late_refund';
  end if;
  update appointments
    set payment_status = 'paid', amount_paid_online = p_amount, razorpay_payment_id = p_payment_id,
        payment_expires_at = null, paid = (p_amount >= price), payment_method = 'online'
    where id = a.id;
  return 'paid';
end $$;
revoke execute on function public.mark_payment_paid from public, anon, authenticated;
grant execute on function public.mark_payment_paid to service_role;

create function public.mark_refund_done(p_appointment_id uuid, p_refund_id text) returns void
language sql security definer set search_path = public as $$
  update appointments set payment_status = 'refunded', razorpay_refund_id = p_refund_id
    where id = p_appointment_id and payment_status = 'refund_pending';
$$;
revoke execute on function public.mark_refund_done from public, anon, authenticated;
grant execute on function public.mark_refund_done to service_role;
