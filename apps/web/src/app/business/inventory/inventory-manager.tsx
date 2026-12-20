"use client";

import { formatDateTime, stockLevel } from "@app/core";
import { Package, Plus } from "lucide-react";
import { useActionState, useState, useTransition } from "react";
import { Alert, Badge, Button, Card, EmptyState, Field, Input, Select } from "@/components/ui";
import { useSuccessToast } from "@/components/toast";
import { addItem, changeStock, setItemActive } from "./actions";

export type Item = { id: string; name: string; unit: string; quantity: number | string; low_stock_at: number | string; is_active: boolean };
export type Movement = { id: string; item_id: string; change: number | string; quantity_after: number | string; reason: string; note: string | null; created_at: string };

const REASON_LABEL: Record<string, string> = { purchase: "Bought", used: "Used", damaged: "Damaged", adjustment: "Count corrected" };
const qty = (v: number | string) => String(Number(v));

export function InventoryManager({ items, movements, attention, canManage }: { items: Item[]; movements: Movement[]; attention: number; canManage: boolean }) {
  const [adding, setAdding] = useState(false);
  const [, start] = useTransition();
  const name = (id: string) => items.find((i) => i.id === id)?.name ?? "Product";

  return (
    <div className="space-y-6">
      {attention > 0 && <Alert tone="amber">{attention} product{attention === 1 ? " is" : "s are"} low or out of stock.</Alert>}

      {canManage && (
        <div>
          <Button onClick={() => setAdding((v) => !v)}>
            <Plus className="h-4 w-4" /> {adding ? "Close" : "Add product"}
          </Button>
          {adding && <NewItemForm onDone={() => setAdding(false)} />}
        </div>
      )}

      {items.length === 0 ? (
        <EmptyState
          icon={<Package />}
          title="No products yet"
          description={canManage ? "Add shampoo, colour, wax or anything you want to keep count of. You will get an alert before it runs out." : "Ask the owner or a manager to add products."}
          action={canManage && !adding ? <Button onClick={() => setAdding(true)}><Plus className="h-4 w-4" /> Add your first product</Button> : undefined}
        />
      ) : (
        <ul className="space-y-3">
          {items.map((i) => (
            <li key={i.id}>
              <ItemCard item={i} canManage={canManage} onToggle={() => start(() => setItemActive(i.id, !i.is_active))} />
            </li>
          ))}
        </ul>
      )}

      {movements.length > 0 && (
        <Card className="p-4 sm:p-6">
          <h2 className="text-lg font-semibold">Recent stock changes</h2>
          <ul className="mt-3 divide-y divide-neutral-200 text-sm">
            {movements.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>
                  <b>{name(m.item_id)}</b> · {REASON_LABEL[m.reason] ?? m.reason}
                  {m.note ? ` · ${m.note}` : ""}
                </span>
                <span className="text-neutral-500">
                  {Number(m.change) > 0 ? "+" : ""}
                  {qty(m.change)} (now {qty(m.quantity_after)}) · {formatDateTime(m.created_at)}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

function ItemCard({ item, canManage, onToggle }: { item: Item; canManage: boolean; onToggle: () => void }) {
  const [state, action, pending] = useActionState(changeStock, undefined);
  useSuccessToast(state, "Stock updated.");
  const level = stockLevel(item.quantity, item.low_stock_at);
  return (
    <Card className={`p-4 ${item.is_active ? "" : "opacity-60"}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-semibold">{item.name}</p>
          <p className="text-sm text-neutral-600">
            {qty(item.quantity)} {item.unit} in stock
            {Number(item.low_stock_at) > 0 ? ` · alert at ${qty(item.low_stock_at)}` : ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {level === "out" && <Badge tone="red">Out of stock</Badge>}
          {level === "low" && <Badge tone="amber">Running low</Badge>}
          {level === "ok" && <Badge tone="green">In stock</Badge>}
          {canManage && (
            <button type="button" onClick={onToggle} className="text-xs font-medium text-neutral-500 hover:text-neutral-900">
              {item.is_active ? "Archive" : "Restore"}
            </button>
          )}
        </div>
      </div>
      {item.is_active && (
        <form action={action} className="mt-3 grid gap-2 sm:grid-cols-[1fr_7rem_1fr_auto]">
          <input type="hidden" name="item_id" value={item.id} />
          <Select name="reason" defaultValue="used" aria-label="What happened">
            <option value="used">Used</option>
            <option value="purchase">Bought</option>
            <option value="damaged">Damaged or expired</option>
            {canManage && <option value="adjustment">Correct the count to…</option>}
          </Select>
          <Input name="amount" type="number" inputMode="decimal" min="0" step="0.01" required placeholder="Amount" aria-label="Amount" />
          <Input name="note" maxLength={200} placeholder="Note (optional)" aria-label="Note" />
          <Button disabled={pending} variant="outline">{pending ? "Saving…" : "Update"}</Button>
          {state?.error && <div className="sm:col-span-4"><Alert>{state.error}</Alert></div>}
        </form>
      )}
    </Card>
  );
}

function NewItemForm({ onDone }: { onDone: () => void }) {
  const [state, action, pending] = useActionState(async (prev: Awaited<ReturnType<typeof addItem>>, form: FormData) => {
    const res = await addItem(prev, form);
    if (res?.ok) onDone();
    return res;
  }, undefined);
  useSuccessToast(state, "Product added.");
  return (
    <Card className="mt-3 p-4 sm:p-6">
      <form action={action} className="grid gap-3 sm:grid-cols-2">
        <Field label="Product name">
          <Input name="name" required minLength={2} maxLength={80} placeholder="e.g. Hair colour, shade 4" />
        </Field>
        <Field label="Unit" hint="pcs, ml, kg, bottles">
          <Input name="unit" maxLength={12} defaultValue="pcs" />
        </Field>
        <Field label="Stock you have now">
          <Input name="quantity" type="number" inputMode="decimal" min="0" step="0.01" defaultValue="0" />
        </Field>
        <Field label="Alert me at or below" hint="Leave 0 for no alert.">
          <Input name="low_stock_at" type="number" inputMode="decimal" min="0" step="0.01" defaultValue="0" />
        </Field>
        {state?.error && <div className="sm:col-span-2"><Alert>{state.error}</Alert></div>}
        <div className="sm:col-span-2">
          <Button disabled={pending}>{pending ? "Adding…" : "Add product"}</Button>
        </div>
      </form>
    </Card>
  );
}
