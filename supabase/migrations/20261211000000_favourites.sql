-- Customers can save salons they like.
create table public.favourites (
  user_id uuid not null references public.profiles on delete cascade,
  business_id uuid not null references public.businesses on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, business_id)
);
create index favourites_user_idx on public.favourites (user_id, created_at desc);

alter table public.favourites enable row level security;
create policy "read own favourites" on public.favourites for select using (user_id = auth.uid());
create policy "add own favourites" on public.favourites for insert
  with check (user_id = auth.uid() and public.business_visible(business_id));
create policy "remove own favourites" on public.favourites for delete using (user_id = auth.uid());
