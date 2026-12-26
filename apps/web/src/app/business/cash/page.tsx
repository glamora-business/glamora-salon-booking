import { addDays, istDateString, istToDate, summarizeDay, hasAccess } from "@app/core";
import { PageHeader } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";
import { CashManager, type CloseRow, type ExpenseRow } from "./cash-manager";

export const metadata = { title: "Cash" };

export default async function CashPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const { business, supabase, role } = await requireBusiness("operate", "cash");
  const today = istDateString();
  const sp = await searchParams;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(sp.date ?? "") && sp.date! <= today ? sp.date! : today;

  const [appts, exps, close, staff] = await Promise.all([
    supabase
      .from("appointments")
      .select("status, paid, payment_method, price")
      .eq("business_id", business.id)
      .gte("starts_at", istToDate(date, "00:00").toISOString())
      .lt("starts_at", istToDate(addDays(date, 1), "00:00").toISOString()),
    supabase.from("expenses").select("id, amount, category, paid_from, note, staff_id").eq("business_id", business.id).eq("spent_on", date).order("created_at"),
    supabase.from("cash_closes").select("id, expected_cash, counted_cash, difference, note").eq("business_id", business.id).eq("close_date", date).maybeSingle(),
    supabase.from("staff").select("id, name").eq("business_id", business.id).eq("is_active", true).order("sort_order"),
  ]);
  const expenses = (exps.data ?? []) as ExpenseRow[];
  const summary = summarizeDay(appts.data ?? [], expenses);

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Cash" description="See what came in, record what went out and close the day by counting the drawer." />
      <CashManager
        date={date}
        today={today}
        summary={summary}
        expenses={expenses}
        close={(close.data ?? null) as CloseRow | null}
        staff={(staff.data ?? []) as { id: string; name: string }[]}
        canManage={hasAccess(role, "manage")}
      />
    </div>
  );
}
