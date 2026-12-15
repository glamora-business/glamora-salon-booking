import { formatDay, formatINR, type WeekPoint } from "@app/core";

/** Eight-week sales trend. Server-rendered so it needs no JavaScript; exact numbers are in the table below the bars. */
export function WeeklyTrend({ weeks }: { weeks: WeekPoint[] }) {
  const max = Math.max(1, ...weeks.map((w) => w.revenue));
  const total = weeks.reduce((s, w) => s + w.revenue, 0);
  const current = weeks.at(-1);
  const previous = weeks.at(-2);
  const change = previous && previous.revenue > 0 && current ? Math.round(((current.revenue - previous.revenue) / previous.revenue) * 100) : null;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="font-semibold">Last 8 weeks</p>
        <p className="text-sm text-neutral-500">
          Total: <strong className="text-neutral-900">{formatINR(total)}</strong>
          {change != null && (
            <span className={change >= 0 ? " text-emerald-700" : " text-red-600"}>
              {" "}
              · this week {change >= 0 ? "+" : ""}
              {change}% vs last week
            </span>
          )}
        </p>
      </div>
      <div className="flex h-40 items-end gap-2 sm:h-48 sm:gap-3" role="img" aria-label={`Weekly sales for the last ${weeks.length} weeks, ${formatINR(total)} in total`}>
        {weeks.map((w, i) => (
          <div key={w.start} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end">
            <span className="mb-1 text-[10px] tabular-nums text-neutral-500 sm:text-xs">{w.revenue > 0 ? formatINR(w.revenue) : ""}</span>
            <span
              className={`w-full rounded-t-md ${i === weeks.length - 1 ? "bg-brand-500" : "bg-brand-300"}`}
              style={{ height: `${Math.max(w.revenue > 0 ? 4 : 1, (w.revenue / max) * 100)}%` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2 sm:gap-3">
        {weeks.map((w) => (
          <span key={w.start} className="min-w-0 flex-1 truncate text-center text-[10px] text-neutral-500 sm:text-xs">
            {formatDay(w.start, { day: "numeric", month: "short" })}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>Weekly sales and completed visits</caption>
        <thead>
          <tr>
            <th scope="col">Week starting</th>
            <th scope="col">Sales</th>
            <th scope="col">Visits</th>
          </tr>
        </thead>
        <tbody>
          {weeks.map((w) => (
            <tr key={w.start}>
              <td>{formatDay(w.start, { day: "numeric", month: "short" })}</td>
              <td>{formatINR(w.revenue)}</td>
              <td>{w.visits}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
