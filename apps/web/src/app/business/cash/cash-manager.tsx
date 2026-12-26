"use client";

import { addDays, cashDifference, formatDay, formatINR, type DaySummary } from "@app/core";
import { ChevronLeft, ChevronRight, Lock, Trash2 } from "lucide-react";
import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { Alert, Badge, Button, Card, Field, IconButton, Input, Select } from "@/components/ui";
import { useSuccessToast } from "@/components/toast";
import { addExpense, closeDay, deleteExpense, reopenDay } from "./actions";

export type ExpenseRow = { id: string; amount: number | string; category: string; paid_from: string; note: string | null; staff_id: string | null };
export type CloseRow = { id: string; expected_cash: number | string; counted_cash: number | string; difference: number | string; note: string | null };

const CATEGORIES: [string, string][] = [
  ["supplies", "Supplies"],
  ["rent", "Rent"],
  ["utilities", "Electricity, water, internet"],
  ["salary", "Salary"],
  ["advance", "Staff advance"],
  ["other", "Other"],
];

export function CashManager({ date, today, summary, expenses, close, staff, canManage }: { date: string; today: string; summary: DaySummary; expenses: ExpenseRow[]; close: CloseRow | null; staff: { id: string; name: string }[]; canManage: boolean }) {
  const [expState, expAction, expPending] = useActionState(addExpense, undefined);
  const [closeState, closeAction, closePending] = useActionState(closeDay, undefined);
  useSuccessToast(expState, "Expense saved.");
  useSuccessToast(closeState, "Day closed.");
  const [category, setCategory] = useState("supplies");
  const [counted, setCounted] = useState("");
  const [, start] = useTransition();
  const label = (c: string) => CATEGORIES.find(([k]) => k === c)?.[1] ?? c;
  const diff = counted.trim() === "" ? null : cashDifference(counted, summary.expectedCash);
  const categories = canManage ? CATEGORIES : CATEGORIES.filter(([k]) => k !== "salary" && k !== "advance");

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Link href={`/business/cash?date=${addDays(date, -1)}`} aria-label="Previous day" className="grid h-10 w-10 place-items-center rounded-full ring-1 ring-neutral-300 hover:bg-neutral-100">
          <ChevronLeft className="h-4 w-4" />
        </Link>
        <p className="min-w-40 text-center text-sm font-semibold">{formatDay(date, { weekday: "long", day: "numeric", month: "long" })}</p>
        {date < today ? (
          <Link href={`/business/cash?date=${addDays(date, 1)}`} aria-label="Next day" className="grid h-10 w-10 place-items-center rounded-full ring-1 ring-neutral-300 hover:bg-neutral-100">
            <ChevronRight className="h-4 w-4" />
          </Link>
        ) : (
          <span className="grid h-10 w-10 place-items-center rounded-full text-neutral-300 ring-1 ring-neutral-200"><ChevronRight className="h-4 w-4" /></span>
        )}
        {date !== today && <Link href="/business/cash" className="ml-1 text-sm font-medium text-brand-700 hover:underline">Today</Link>}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Collected" value={formatINR(summary.totalCollected)} />
        <Stat label="Cash" value={formatINR(summary.byMethod.cash)} />
        <Stat label="UPI" value={formatINR(summary.byMethod.upi)} />
        <Stat label="Card" value={formatINR(summary.byMethod.card)} />
      </div>
      {(summary.byMethod.other > 0 || summary.uncollected > 0) && (
        <p className="text-sm text-neutral-600">
          {summary.byMethod.other > 0 && <>Other methods: {formatINR(summary.byMethod.other)}. </>}
          {summary.uncollected > 0 && <>Completed but not marked as paid: {formatINR(summary.uncollected)}.</>}
        </p>
      )}

      <Card className="p-4 sm:p-6">
        <h2 className="text-lg font-semibold">Expenses</h2>
        {expenses.length === 0 ? (
          <p className="mt-2 text-sm text-neutral-500">No expenses recorded for this day. Add shop supplies, tea or any cash you paid out below so your closing count matches.</p>
        ) : (
          <ul className="mt-3 divide-y divide-neutral-200 rounded-xl ring-1 ring-neutral-200">
            {expenses.map((e) => (
              <li key={e.id} className="flex items-center gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">
                    {label(e.category)}
                    {e.staff_id ? ` · ${staff.find((s) => s.id === e.staff_id)?.name ?? ""}` : ""}
                  </p>
                  <p className="truncate text-xs text-neutral-500">
                    {e.paid_from === "cash" ? "From the cash drawer" : "Paid another way"}
                    {e.note ? ` · ${e.note}` : ""}
                  </p>
                </div>
                <p className="text-sm font-semibold">{formatINR(Number(e.amount))}</p>
                {!close && (canManage || (e.category !== "salary" && e.category !== "advance")) && (
                  <IconButton label="Delete expense" onClick={() => confirm("Delete this expense?") && start(() => deleteExpense(e.id))}>
                    <Trash2 className="h-4 w-4" />
                  </IconButton>
                )}
              </li>
            ))}
          </ul>
        )}

        {!close && (
          <form action={expAction} className="mt-4 grid gap-3 sm:grid-cols-2">
            <input type="hidden" name="date" value={date} />
            <Field label="Category">
              <Select name="category" value={category} onChange={(e) => setCategory(e.target.value)}>
                {categories.map(([k, l]) => (
                  <option key={k} value={k}>{l}</option>
                ))}
              </Select>
            </Field>
            <Field label="Amount (₹)">
              <Input name="amount" type="number" inputMode="decimal" min="1" step="0.01" required />
            </Field>
            {(category === "advance" || category === "salary") && (
              <Field label="Team member">
                <Select name="staff_id" defaultValue="" required={category === "advance"}>
                  <option value="">Choose…</option>
                  {staff.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </Select>
              </Field>
            )}
            <Field label="Paid from">
              <Select name="paid_from" defaultValue="cash">
                <option value="cash">Cash drawer</option>
                <option value="other">Bank, UPI or card</option>
              </Select>
            </Field>
            <Field label="Note (optional)">
              <Input name="note" maxLength={200} />
            </Field>
            <div className="flex items-end">
              <Button disabled={expPending}>{expPending ? "Saving…" : "Add expense"}</Button>
            </div>
            {expState?.error && <div className="sm:col-span-2"><Alert>{expState.error}</Alert></div>}
          </form>
        )}
      </Card>

      <Card className="p-4 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Close the day</h2>
          {close && <Badge tone="green"><Lock className="mr-1 h-3 w-3" /> Closed</Badge>}
        </div>
        <dl className="mt-3 grid grid-cols-3 gap-3 text-sm">
          <div><dt className="text-neutral-500">Cash sales</dt><dd className="font-semibold">{formatINR(summary.cashSales)}</dd></div>
          <div><dt className="text-neutral-500">Cash expenses</dt><dd className="font-semibold">− {formatINR(summary.cashExpenses)}</dd></div>
          <div><dt className="text-neutral-500">Should be in the drawer</dt><dd className="font-semibold">{formatINR(summary.expectedCash)}</dd></div>
        </dl>

        {close ? (
          <div className="mt-4 space-y-2 rounded-xl bg-neutral-50 p-4 text-sm ring-1 ring-neutral-200">
            <p>Counted: <b>{formatINR(Number(close.counted_cash))}</b> · Expected: <b>{formatINR(Number(close.expected_cash))}</b></p>
            <DiffLine value={Number(close.difference)} />
            {close.note && <p className="text-neutral-600">“{close.note}”</p>}
            {canManage && (
              <Button variant="outline" size="sm" onClick={() => confirm("Reopen this day so it can be corrected and closed again?") && start(() => reopenDay(close.id))}>
                Reopen the day
              </Button>
            )}
          </div>
        ) : (
          <form action={closeAction} className="mt-4 grid gap-3 sm:grid-cols-2">
            <input type="hidden" name="date" value={date} />
            <Field label="Cash you counted (₹)">
              <Input name="counted_cash" type="number" inputMode="decimal" min="0" step="0.01" required value={counted} onChange={(e) => setCounted(e.target.value)} />
            </Field>
            <Field label="Note (optional)">
              <Input name="note" maxLength={300} placeholder="e.g. ₹50 short, tip paid out" />
            </Field>
            {diff !== null && <div className="sm:col-span-2"><DiffLine value={diff} /></div>}
            {closeState?.error && <div className="sm:col-span-2"><Alert>{closeState.error}</Alert></div>}
            <div className="sm:col-span-2">
              <Button disabled={closePending}>{closePending ? "Closing…" : "Close the day"}</Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card className="p-4">
      <p className="text-xs font-medium text-neutral-500">{label}</p>
      <p className="mt-1 text-xl font-bold">{value}</p>
    </Card>
  );
}

function DiffLine({ value }: { value: number }) {
  if (value === 0) return <p className="text-sm font-medium text-green-700">The drawer matches.</p>;
  return value < 0 ? (
    <p className="text-sm font-medium text-red-700">Short by {formatINR(Math.abs(value))}</p>
  ) : (
    <p className="text-sm font-medium text-amber-700">Over by {formatINR(value)}</p>
  );
}
