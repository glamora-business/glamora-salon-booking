-- WhatsApp booking confirmations and reminders (WhatsApp Business Cloud API).
-- Customers must opt in. Every attempt is logged so delivery can be checked and failures retried by hand.

alter table public.profiles
  add column whatsapp_opt_in boolean not null default false,
  add column whatsapp_opt_in_at timestamptz;

-- Stamp the opt-in time on the server so the consent record cannot be backdated by the client.
create function public.stamp_whatsapp_opt_in() returns trigger language plpgsql as $$
begin
  if new.whatsapp_opt_in and (tg_op = 'INSERT' or not old.whatsapp_opt_in) then
    new.whatsapp_opt_in_at := now();
  elsif not new.whatsapp_opt_in then
    new.whatsapp_opt_in_at := null;
  end if;
  return new;
end $$;
create trigger profiles_stamp_whatsapp_opt_in before insert or update of whatsapp_opt_in on public.profiles
  for each row execute function public.stamp_whatsapp_opt_in();

create table public.message_log (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid references public.appointments(id) on delete cascade,
  channel text not null check (channel in ('whatsapp')),
  kind text not null check (kind in ('confirmation', 'reminder')),
  to_phone text not null,
  status text not null check (status in ('sent', 'delivered', 'read', 'failed', 'skipped')),
  provider_message_id text unique,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index message_log_appointment_idx on public.message_log (appointment_id, kind);

-- Server only: no policies, so clients and salon owners cannot read phone numbers from here.
alter table public.message_log enable row level security;
revoke all on public.message_log from anon, authenticated;
