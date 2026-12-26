-- Demo mode: sample data that is clearly marked and can be removed again without touching real records.
alter table public.services add column is_demo boolean not null default false;
alter table public.staff add column is_demo boolean not null default false;
alter table public.clients add column is_demo boolean not null default false;
alter table public.appointments add column is_demo boolean not null default false;
create index appointments_demo_idx on public.appointments (business_id) where is_demo;

-- Sample bookings must never use up real invoice numbers, which have to run in an unbroken sequence.
create or replace function public.invoice_on_completed() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'completed' and not new.is_demo and (tg_op = 'INSERT' or old.status is distinct from 'completed') then
    perform public.create_invoice(new.id);
  end if;
  return new;
end $$;
