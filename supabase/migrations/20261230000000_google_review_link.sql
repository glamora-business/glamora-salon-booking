-- A salon's Google review page, shown as a "Review us on Google" link on the salon page.
alter table public.businesses
  add column if not exists google_review_url text
    check (google_review_url is null or (char_length(google_review_url) <= 500 and google_review_url ~ '^https://'));

grant insert (google_review_url) on public.businesses to authenticated;
grant update (google_review_url) on public.businesses to authenticated;
