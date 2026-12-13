-- "Request a callback" leads from the For business page. Written by the server only
-- (service role); no policies are defined, so the browser can never read or write it.
create table public.callback_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  salon_name text not null check (char_length(salon_name) between 2 and 120),
  city text not null check (char_length(city) between 2 and 60),
  phone text not null check (phone ~ '^[0-9]{10}$'),
  message text check (char_length(message) <= 500),
  status text not null default 'new' check (status in ('new', 'contacted', 'onboarded', 'not_interested')),
  created_at timestamptz not null default now()
);
create index callback_requests_created_idx on public.callback_requests (created_at desc);
create index callback_requests_phone_idx on public.callback_requests (phone, created_at desc);
alter table public.callback_requests enable row level security;
