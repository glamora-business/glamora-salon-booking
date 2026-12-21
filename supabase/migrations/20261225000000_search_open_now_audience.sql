-- "Open now" and "who is it for" filters on search.
--   * Salons say who they serve: everyone (default), women or men. A salon for everyone matches every filter.
--   * "Open now" is derived from team working hours and time off in IST; nothing new for owners to maintain.

alter table public.businesses
  add column audience text not null default 'everyone' check (audience in ('everyone', 'women', 'men'));

grant insert (audience) on public.businesses to authenticated;
grant update (audience) on public.businesses to authenticated;

-- Facts for a list of live salons (search results): who they serve, and whether someone is working right now.
create function public.search_facts(p_ids uuid[])
returns table (id uuid, audience text, open_now boolean)
language sql stable security definer set search_path = public as $$
  select b.id, b.audience,
    exists (
      select 1
      from staff_hours h
      join staff s on s.id = h.staff_id and s.is_active
      where h.business_id = b.id
        and h.weekday = extract(dow from (now() at time zone 'Asia/Kolkata'))
        and (now() at time zone 'Asia/Kolkata')::time >= h.start_time
        and (now() at time zone 'Asia/Kolkata')::time < h.end_time
        and not exists (select 1 from time_off t where t.staff_id = s.id and t.starts_at <= now() and t.ends_at > now())
    ) as open_now
  from businesses b
  where b.id = any(p_ids) and public.business_is_live(b.id);
$$;
grant execute on function public.search_facts to anon, authenticated;
