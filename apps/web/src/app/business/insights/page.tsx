import { addDays, bookingRates, busiestAndQuietest, busyHours, clientMix, dayName, formatDate, formatINR, hourLabel, insightTips, istDateString, istToDate, topClients } from "@app/core";
import Link from "next/link";
import { Card, cn, EmptyState, PageHeader } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";
import { Heatmap } from "./heatmap";

export const metadata = { title: "Insights" };

const RANGES = { "30": "Last 30 days", "90": "Last 90 days", "180": "Last 180 days" } as const;

export default async function InsightsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const { business, supabase } = await requireBusiness("manage", "reports");
  const sp = await searchParams;
  const days = sp.days && sp.days in RANGES ? Number(sp.days) : 90;
  const today = istDateString();
  const from = addDays(today, -(days - 1));

  const { data } = await supabase
    .from("appointments")
    .select("starts_at, status, price, paid, client_id")
    .eq("business_id", business.id)
    .gte("starts_at", istToDate(from, "00:00").toISOString())
    .lt("starts_at", istToDate(addDays(today, 1), "00:00").toISOString())
    .limit(10000);
  const rows = (data ?? []) as { starts_at: string; status: string; price: number; paid: boolean; client_id: string | null }[];

  // Every completed visit, so a client's first visit can be told apart from a repeat one.
  const { data: past } = await supabase
    .from("appointments")
    .select("starts_at, status, client_id")
    .eq("business_id", business.id)
    .eq("status", "completed")
    .lt("starts_at", istToDate(addDays(today, 1), "00:00").toISOString())
    .limit(20000);

  const grid = busyHours(rows);
  const { busiest, quietest } = busiestAndQuietest(grid);
  const rates = bookingRates(rows);
  const mix = clientMix(rows, (past ?? []) as { starts_at: string; status: string; client_id: string | null }[], from);
  const tips = insightTips({ rates, mix, busiest, quietest });
  const top = topClients(rows, 10);
  const { data: topNames } = top.length ? await supabase.from("clients").select("id, full_name").eq("business_id", business.id).in("id", top.map((t) => t.clientId)) : { data: [] };
  const nameOf = new Map((topNames ?? []).map((c) => [c.id as string, c.full_name as string]));

  return (
    <div className="mx-auto max-w-5xl xl:max-w-6xl">
      <PageHeader
        title="Insights"
        description="See when your salon is busy, who is coming back, and where bookings are lost."
        actions={
          <div className="flex gap-1.5">
            {Object.entries(RANGES).map(([k, label]) => (
              <Link
                key={k}
                href={`/business/insights?days=${k}`}
                className={cn("rounded-full border px-3 py-1.5 text-sm font-medium", Number(k) === days ? "border-brand-600 bg-brand-600 text-white" : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50")}
              >
                {label}
              </Link>
            ))}
          </div>
        }
      />

      {rows.length === 0 ? (
        <EmptyState title="No bookings in this period" description="Insights appear once your salon has some bookings. Share your booking link to get the first ones." />
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Bookings" value={String(rates.total)} />
            <Stat label="Average ticket" value={formatINR(rates.averageTicket)} />
            <Stat label="No-shows" value={`${rates.noShowRate}%`} tone={rates.noShowRate >= 8 ? "warn" : undefined} />
            <Stat label="Cancelled" value={`${rates.cancelRate}%`} tone={rates.cancelRate >= 15 ? "warn" : undefined} />
          </div>

          <Card className="p-4 sm:p-5">
            <p className="font-semibold">Busy hours</p>
            <p className="mb-4 text-sm text-neutral-500">Bookings by day and hour. Darker means busier.</p>
            <Heatmap grid={grid} />
            <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <p>
                <span className="font-semibold text-neutral-900">Busiest: </span>
                {busiest.length ? busiest.map((c) => `${dayName(c.day).slice(0, 3)} ${hourLabel(c.hour)}`).join(", ") : "—"}
              </p>
              <p>
                <span className="font-semibold text-neutral-900">Quietest: </span>
                {quietest.length ? quietest.map((c) => `${dayName(c.day).slice(0, 3)} ${hourLabel(c.hour)}`).join(", ") : "—"}
              </p>
            </div>
          </Card>

          {top.length > 0 && (
            <Card className="p-4 sm:p-5">
              <p className="font-semibold">Top clients</p>
              <p className="mb-3 text-sm text-neutral-500">Highest spend on paid, completed visits in this period.</p>
              <ol className="divide-y divide-neutral-100">
                {top.map((t, i) => (
                  <li key={t.clientId} className="flex items-center gap-3 py-2.5 text-sm">
                    <span className="w-5 shrink-0 text-center font-semibold text-neutral-400">{i + 1}</span>
                    <Link href={`/business/clients/${t.clientId}`} className="min-w-0 flex-1 truncate font-medium hover:underline">
                      {nameOf.get(t.clientId) ?? "Client"}
                    </Link>
                    <span className="hidden text-neutral-500 sm:inline">
                      {t.visits} visit{t.visits === 1 ? "" : "s"} · last {formatDate(`${t.lastVisit}T00:00:00+05:30`, { day: "numeric", month: "short" })}
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums">{formatINR(t.spent)}</span>
                  </li>
                ))}
              </ol>
            </Card>
          )}

          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="p-4 sm:p-5">
              <p className="font-semibold">New and returning clients</p>
              <p className="mb-4 text-sm text-neutral-500">Clients with a completed visit in this period.</p>
              <div className="flex h-3 overflow-hidden rounded-full bg-neutral-100" role="img" aria-label={`${mix.newClients} new and ${mix.returningClients} returning clients`}>
                <span className="bg-brand-300" style={{ width: `${100 - mix.repeatRate}%` }} />
                <span className="bg-brand-700" style={{ width: `${mix.repeatRate}%` }} />
              </div>
              <div className="mt-3 flex justify-between text-sm">
                <span>
                  <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full bg-brand-300" />
                  New: <strong>{mix.newClients}</strong>
                </span>
                <span>
                  <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full bg-brand-700" />
                  Returning: <strong>{mix.returningClients}</strong>
                </span>
              </div>
              <p className="mt-3 text-sm text-neutral-500">Repeat rate: {mix.repeatRate}%</p>
            </Card>

            <Card className="p-4 sm:p-5">
              <p className="mb-3 font-semibold">What to do next</p>
              {tips.length ? (
                <ul className="space-y-2.5 text-sm text-neutral-700">
                  {tips.map((t) => (
                    <li key={t} className="flex gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600" />
                      {t}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-neutral-500">Suggestions show up once there are at least 10 bookings in the period.</p>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "warn" }) {
  return (
    <Card className="p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">{label}</p>
      <p className={cn("mt-1 text-2xl font-bold tabular-nums", tone === "warn" && "text-amber-600")}>{value}</p>
    </Card>
  );
}
