-- GST-ready invoices and receipts for completed bookings.
-- Prices are tax-inclusive. A salon with a GSTIN gets tax invoices with a CGST/SGST split;
-- a salon without one gets a plain receipt.

alter table public.businesses
  add column legal_name text,
  add column gstin text check (gstin is null or gstin ~ '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$'),
  add column gst_rate numeric(4, 2) not null default 18 check (gst_rate between 0 and 28);

grant update (legal_name, gstin, gst_rate) on public.businesses to authenticated;

-- One counter per salon per financial year keeps invoice numbers sequential and gap-free.
create table public.invoice_counters (
  business_id uuid not null references public.businesses on delete cascade,
  fy text not null,
  last_number int not null default 0,
  primary key (business_id, fy)
);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses on delete cascade,
  appointment_id uuid not null unique references public.appointments on delete cascade,
  fy text not null,
  number int not null,
  invoice_no text not null,
  issued_at timestamptz not null default now(),
  is_tax_invoice boolean not null,
  supplier_name text not null,
  supplier_gstin text,
  supplier_address text,
  customer_name text not null,
  customer_phone text,
  description text not null,
  gross numeric(10, 2) not null,      -- list price of the service
  discount numeric(10, 2) not null,   -- promo discount
  taxable numeric(10, 2) not null,    -- value before tax
  tax_rate numeric(4, 2) not null,
  cgst numeric(10, 2) not null,
  sgst numeric(10, 2) not null,
  total numeric(10, 2) not null,      -- amount payable, tax included
  unique (business_id, fy, number)
);
create index invoices_business_idx on public.invoices (business_id, issued_at desc);

alter table public.invoice_counters enable row level security;
alter table public.invoices enable row level security;
revoke all on public.invoice_counters from anon, authenticated;
revoke all on public.invoices from anon, authenticated;
grant select on public.invoices to authenticated;

create policy "owner reads invoices" on public.invoices for select using (public.owns_business(business_id));
create policy "customer reads own invoices" on public.invoices for select
  using (exists (select 1 from public.appointments a where a.id = appointment_id and a.customer_id = auth.uid()));

-- Creates the invoice for a completed appointment (idempotent). Internal: called by the trigger and issue_invoice().
create function public.create_invoice(p_appointment_id uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  a appointments%rowtype;
  b businesses%rowtype;
  v_id uuid;
  v_fy text;
  v_n int;
  v_ist timestamp := now() at time zone 'Asia/Kolkata';
  v_total numeric;
  v_taxable numeric;
  v_tax numeric;
  v_cgst numeric;
  v_tax_inv boolean;
begin
  select id into v_id from invoices where appointment_id = p_appointment_id;
  if found then return v_id; end if;

  select * into a from appointments where id = p_appointment_id;
  if not found or a.status <> 'completed' then raise exception 'Only completed appointments can be invoiced'; end if;
  select * into b from businesses where id = a.business_id;

  v_fy := case when extract(month from v_ist) >= 4
    then extract(year from v_ist)::int || '-' || lpad(((extract(year from v_ist)::int + 1) % 100)::text, 2, '0')
    else (extract(year from v_ist)::int - 1) || '-' || lpad((extract(year from v_ist)::int % 100)::text, 2, '0') end;

  -- The row lock on the counter serialises concurrent invoices for the same salon, so numbers never repeat or skip.
  insert into invoice_counters (business_id, fy, last_number) values (b.id, v_fy, 0) on conflict do nothing;
  update invoice_counters set last_number = last_number + 1 where business_id = b.id and fy = v_fy returning last_number into v_n;

  v_total := a.price;
  v_tax_inv := b.gstin is not null;
  if v_tax_inv then
    v_taxable := round(v_total / (1 + b.gst_rate / 100), 2);
    v_tax := v_total - v_taxable;
    v_cgst := round(v_tax / 2, 2);
  else
    v_taxable := v_total; v_tax := 0; v_cgst := 0;
  end if;

  insert into invoices (business_id, appointment_id, fy, number, invoice_no, is_tax_invoice, supplier_name, supplier_gstin,
    supplier_address, customer_name, customer_phone, description, gross, discount, taxable, tax_rate, cgst, sgst, total)
  values (b.id, a.id, v_fy, v_n, 'INV/' || v_fy || '/' || lpad(v_n::text, 5, '0'), v_tax_inv,
    coalesce(nullif(b.legal_name, ''), b.name), b.gstin,
    nullif(concat_ws(', ', b.address, b.area, b.city || coalesce(' ' || b.pincode, '')), ''),
    (select full_name from clients where id = a.client_id), (select phone from clients where id = a.client_id),
    (select name from services where id = a.service_id),
    a.price + a.discount, a.discount, v_taxable, case when v_tax_inv then b.gst_rate else 0 end, v_cgst, v_tax - v_cgst, v_total)
  returning id into v_id;
  return v_id;
end $$;
revoke execute on function public.create_invoice from public, anon, authenticated;

-- For appointments completed before invoicing existed, or when the trigger was not involved.
create function public.issue_invoice(p_appointment_id uuid) returns uuid
language plpgsql security definer set search_path = public as $$
begin
  if not exists (
    select 1 from appointments a where a.id = p_appointment_id and (a.customer_id = auth.uid() or public.owns_business(a.business_id))
  ) then raise exception 'Appointment not found'; end if;
  return public.create_invoice(p_appointment_id);
end $$;
revoke execute on function public.issue_invoice from public, anon;
grant execute on function public.issue_invoice to authenticated;

create function public.invoice_on_completed() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'completed' and (tg_op = 'INSERT' or old.status is distinct from 'completed') then
    perform public.create_invoice(new.id);
  end if;
  return new;
end $$;
create trigger appointments_invoice after insert or update of status on public.appointments
  for each row execute function public.invoice_on_completed();
