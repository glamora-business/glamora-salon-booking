-- In-app notifications. Rows are created only by database triggers (security definer);
-- users can read their own and mark them as read, nothing else.

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  type text not null,
  title text not null,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_created_idx on public.notifications (user_id, created_at desc);
create index notifications_user_unread_idx on public.notifications (user_id) where read_at is null;

alter table public.notifications enable row level security;

create policy "read own notifications" on public.notifications for select
  using (user_id = auth.uid());
create policy "mark own notifications read" on public.notifications for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Clients may only read their rows and set read_at; inserts and deletes come from triggers / the server.
revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

-- Live updates for the header bell (Supabase Realtime). Skipped where the publication does not exist.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------
create function public.notify(p_user uuid, p_type text, p_title text, p_body text, p_link text) returns void
language sql security definer set search_path = public as $$
  insert into notifications (user_id, type, title, body, link)
  select p_user, p_type, p_title, p_body, p_link
  where p_user is not null and exists (select 1 from profiles where id = p_user);
$$;
revoke execute on function public.notify from public, anon, authenticated;

create function public.notify_appointment_created() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_owner uuid;
  v_biz text;
  v_service text;
  v_client text;
  v_when text := to_char(new.starts_at at time zone 'Asia/Kolkata', 'DD Mon, HH12:MI AM');
begin
  -- Back-dated entries (imports, demo data) are history, not news.
  if new.starts_at < now() then return new; end if;

  select b.owner_id, b.name into v_owner, v_biz from businesses b where b.id = new.business_id;
  select s.name into v_service from services s where s.id = new.service_id;
  select c.full_name into v_client from clients c where c.id = new.client_id;

  -- Walk-in and phone bookings are entered by the salon itself, so only online bookings notify the owner.
  if new.source = 'online' then
    perform public.notify(v_owner, 'booking_created', 'New booking',
      coalesce(v_client, 'A customer') || ' booked ' || coalesce(v_service, 'a service') || ' on ' || v_when || '.',
      '/business/calendar');
  end if;
  perform public.notify(new.customer_id, 'booking_created', 'Booking received',
    'Your ' || coalesce(v_service, 'appointment') || ' at ' || coalesce(v_biz, 'the salon') || ' is booked for ' || v_when || '.',
    '/account');
  return new;
end $$;

create trigger appointments_notify_created after insert on public.appointments
  for each row execute function public.notify_appointment_created();

create function public.notify_appointment_status() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_owner uuid;
  v_biz text;
  v_service text;
  v_client text;
  v_actor uuid := auth.uid();
  v_when text := to_char(new.starts_at at time zone 'Asia/Kolkata', 'DD Mon, HH12:MI AM');
  v_label text;
begin
  if new.status is not distinct from old.status then return new; end if;
  if new.status not in ('confirmed', 'cancelled', 'completed', 'no_show') then return new; end if;

  select b.owner_id, b.name into v_owner, v_biz from businesses b where b.id = new.business_id;
  select s.name into v_service from services s where s.id = new.service_id;
  select c.full_name into v_client from clients c where c.id = new.client_id;
  v_label := case new.status when 'confirmed' then 'confirmed' when 'cancelled' then 'cancelled'
                             when 'completed' then 'marked as completed' else 'marked as a no-show' end;

  -- Tell the customer unless they made the change themselves.
  if new.customer_id is distinct from v_actor then
    perform public.notify(new.customer_id, 'booking_' || new.status, 'Booking ' || v_label,
      'Your ' || coalesce(v_service, 'appointment') || ' at ' || coalesce(v_biz, 'the salon') || ' on ' || v_when || ' was ' || v_label || '.',
      '/account');
  end if;
  -- Tell the owner about cancellations the owner did not make.
  if new.status = 'cancelled' and v_owner is distinct from v_actor then
    perform public.notify(v_owner, 'booking_cancelled', 'Booking cancelled',
      coalesce(v_client, 'A customer') || ' cancelled ' || coalesce(v_service, 'an appointment') || ' on ' || v_when || '.',
      '/business/calendar');
  end if;
  return new;
end $$;

create trigger appointments_notify_status after update of status on public.appointments
  for each row execute function public.notify_appointment_status();

create function public.notify_review_created() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_owner uuid;
begin
  if new.created_at < now() - interval '1 hour' then return new; end if; -- back-dated review
  select owner_id into v_owner from businesses where id = new.business_id;
  perform public.notify(v_owner, 'review_created', 'New review: ' || new.rating || ' of 5',
    coalesce(nullif(left(new.comment, 140), ''), 'A customer left a rating.'), '/business/reports');
  return new;
end $$;

create trigger reviews_notify_created after insert on public.reviews
  for each row execute function public.notify_review_created();
