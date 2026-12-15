-- Weekly summary email for salon owners: opt-out flag and a marker that makes the scheduled job safe to re-run.
alter table public.businesses
  add column weekly_summary boolean not null default true,
  -- Monday (IST date) of the week the last summary was sent for.
  add column weekly_summary_sent_for date;

-- Owners may switch the email on or off; the sent marker is written by the server only.
grant update (weekly_summary) on public.businesses to authenticated;
