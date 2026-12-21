import { dayName, hourLabel } from "@app/core";

/** Weekday by hour grid. Server-rendered; each cell has a text label so the numbers are not colour-only. */
export function Heatmap({ grid }: { grid: number[][] }) {
  const hours = Array.from({ length: 24 }, (_, h) => h).filter((h) => grid.some((d) => d[h] > 0));
  const max = Math.max(1, ...grid.flat());
  if (!hours.length) return null;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[480px] border-separate border-spacing-1 text-center text-[11px]">
        <thead>
          <tr>
            <th className="w-10" />
            {hours.map((h) => (
              <th key={h} scope="col" className="font-medium text-neutral-500">
                {hourLabel(h).replace(" ", "")}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {grid.map((row, day) => (
            <tr key={day}>
              <th scope="row" className="pr-1 text-left font-medium text-neutral-500">
                {dayName(day).slice(0, 3)}
              </th>
              {hours.map((h) => {
                const v = row[h];
                return (
                  <td
                    key={h}
                    title={`${dayName(day)} ${hourLabel(h)}: ${v} booking${v === 1 ? "" : "s"}`}
                    className="h-8 rounded-md tabular-nums"
                    style={{ background: v ? `color-mix(in srgb, var(--color-brand-600) ${Math.round(15 + (v / max) * 85)}%, transparent)` : "rgb(0 0 0 / 0.04)", color: v / max > 0.55 ? "white" : undefined }}
                  >
                    {v || ""}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
