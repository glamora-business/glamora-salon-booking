-- Products and stock: track what the salon has, record purchases and usage, warn when stock runs low.

create table public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  unit text not null default 'pcs' check (char_length(unit) between 1 and 12),
  quantity numeric(10, 2) not null default 0 check (quantity >= 0),
  low_stock_at numeric(10, 2) not null default 0 check (low_stock_at >= 0),
  cost_price numeric(10, 2) check (cost_price is null or cost_price >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index inventory_items_name_idx on public.inventory_items (business_id, lower(name));
alter table public.inventory_items enable row level security;

-- Stock may only change through adjust_stock(), so every change leaves a record.
revoke insert, update on public.inventory_items from anon, authenticated;
grant insert (business_id, name, unit, low_stock_at, cost_price) on public.inventory_items to authenticated;
grant update (name, unit, low_stock_at, cost_price, is_active) on public.inventory_items to authenticated;

create policy "operators read items" on public.inventory_items for select using (public.can_operate(business_id));
create policy "managers add items" on public.inventory_items for insert with check (public.can_manage(business_id));
create policy "managers edit items" on public.inventory_items for update
  using (public.can_manage(business_id)) with check (public.can_manage(business_id));

create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses on delete cascade,
  item_id uuid not null references public.inventory_items on delete cascade,
  change numeric(10, 2) not null check (change <> 0),
  quantity_after numeric(10, 2) not null,
  reason text not null check (reason in ('purchase', 'used', 'damaged', 'adjustment')),
  note text check (char_length(note) <= 200),
  created_by uuid references public.profiles on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index stock_movements_item_idx on public.stock_movements (item_id, created_at desc);
alter table public.stock_movements enable row level security;
revoke insert, update, delete on public.stock_movements from anon, authenticated;
create policy "operators read stock movements" on public.stock_movements for select using (public.can_operate(business_id));

-- Changes stock by a signed amount, refuses to go below zero, logs the movement and warns the owner
-- when an item first drops to its low-stock level.
create function public.adjust_stock(p_item uuid, p_change numeric, p_reason text, p_note text default null) returns numeric
language plpgsql security definer set search_path = public as $$
declare
  v_item inventory_items%rowtype;
  v_after numeric;
  v_owner uuid;
begin
  if p_reason not in ('purchase', 'used', 'damaged', 'adjustment') then raise exception 'Unknown reason'; end if;
  if p_change is null or p_change = 0 or abs(p_change) >= 10000000 then raise exception 'Enter an amount'; end if;
  select * into v_item from inventory_items where id = p_item for update;
  if not found or not public.can_operate(v_item.business_id) then raise exception 'Product not found'; end if;
  if p_reason = 'adjustment' and not public.can_manage(v_item.business_id) then raise exception 'Only the owner or a manager can correct a count'; end if;
  v_after := v_item.quantity + p_change;
  if v_after < 0 then raise exception 'Not enough stock: % % left', v_item.quantity, v_item.unit; end if;

  update inventory_items set quantity = v_after where id = p_item;
  insert into stock_movements (business_id, item_id, change, quantity_after, reason, note)
    values (v_item.business_id, p_item, p_change, v_after, p_reason, nullif(trim(p_note), ''));

  if v_item.low_stock_at > 0 and v_after <= v_item.low_stock_at and v_item.quantity > v_item.low_stock_at then
    select owner_id into v_owner from businesses where id = v_item.business_id;
    perform public.notify(v_owner, 'low_stock', 'Running low: ' || v_item.name,
      v_after || ' ' || v_item.unit || ' left (alert at ' || v_item.low_stock_at || ').', '/business/inventory');
  end if;
  return v_after;
end $$;
revoke execute on function public.adjust_stock from public, anon;
grant execute on function public.adjust_stock to authenticated;

create trigger audit_inventory_items after insert or update or delete on public.inventory_items for each row execute function public.audit_row();
