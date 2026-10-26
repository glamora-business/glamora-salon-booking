"use client";

import { formatDay, formatINR } from "@app/core";
import { useState } from "react";
import { cn } from "@/components/ui";

/** Bar chart whose readout works for hover (desktop) and tap (touch) alike. */
export function DailyChart({ data, from, to }: { data: { d: string; v: number }[]; from: string; to: string }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((x) => x.v));
  const total = data.reduce((s, x) => s + x.v, 0);
  const shown = active == null ? null : data[active];

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="font-semibold">Daily sales</p>
        <p className="text-sm tabular-nums text-neutral-500">
          {shown ? (
            <>
              {formatDay(shown.d, { day: "numeric", month: "short" })}: <strong className="text-neutral-900">{formatINR(shown.v)}</strong>
            </>
          ) : (
            <>
              Total: <strong className="text-neutral-900">{formatINR(total)}</strong>
            </>
          )}
        </p>
      </div>
      <div className="flex h-40 items-end gap-px sm:h-48 sm:gap-[2px]" onMouseLeave={() => setActive(null)}>
        {data.map((x, i) => (
          <button
            type="button"
            key={x.d}
            onMouseEnter={() => setActive(i)}
            onClick={() => setActive(active === i ? null : i)}
            className="flex h-full min-w-0 flex-1 cursor-pointer items-end"
            aria-label={`${formatDay(x.d, { day: "numeric", month: "short" })}: ${formatINR(x.v)}`}
          >
            <span
              className={cn("block w-full rounded-t transition-colors", active === i ? "bg-brand-700" : "bg-brand-500")}
              style={{ height: `${(x.v / max) * 100}%`, minHeight: x.v ? 2 : 0 }}
            />
          </button>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-xs text-neutral-400">
        <span>{formatDay(from, { day: "numeric", month: "short" })}</span>
        <span>{formatDay(to, { day: "numeric", month: "short" })}</span>
      </div>
    </div>
  );
}
