-- Daily cash close, expenses and staff commission.

alter table public.staff
  add column commission_percent numeric(5, 2) not null default 0 check (commission_percent between 0 and 100);

-- Money going out: supplies, rent, salary advances and so on.
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses on delete cascade,
  spent_on date not null default ((now() at time zone 'Asia/Kolkata')::date),
  amount numeric(10, 2) not null check (amount > 0 and amount < 10000000),
  category text not null check (category in ('supplies', 'rent', 'utilities', 'salary', 'advance', 'other')),
  paid_from text not null default 'cash' check (paid_from in ('cash', 'other')),
  staff_id uuid references public.staff on delete set null,
  note text check (char_length(note) <= 200),
  created_by uuid references public.profiles on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index expenses_business_date_idx on public.expenses (business_id, spent_on);
alter table public.expenses enable row level security;

create policy "operators read expenses" on public.expenses for select using (public.can_operate(business_id));
-- Salary and advances may only be recorded by the owner or a manager.
create policy "operators add expenses" on public.expenses for insert with check (
  public.can_operate(business_id)
  and (category not in ('salary', 'advance') or public.can_manage(business_id))
  and (staff_id is null or exists (select 1 from public.staff s where s.id = staff_id and s.business_id = expenses.business_id))
);
create policy "managers edit expenses" on public.expenses for update
  using (public.can_manage(business_id)) with check (public.can_manage(business_id));
create policy "operators delete expenses" on public.expenses for delete using (
  public.can_operate(business_id) and (category not in ('salary', 'advance') or public.can_manage(business_id))
);

-- One closing record per salon per day.
create table public.cash_closes (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses on delete cascade,
  close_date date not null,
  cash_sales numeric(10, 2) not null default 0,
  cash_expenses numeric(10, 2) not null default 0,
  expected_cash numeric(10, 2) not null default 0,
  counted_cash numeric(10, 2) not null check (counted_cash >= 0 and counted_cash < 10000000),
  difference numeric(10, 2) not null default 0,
  note text check (char_length(note) <= 300),
  closed_by uuid references public.profiles on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  unique (business_id, close_date)
);
alter table public.cash_closes enable row level security;
create policy "operators read cash closes" on public.cash_closes for select using (public.can_operate(business_id));
create policy "operators close the day" on public.cash_closes for insert with check (public.can_operate(business_id));
-- A wrong close can be reopened (deleted) by a manager or the owner, then closed again.
create policy "managers reopen the day" on public.cash_closes for delete using (public.can_manage(business_id));

create trigger audit_expenses after insert or update or delete on public.expenses for each row execute function public.audit_row();
create trigger audit_cash_closes after insert or update or delete on public.cash_closes for each row execute function public.audit_row();
