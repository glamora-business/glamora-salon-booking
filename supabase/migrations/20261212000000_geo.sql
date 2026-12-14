-- Salon coordinates, used for the map on the salon page and "near me" sorting in search.

alter table public.businesses
  add column latitude numeric(9, 6) check (latitude between -90 and 90),
  add column longitude numeric(9, 6) check (longitude between -180 and 180),
  add constraint businesses_coords_together check ((latitude is null) = (longitude is null));

-- Owners set the location from Business settings.
grant insert (latitude, longitude) on public.businesses to authenticated;
grant update (latitude, longitude) on public.businesses to authenticated;

-- Coordinates for a list of live salons (search results). Customer locations never reach the database:
-- the distance is computed in the app from the visitor's coordinates, which stay in their browser/URL.
create function public.business_coords(p_ids uuid[])
returns table (id uuid, latitude numeric, longitude numeric)
language sql stable security definer set search_path = public as $$
  select b.id, b.latitude, b.longitude
  from businesses b
  where b.id = any(p_ids) and b.latitude is not null and b.longitude is not null and public.business_is_live(b.id);
$$;
grant execute on function public.business_coords to anon, authenticated;
