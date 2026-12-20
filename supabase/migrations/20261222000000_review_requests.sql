-- Ask customers for a review after a completed visit (one email per visit, sent by the daily reminders job).
alter table public.appointments add column review_requested_at timestamptz;
alter table public.businesses add column review_requests boolean not null default true;
grant update (review_requests) on public.businesses to authenticated;
-- Lets the daily job find visits that still need a request without scanning the whole table.
create index appointments_review_request_idx on public.appointments (ends_at)
  where status = 'completed' and review_requested_at is null and customer_id is not null;
