-- Review photos (up to 3, uploaded by the customer) and one public reply per review from the salon.

alter table public.reviews
  add column photos text[] not null default '{}' check (cardinality(photos) <= 3),
  add column owner_reply text check (char_length(owner_reply) <= 1000),
  add column owner_replied_at timestamptz;

-- Lock down who can write which column. Customers set the review itself when they create it;
-- only the salon can write a reply, and nobody can edit rating, comment or photos afterwards.
revoke insert, update on public.reviews from anon, authenticated;
grant insert (business_id, appointment_id, customer_id, rating, comment, photos) on public.reviews to authenticated;
grant update (owner_reply, owner_replied_at) on public.reviews to authenticated;

create policy "owner replies to reviews" on public.reviews for update
  using (public.owns_business(business_id)) with check (public.owns_business(business_id));

-- Stamp the reply time on the server.
create function public.reviews_stamp_reply() returns trigger language plpgsql as $$
begin
  if new.owner_reply is distinct from old.owner_reply then
    new.owner_reply := nullif(btrim(new.owner_reply), '');
    new.owner_replied_at := case when new.owner_reply is null then null else now() end;
  end if;
  return new;
end $$;
create trigger reviews_stamp_reply_trg before update of owner_reply on public.reviews
  for each row execute function public.reviews_stamp_reply();

-- Tell the customer when the salon replies (first reply, or an edited one).
create function public.notify_review_reply() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_biz text; v_slug text;
begin
  if new.owner_reply is null or new.owner_reply is not distinct from old.owner_reply then return new; end if;
  select name, slug into v_biz, v_slug from businesses where id = new.business_id;
  perform public.notify(new.customer_id, 'review_reply', coalesce(v_biz, 'The salon') || ' replied to your review',
    left(new.owner_reply, 140), '/s/' || v_slug || '#reviews');
  return new;
end $$;
create trigger reviews_notify_reply after update of owner_reply on public.reviews
  for each row execute function public.notify_review_reply();

-- Photos: public bucket, each customer writes only inside their own folder (review-photos/<user id>/...).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('review-photos', 'review-photos', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

create policy "own review photo read" on storage.objects for select to authenticated
  using (bucket_id = 'review-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own review photo upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'review-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own review photo delete" on storage.objects for delete to authenticated
  using (bucket_id = 'review-photos' and (storage.foldername(name))[1] = auth.uid()::text);
