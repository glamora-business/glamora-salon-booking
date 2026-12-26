import { addDays, formatINR, istDateString, istToDate, startOfWeek, weeklyTrend } from "@app/core";
import Link from "next/link";
import { Card, cn, PageHeader } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";
import { DailyChart } from "./daily-chart";
import { WeeklyTrend } from "./weekly-trend";

export const metadata = { title: "Reports" };

const RANGES = { "7": "Last 7 days", "30": "Last 30 days", "90": "Last 90 days" } as const;

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const { business, supabase } = await requireBusiness("manage", "reports");
  const sp = await searchParams;
  const days = sp.days && sp.days in RANGES ? Number(sp.days) : 30;
  const today = istDateString();
  const from = addDays(today, -(days - 1));

  const { data } = await supabase
    .from("appointments")
    .select("starts_at, status, price, discount, paid, source, service:services(name), staff:staff(name)")
    .eq("business_id", business.id)
    .gte("starts_at", istToDate(from, "00:00").toISOString())
    .lt("starts_at", istToDate(addDays(today, 1), "00:00").toISOString());

  // The trend always covers the last 8 whole weeks, whatever range is selected above.
  const trendFrom = addDays(startOfWeek(today), -49);
  const { data: trendData } = await supabase
    .from("appointments")
    .select("starts_at, status, price, paid")
    .eq("business_id", business.id)
    .eq("status", "completed")
    .gte("starts_at", istToDate(trendFrom, "00:00").toISOString())
    .lt("starts_at", istToDate(addDays(today, 1), "00:00").toISOString())
    .limit(5000);
  const weeks = weeklyTrend((trendData ?? []) as { starts_at: string; status: string; price: number; paid: boolean }[], today, 8);

  const rows = (data ?? []) as unknown as {
    starts_at: string;
    status: string;
    price: number;
    discount: number;
    paid: boolean;
    source: string;
    service: { name: string } | null;
    staff: { name: string } | null;
  }[];
  const done = rows.filter((r) => r.status === "completed");
  const revenue = done.filter((r) => r.paid).reduce((s, r) => s + Number(r.price), 0);
  const discounts = done.reduce((s, r) => s + Number(r.discount ?? 0), 0);
  const online = rows.filter((r) => r.source === "online").length;
  const noShows = rows.filter((r) => r.status === "no_show").length;
  const cancelled = rows.filter((r) => r.status === "cancelled").length;

  const byDay = Array.from({ length: days }, (_, i) => addDays(from, i)).map((d) => ({
    d,
    v: done.filter((r) => r.paid && istDateString(r.starts_at) === d).reduce((s, r) => s + Number(r.price), 0),
  }));

  const tally = (key: (r: (typeof rows)[number]) => string | undefined) => {
    const m = new Map<string, { count: number; revenue: number }>();
    for (const r of done) {
      const k = key(r) ?? "—";
      const cur = m.get(k) ?? { count: 0, revenue: 0 };
      m.set(k, { count: cur.count + 1, revenue: cur.revenue + Number(r.price) });
    }
    return [...m.entries()].sort((a, b) => b[1].revenue - a[1].revenue).slice(0, 8);
  };

  return (
    <div className="mx-auto max-w-5xl xl:max-w-6xl">
      <PageHeader
        title="Reports"
        actions={
          <div className="flex w-full rounded-full border border-neutral-300 bg-white p-0.5 text-sm sm:w-auto">
            {Object.entries(RANGES).map(([k, label]) => (
              <Link
                key={k}
                href={`/business/reports?days=${k}`}
                className={cn("flex-1 rounded-full px-3 py-2 text-center sm:flex-none sm:py-1", Number(k) === days ? "bg-neutral-950 text-white" : "")}
              >
                <span className="sm:hidden">{k} days</span>
                <span className="hidden sm:inline">{label}</span>
              </Link>
            ))}
          </div>
        }
      />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        {[
          ["Sales collected", formatINR(revenue)],
          ["Discounts given", formatINR(discounts)],
          ["Completed visits", String(done.length)],
          ["Online bookings", `${online} of ${rows.length}`],
          ["No-shows / cancelled", `${noShows} / ${cancelled}`],
        ].map(([k, v]) => (
          <Card key={k} className="min-w-0 p-4 sm:p-5">
            <p className="text-xs text-neutral-500 sm:text-sm">{k}</p>
            <p className="mt-1 truncate text-xl font-bold sm:text-2xl">{v}</p>
          </Card>
        ))}
      </div>

      <Card className="mt-6 p-4 sm:p-5">
        <DailyChart data={byDay} from={from} to={today} />
      </Card>

      <Card className="mt-6 p-4 sm:p-5">
        <WeeklyTrend weeks={weeks} />
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {[
          { title: "Top services", rows: tally((r) => r.service?.name) },
          { title: "Team performance", rows: tally((r) => r.staff?.name) },
        ].map((t) => (
          <Card key={t.title} className="min-w-0 p-4 sm:p-5">
            <p className="mb-3 font-semibold">{t.title}</p>
            {t.rows.length === 0 && <p className="text-sm text-neutral-500">No completed appointments in this period.</p>}
            <table className="w-full table-fixed text-sm">
              <tbody>
                {t.rows.map(([name, v]) => (
                  <tr key={name} className="border-t border-neutral-100">
                    <td className="truncate py-2 pr-2">{name}</td>
                    <td className="w-12 py-2 text-right text-neutral-500">{v.count}</td>
                    <td className="w-24 py-2 text-right font-medium">{formatINR(v.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        ))}
      </div>
    </div>
  );
}
