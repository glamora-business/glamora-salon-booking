/** Daily cash summary and staff commission maths. Money is added in paise so totals never drift. */
export const PAYMENT_METHODS = ["cash", "upi", "card"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export const EXPENSE_CATEGORIES = ["supplies", "rent", "utilities", "salary", "advance", "other"] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
/** Categories only a manager or owner may record. */
export const RESTRICTED_EXPENSE_CATEGORIES: ExpenseCategory[] = ["salary", "advance"];

type Num = number | string | null | undefined;
const paise = (v: Num) => Math.round(Number(v ?? 0) * 100);
const rupees = (p: number) => p / 100;

export type DayAppointment = { status: string; paid: boolean; payment_method: string | null; price: Num };
export type DayExpense = { amount: Num; paid_from: string };

export type DaySummary = {
  byMethod: Record<PaymentMethod | "other", number>;
  totalCollected: number;
  /** Completed visits not yet marked paid. */
  uncollected: number;
  expenses: number;
  cashSales: number;
  cashExpenses: number;
  /** Cash that should be in the drawer from today's activity. */
  expectedCash: number;
};

export function summarizeDay(appointments: DayAppointment[], expenses: DayExpense[]): DaySummary {
  const m: Record<PaymentMethod | "other", number> = { cash: 0, upi: 0, card: 0, other: 0 };
  let uncollected = 0;
  for (const a of appointments) {
    if (a.status !== "completed") continue;
    if (!a.paid) {
      uncollected += paise(a.price);
      continue;
    }
    const key = (PAYMENT_METHODS as readonly string[]).includes(a.payment_method ?? "") ? (a.payment_method as PaymentMethod) : "other";
    m[key] += paise(a.price);
  }
  let spent = 0;
  let cashSpent = 0;
  for (const e of expenses) {
    spent += paise(e.amount);
    if (e.paid_from === "cash") cashSpent += paise(e.amount);
  }
  const total = m.cash + m.upi + m.card + m.other;
  return {
    byMethod: { cash: rupees(m.cash), upi: rupees(m.upi), card: rupees(m.card), other: rupees(m.other) },
    totalCollected: rupees(total),
    uncollected: rupees(uncollected),
    expenses: rupees(spent),
    cashSales: rupees(m.cash),
    cashExpenses: rupees(cashSpent),
    expectedCash: rupees(m.cash - cashSpent),
  };
}

/** Counted minus expected: negative means cash is short. */
export function cashDifference(counted: Num, expected: Num): number {
  return rupees(paise(counted) - paise(expected));
}

export type PayStaff = { id: string; name: string; commission_percent: Num };
export type PayAppointment = { staff_id: string; status: string; price: Num };
export type PayAdvance = { staff_id: string | null; amount: Num };
export type PayRow = { staffId: string; name: string; services: number; revenue: number; percent: number; commission: number; advances: number; net: number };

/** Commission is earned on completed services only. Advances taken are deducted from what is payable. */
export function commissionSummary(staff: PayStaff[], appointments: PayAppointment[], advances: PayAdvance[]): PayRow[] {
  return staff.map((s) => {
    const mine = appointments.filter((a) => a.staff_id === s.id && a.status === "completed");
    const revenue = mine.reduce((sum, a) => sum + paise(a.price), 0);
    const percent = Math.min(100, Math.max(0, Number(s.commission_percent ?? 0) || 0));
    const commission = Math.round((revenue * percent) / 100);
    const adv = advances.filter((x) => x.staff_id === s.id).reduce((sum, x) => sum + paise(x.amount), 0);
    return { staffId: s.id, name: s.name, services: mine.length, revenue: rupees(revenue), percent, commission: rupees(commission), advances: rupees(adv), net: rupees(commission - adv) };
  });
}

export function isExpenseCategory(v: unknown): v is ExpenseCategory {
  return typeof v === "string" && (EXPENSE_CATEGORIES as readonly string[]).includes(v);
}
