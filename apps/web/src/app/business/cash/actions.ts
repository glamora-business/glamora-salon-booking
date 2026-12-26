"use server";

import { addDays, cashDifference, hasAccess, isExpenseCategory, istDateString, istToDate, RESTRICTED_EXPENSE_CATEGORIES, summarizeDay } from "@app/core";
import { revalidatePath } from "next/cache";
import { requireBusiness } from "@/lib/auth";
import type { FormState } from "../actions";

const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const money = (v: FormDataEntryValue | null) => Number(String(v ?? "").replace(/,/g, "").trim());

export async function addExpense(_: FormState, form: FormData): Promise<FormState> {
  const { business, supabase, role } = await requireBusiness("operate", "cash");
  const date = String(form.get("date") ?? "");
  const category = String(form.get("category") ?? "");
  const amount = money(form.get("amount"));
  const paidFrom = form.get("paid_from") === "other" ? "other" : "cash";
  const note = String(form.get("note") ?? "").trim().slice(0, 200) || null;
  const staffId = String(form.get("staff_id") ?? "") || null;

  if (!isDate(date) || date > istDateString()) return { error: "Choose today or an earlier date." };
  if (!isExpenseCategory(category)) return { error: "Choose a category." };
  if (RESTRICTED_EXPENSE_CATEGORIES.includes(category) && !hasAccess(role, "manage")) return { error: "Only the owner or a manager can record salary and advances." };
  if (!Number.isFinite(amount) || amount <= 0 || amount >= 10_000_000) return { error: "Enter an amount greater than 0." };
  if (category === "advance" && !staffId) return { error: "Choose which team member took the advance." };

  const { error } = await supabase.from("expenses").insert({
    business_id: business.id,
    spent_on: date,
    amount,
    category,
    paid_from: paidFrom,
    staff_id: category === "advance" || category === "salary" ? staffId : null,
    note,
  });
  if (error) return { error: "Could not save the expense. Please try again." };
  revalidatePath("/business/cash");
  return { ok: true };
}

export async function deleteExpense(id: string) {
  const { business, supabase } = await requireBusiness("operate", "cash");
  await supabase.from("expenses").delete().eq("id", id).eq("business_id", business.id);
  revalidatePath("/business/cash");
}

/** Closes a day. Expected cash is worked out here from the database, never taken from the browser. */
export async function closeDay(_: FormState, form: FormData): Promise<FormState> {
  const { business, supabase } = await requireBusiness("operate", "cash");
  const date = String(form.get("date") ?? "");
  const counted = money(form.get("counted_cash"));
  const note = String(form.get("note") ?? "").trim().slice(0, 300) || null;
  if (!isDate(date) || date > istDateString()) return { error: "Choose today or an earlier date." };
  if (!Number.isFinite(counted) || counted < 0 || counted >= 10_000_000) return { error: "Enter the cash you counted (0 or more)." };

  const [appts, exps] = await Promise.all([
    supabase
      .from("appointments")
      .select("status, paid, payment_method, price")
      .eq("business_id", business.id)
      .gte("starts_at", istToDate(date, "00:00").toISOString())
      .lt("starts_at", istToDate(addDays(date, 1), "00:00").toISOString()),
    supabase.from("expenses").select("amount, paid_from").eq("business_id", business.id).eq("spent_on", date),
  ]);
  if (appts.error || exps.error) return { error: "Could not read the day's figures. Please try again." };
  const sum = summarizeDay(appts.data ?? [], exps.data ?? []);

  const { error } = await supabase.from("cash_closes").insert({
    business_id: business.id,
    close_date: date,
    cash_sales: sum.cashSales,
    cash_expenses: sum.cashExpenses,
    expected_cash: sum.expectedCash,
    counted_cash: counted,
    difference: cashDifference(counted, sum.expectedCash),
    note,
  });
  if (error) return { error: error.code === "23505" ? "This day is already closed." : "Could not close the day. Please try again." };
  revalidatePath("/business/cash");
  return { ok: true };
}

export async function reopenDay(id: string) {
  const { business, supabase } = await requireBusiness("manage", "cash");
  await supabase.from("cash_closes").delete().eq("id", id).eq("business_id", business.id);
  revalidatePath("/business/cash");
}
