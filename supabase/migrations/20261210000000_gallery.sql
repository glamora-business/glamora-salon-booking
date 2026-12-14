-- Salon photo gallery. Files live in the existing public business-media bucket, in the
-- business's own folder (business-media/<business id>/gallery/...), which its storage
-- policies already restrict to the owner.

create table public.business_photos (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses on delete cascade,
  url text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index business_photos_business_idx on public.business_photos (business_id, sort_order);

alter table public.business_photos enable row level security;
create policy "read photos" on public.business_photos for select using (public.business_visible(business_id));
create policy "owner writes photos" on public.business_photos for all
  using (public.owns_business(business_id)) with check (public.owns_business(business_id));

-- At most 12 photos per salon, and new photos go to the end.
create function public.business_photos_before_insert() returns trigger language plpgsql as $$
begin
  if (select count(*) from business_photos where business_id = new.business_id) >= 12 then
    raise exception 'You can add up to 12 photos.';
  end if;
  new.sort_order := coalesce((select max(sort_order) + 1 from business_photos where business_id = new.business_id), 0);
  return new;
end $$;
create trigger business_photos_limit before insert on public.business_photos
  for each row execute function public.business_photos_before_insert();
