import { addDays, attentionItems, goalProgress, scheduleText, type BirthdayClient, formatDay, formatINR, formatTime, hasAccess, istDateString, istToDate, stockLevel, summarizeDay, summarizeToday } from "@app/core";
import { getAppointmentsBetween } from "@app/db";
import { ArrowRight, CalendarCheck, CircleCheck, Wallet } from "lucide-react";
import Link from "next/link";
import { Badge, buttonClass, Card, EmptyState, PageHeader } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";
import { BirthdaysCard } from "./birthdays-card";
import { DaySheet } from "./day-sheet";
import { DemoCard } from "./demo-card";
import { GoalCard } from "./goal-card";

export const metadata = { title: "Today" };

const TONE = { red: "text-red-700 bg-red-50 ring-red-200", amber: "text-amber-800 bg-amber-50 ring-amber-200", brand: "text-brand-800 bg-brand-50 ring-brand-200" } as const;

export default async function TodayPage() {
  const { business, supabase, role } = await requireBusiness("operate");
  const today = istDateString();
  const dayStart = istToDate(today, "00:00").toISOString();
  const dayEnd = istToDate(addDays(today, 1), "00:00").toISOString();
  const yesterday = addDays(today, -1);

  const [appointments, staff, items, yClose, ySales, demo, anyBooking, replies] = await Promise.all([
    getAppointmentsBetween(supabase, business.id, dayStart, dayEnd),
    supabase.from("staff").select("id, name").eq("business_id", business.id),
    supabase.from("inventory_items").select("quantity, low_stock_at").eq("business_id", business.id).eq("is_active", true),
    supabase.from("cash_closes").select("id").eq("business_id", business.id).eq("close_date", yesterday).maybeSingle(),
    supabase
      .from("appointments")
      .select("id", { count: "exact", head: true })
      .eq("business_id", business.id)
      .eq("status", "completed")
      .eq("paid", true)
      .gte("starts_at", istToDate(yesterday, "00:00").toISOString())
      .lt("starts_at", dayStart),
    role === "owner" ? supabase.from("clients").select("id", { count: "exact", head: true }).eq("business_id", business.id).eq("is_demo", true) : Promise.resolve({ count: 0 }),
    role === "owner" ? supabase.from("appointments").select("id", { count: "exact", head: true }).eq("business_id", business.id) : Promise.resolve({ count: 1 }),
    role === "owner" ? supabase.from("reviews").select("id", { count: "exact", head: true }).eq("business_id", business.id).is("owner_reply", null) : Promise.resolve({ count: 0 }),
  ]);

  const names = new Map((staff.data ?? []).map((s) => [s.id as string, s.name as string]));
  const summary = summarizeToday(appointments);
  const money = summarizeDay(appointments, []);
  const levels = (items.data ?? []).map((i) => stockLevel(i.quantity, i.low_stock_at));
  const todo = attentionItems({
    role,
    lowStock: levels.filter((l) => l === "low").length,
    outOfStock: levels.filter((l) => l === "out").length,
    yesterdayUnclosed: (ySales.count ?? 0) > 0 && !yClose.data,
    unpaidCompleted: summary.unpaid,
    unrepliedReviews: replies.count ?? 0,
  });
  const showMoney = hasAccess(role, "operate");

  // Month-to-date collected (completed and paid visits), in IST. Rows are summed here; capped to keep the page fast.
  const monthStart = `${today.slice(0, 8)}01`;
  const [y, m] = today.split("-").map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  const nextMonth = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
  const goal = Number(business.monthly_revenue_goal ?? 0);
  let progress = null;
  if (goal > 0 && hasAccess(role, "manage")) {
    const { data: paidRows } = await supabase
      .from("appointments")
      .select("price")
      .eq("business_id", business.id)
      .eq("status", "completed")
      .eq("paid", true)
      .gte("starts_at", istToDate(monthStart, "00:00").toISOString())
      .lt("starts_at", istToDate(nextMonth, "00:00").toISOString())
      .limit(5000);
    progress = goalProgress((paidRows ?? []).reduce((sum, r) => sum + Number(r.price ?? 0), 0), goal, Number(today.slice(8, 10)), daysInMonth);
  }

  // Birthdays need the win-back migration (clients.birthday); without it the query errors and the card is simply not shown.
  let birthdayClients: BirthdayClient[] = [];
  if (hasAccess(role, "manage")) {
    const b = await supabase.from("clients").select("id, full_name, phone, birthday, marketing_opt_out").eq("business_id", business.id).not("birthday", "is", null).limit(2000);
    if (!b.error) birthdayClients = (b.data ?? []) as BirthdayClient[];
  }
  const sheet = scheduleText(
    business.name,
    formatDay(today, { weekday: "long", day: "numeric", month: "long" }),
    appointments.map((a) => ({ starts_at: a.starts_at, status: a.status, client: a.client, service: a.service, staff_name: names.get(a.staff_id) ?? null })),
  );

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Today"
        description={formatDay(today, { weekday: "long", day: "numeric", month: "long" })}
        actions={
          <Link href="/business/calendar" className={buttonClass("primary", "sm")}>
            <CalendarCheck className="h-4 w-4" /> Open calendar
          </Link>
        }
      />

      {role === "owner" && ((demo.count ?? 0) > 0 || anyBooking.count === 0) && <DemoCard hasDemo={(demo.count ?? 0) > 0} />}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Bookings today" value={String(summary.total)} hint={summary.cancelled ? `${summary.cancelled} cancelled or missed` : undefined} />
        <Stat label="Done" value={String(summary.completed)} />
        <Stat label="Still to come" value={String(summary.remaining)} />
        {showMoney && <Stat label="Collected" value={formatINR(money.totalCollected)} hint={money.uncollected > 0 ? `${formatINR(money.uncollected)} not marked paid` : undefined} />}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Card className="p-4 sm:p-6 lg:col-span-3">
          <h2 className="text-lg font-semibold">Next up</h2>
          {summary.upcoming.length === 0 ? (
            <div className="mt-3">
              <EmptyState
                title={summary.total === 0 ? "No bookings today" : "All done for today"}
                description={summary.total === 0 ? "Quiet day. Share your booking page to fill it." : "Every booking today is finished. Nice work."}
                action={summary.total === 0 ? <Link href={`/s/${business.slug}`} target="_blank" className={buttonClass("outline", "sm")}>View your booking page</Link> : undefined}
              />
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-neutral-200">
              {summary.upcoming.slice(0, 6).map((a) => (
                <li key={a.id} className="flex items-center gap-3 py-3">
                  <span className="w-16 shrink-0 text-sm font-semibold">{formatTime(a.starts_at)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{a.client?.full_name ?? "Client"}</p>
                    <p className="truncate text-xs text-neutral-500">
                      {a.service?.name} · {names.get(a.staff_id) ?? "Team"}
                    </p>
                  </div>
                  <Badge tone={a.status === "confirmed" ? "green" : "neutral"}>{a.status === "confirmed" ? "Confirmed" : "Booked"}</Badge>
                </li>
              ))}
            </ul>
          )}
          {summary.upcoming.length > 6 && (
            <Link href="/business/calendar" className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">
              See all {summary.upcoming.length} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </Card>

        <Card className="p-4 sm:p-6 lg:col-span-2">
          <h2 className="text-lg font-semibold">Needs your attention</h2>
          {todo.length === 0 ? (
            <p className="mt-3 flex items-center gap-2 text-sm text-green-700">
              <CircleCheck className="h-4 w-4" /> Nothing needs doing right now.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {todo.map((t) => (
                <li key={t.key}>
                  <Link href={t.href} className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm font-medium ring-1 ${TONE[t.tone]}`}>
                    <span>{t.label}</span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-5 grid grid-cols-2 gap-2">
            <Link href="/business/cash" className={buttonClass("outline", "sm")}>
              <Wallet className="h-4 w-4" /> Cash
            </Link>
            <Link href="/business/clients" className={buttonClass("outline", "sm")}>Clients</Link>
          </div>
        </Card>
      </div>

      {hasAccess(role, "manage") && <GoalCard progress={progress} goal={goal} monthLabel={formatDay(today, { month: "long" })} canEdit={role === "owner"} />}
      <BirthdaysCard clients={birthdayClients} today={today} salonName={business.name} />
      <DaySheet text={sheet} />
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card className="p-4">
      <p className="text-xs font-medium text-neutral-500">{label}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight">{value}</p>
      {hint && <p className="mt-1 text-xs text-neutral-500">{hint}</p>}
    </Card>
  );
}
