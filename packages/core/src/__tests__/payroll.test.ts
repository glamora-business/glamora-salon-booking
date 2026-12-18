import { describe, expect, it } from "vitest";
import { cashDifference, commissionSummary, isExpenseCategory, summarizeDay } from "../payroll";

const done = (price: number, method: string | null, paid = true) => ({ status: "completed", paid, payment_method: method, price });

describe("summarizeDay", () => {
  it("splits collected money by payment method", () => {
    const s = summarizeDay([done(500, "cash"), done(300, "upi"), done(200, "card"), done(100, null)], []);
    expect(s.byMethod).toEqual({ cash: 500, upi: 300, card: 200, other: 100 });
    expect(s.totalCollected).toBe(1100);
  });
  it("ignores cancelled and no-show visits and tracks unpaid completed ones", () => {
    const s = summarizeDay([{ status: "cancelled", paid: true, payment_method: "cash", price: 900 }, { status: "no_show", paid: false, payment_method: null, price: 400 }, done(250, null, false)], []);
    expect(s.totalCollected).toBe(0);
    expect(s.uncollected).toBe(250);
  });
  it("expects cash sales minus cash expenses in the drawer", () => {
    const s = summarizeDay([done(1000, "cash"), done(700, "upi")], [{ amount: 150, paid_from: "cash" }, { amount: 500, paid_from: "other" }]);
    expect(s.expenses).toBe(650);
    expect(s.cashExpenses).toBe(150);
    expect(s.expectedCash).toBe(850);
  });
  it("does not drift on decimal prices", () => {
    const s = summarizeDay([done(0.1, "cash"), done(0.2, "cash")], []);
    expect(s.cashSales).toBe(0.3);
  });
  it("handles an empty day", () => {
    expect(summarizeDay([], []).expectedCash).toBe(0);
  });
});

describe("cashDifference", () => {
  it("is negative when cash is short", () => {
    expect(cashDifference(800, 850)).toBe(-50);
    expect(cashDifference("900", 850)).toBe(50);
    expect(cashDifference(850, 850)).toBe(0);
  });
});

describe("commissionSummary", () => {
  const staff = [{ id: "a", name: "Priya", commission_percent: 30 }, { id: "b", name: "Neha", commission_percent: 0 }];
  it("pays commission on completed services only", () => {
    const rows = commissionSummary(staff, [{ staff_id: "a", status: "completed", price: 1000 }, { staff_id: "a", status: "cancelled", price: 5000 }, { staff_id: "b", status: "completed", price: 700 }], []);
    expect(rows[0]).toMatchObject({ services: 1, revenue: 1000, percent: 30, commission: 300, net: 300 });
    expect(rows[1]).toMatchObject({ services: 1, revenue: 700, commission: 0 });
  });
  it("deducts advances and can go negative", () => {
    const rows = commissionSummary(staff, [{ staff_id: "a", status: "completed", price: 1000 }], [{ staff_id: "a", amount: 500 }, { staff_id: null, amount: 999 }]);
    expect(rows[0].advances).toBe(500);
    expect(rows[0].net).toBe(-200);
  });
  it("clamps odd percentages", () => {
    const rows = commissionSummary([{ id: "a", name: "x", commission_percent: 250 }], [{ staff_id: "a", status: "completed", price: 100 }], []);
    expect(rows[0].percent).toBe(100);
    expect(rows[0].commission).toBe(100);
  });
  it("rounds commission to the paisa", () => {
    const rows = commissionSummary([{ id: "a", name: "x", commission_percent: 33.33 }], [{ staff_id: "a", status: "completed", price: 100.5 }], []);
    expect(rows[0].commission).toBe(33.5);
  });
});

describe("isExpenseCategory", () => {
  it("accepts known categories only", () => {
    expect(isExpenseCategory("rent")).toBe(true);
    expect(isExpenseCategory("party")).toBe(false);
  });
});
