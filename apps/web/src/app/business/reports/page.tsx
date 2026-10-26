import { addDays, formatDay, formatINR, istDateString, istToDate } from "@app/core";
import Link from "next/link";
import { Card, cn, PageHeader } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";

export const metadata = { title: "Reports" };

const RANGES = { "7": "Last 7 days", "30": "Last 30 days", "90": "Last 90 days" } as const;

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const { business, supabase } = await requireBusiness();
  const sp = await searchParams;
  const days = sp.days && sp.days in RANGES ? Number(sp.days) : 30;
  const today = istDateString();
  const from = addDays(today, -(days - 1));

  const { data } = await supabase
    .from("appointments")
    .select("starts_at, status, price, paid, source, service:services(name), staff:staff(name)")
    .eq("business_id", business.id)
    .gte("starts_at", istToDate(from, "00:00").toISOString())
    .lt("starts_at", istToDate(addDays(today, 1), "00:00").toISOString());

  const rows = (data ?? []) as unknown as {
    starts_at: string;
    status: string;
    price: number;
    paid: boolean;
    source: string;
    service: { name: string } | null;
    staff: { name: string } | null;
  }[];
  const done = rows.filter((r) => r.status === "completed");
  const revenue = done.filter((r) => r.paid).reduce((s, r) => s + Number(r.price), 0);
  const online = rows.filter((r) => r.source === "online").length;
  const noShows = rows.filter((r) => r.status === "no_show").length;
  const cancelled = rows.filter((r) => r.status === "cancelled").length;

  const byDay = Array.from({ length: days }, (_, i) => addDays(from, i)).map((d) => ({
    d,
    v: done.filter((r) => r.paid && istDateString(r.starts_at) === d).reduce((s, r) => s + Number(r.price), 0),
  }));
  const max = Math.max(1, ...byDay.map((x) => x.v));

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
    <div className="max-w-5xl">
      <PageHeader
        title="Reports"
        actions={
          <div className="flex rounded-full border border-neutral-300 bg-white p-0.5 text-sm">
            {Object.entries(RANGES).map(([k, label]) => (
              <Link key={k} href={`/business/reports?days=${k}`} className={cn("rounded-full px-3 py-1", Number(k) === days ? "bg-neutral-950 text-white" : "")}>
                {label}
              </Link>
            ))}
          </div>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Sales collected", formatINR(revenue)],
          ["Completed visits", String(done.length)],
          ["Online bookings", `${online} of ${rows.length}`],
          ["No-shows / cancelled", `${noShows} / ${cancelled}`],
        ].map(([k, v]) => (
          <Card key={k} className="p-5">
            <p className="text-sm text-neutral-500">{k}</p>
            <p className="mt-1 text-2xl font-bold">{v}</p>
          </Card>
        ))}
      </div>

      <Card className="mt-6 p-5">
        <p className="mb-4 font-semibold">Daily sales</p>
        <div className="flex h-48 items-end gap-[2px]">
          {byDay.map((x) => (
            <div key={x.d} className="group relative flex h-full flex-1 items-end">
              <div className="w-full rounded-t bg-brand-500 transition-colors group-hover:bg-brand-700" style={{ height: `${(x.v / max) * 100}%`, minHeight: x.v ? 2 : 0 }} />
              <div className="pointer-events-none absolute -top-8 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-neutral-900 px-2 py-1 text-xs text-white group-hover:block">
                {formatDay(x.d, { day: "numeric", month: "short" })}: {formatINR(x.v)}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-xs text-neutral-400">
          <span>{formatDay(from, { day: "numeric", month: "short" })}</span>
          <span>{formatDay(today, { day: "numeric", month: "short" })}</span>
        </div>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {[
          { title: "Top services", rows: tally((r) => r.service?.name) },
          { title: "Team performance", rows: tally((r) => r.staff?.name) },
        ].map((t) => (
          <Card key={t.title} className="p-5">
            <p className="mb-3 font-semibold">{t.title}</p>
            {t.rows.length === 0 && <p className="text-sm text-neutral-500">No completed appointments in this period.</p>}
            <table className="w-full text-sm">
              <tbody>
                {t.rows.map(([name, v]) => (
                  <tr key={name} className="border-t border-neutral-100">
                    <td className="py-2">{name}</td>
                    <td className="py-2 text-right text-neutral-500">{v.count}</td>
                    <td className="py-2 text-right font-medium">{formatINR(v.revenue)}</td>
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
