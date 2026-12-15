-- Messages sent from the public Contact page. Written by the server only (service role);
-- no policies are defined, so the browser can never read or write the table.
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  contact text not null check (char_length(contact) between 5 and 120),
  role text not null default 'customer' check (role in ('customer', 'owner', 'other')),
  message text not null check (char_length(message) between 10 and 1000),
  status text not null default 'new' check (status in ('new', 'replied', 'closed')),
  created_at timestamptz not null default now()
);
create index contact_messages_created_idx on public.contact_messages (created_at desc);
create index contact_messages_contact_idx on public.contact_messages (contact, created_at desc);
alter table public.contact_messages enable row level security;
