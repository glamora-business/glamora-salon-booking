-- Quick tags on clients (VIP, allergy and so on), so important facts are not buried in free-text notes.
alter table public.clients
  add column tags text[] not null default '{}'
    check (tags <@ array['vip', 'allergy', 'sensitive_skin', 'patch_test', 'prefers_quiet']::text[]);
create index clients_tags_idx on public.clients using gin (tags);
