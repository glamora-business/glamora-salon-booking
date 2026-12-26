"use client";

import { filterStates, INDIA_STATES, paginate, STATE_GRID, type IndiaState } from "@app/core";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useI18n } from "@/i18n/provider";
import { cn } from "@/components/ui";

const PAGE_SIZE = 10;

/** Shade 0 (no salons) to 4, relative to the busiest state. Never the only signal: the count is also in the label. */
function shade(count: number, max: number): number {
  if (!count) return 0;
  const r = count / Math.max(1, max);
  return r > 0.75 ? 4 : r > 0.5 ? 3 : r > 0.25 ? 2 : 1;
}

const SHADES = [
  "bg-neutral-100 text-neutral-500 hover:bg-neutral-200",
  "bg-brand-100 text-brand-800 hover:bg-brand-200",
  "bg-brand-300 text-brand-900 hover:bg-brand-400",
  "bg-brand-500 text-white hover:bg-brand-600",
  "bg-brand-700 text-white hover:bg-brand-800",
];

/** Browse salons by state: an India tile map and a searchable, paginated list. `counts` maps a state code to its salon count. */
export function StateDirectory({ counts }: { counts: Record<string, number> }) {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [focused, setFocused] = useState<IndiaState | null>(null);
  const max = Math.max(0, ...Object.values(counts));
  const filtered = filterStates(query);
  const view = paginate(filtered, page, PAGE_SIZE);
  const label = (s: IndiaState) => `${s.name}: ${counts[s.code] ? t("states.count", { n: counts[s.code] }) : t("states.none")}`;

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-12">
      <div>
        <div
          role="group"
          aria-label={t("states.mapLabel")}
          className="grid gap-1.5 sm:gap-2"
          style={{ gridTemplateColumns: `repeat(${STATE_GRID.cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${STATE_GRID.rows}, auto)` }}
          onMouseLeave={() => setFocused(null)}
        >
          {INDIA_STATES.map((s) => (
            <Link
              key={s.code}
              href={`/states/${s.slug}`}
              aria-label={label(s)}
              onMouseEnter={() => setFocused(s)}
              onFocus={() => setFocused(s)}
              onBlur={() => setFocused(null)}
              style={{ gridColumn: s.tile[0] + 1, gridRow: s.tile[1] + 1 }}
              className={cn(
                "grid aspect-square place-items-center text-[11px] font-bold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:-translate-y-0.5 sm:text-sm",
                s.kind === "ut" ? "rounded-full" : "rounded-lg sm:rounded-xl",
                SHADES[shade(counts[s.code] ?? 0, max)],
              )}
            >
              {s.code}
            </Link>
          ))}
        </div>
        <p className="mt-4 min-h-6 text-center text-sm font-medium text-neutral-700" aria-live="polite">
          {focused ? label(focused) : t("states.hint")}
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-neutral-500">
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-neutral-100 ring-1 ring-neutral-200" aria-hidden /> {t("states.none")}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-brand-300" aria-hidden /> {t("states.some")}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-brand-700" aria-hidden /> {t("states.most")}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-neutral-300" aria-hidden /> {t("states.ut")}
          </span>
        </div>
      </div>

      <div>
        <label className="relative block">
          <span className="sr-only">{t("states.searchLabel")}</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={t("states.search")}
            className="h-11 w-full rounded-full border border-neutral-300 bg-white pl-10 pr-4 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
        </label>

        {view.items.length === 0 ? (
          <p className="mt-6 rounded-2xl border border-dashed border-neutral-300 px-4 py-8 text-center text-sm text-neutral-500">{t("states.noMatch")}</p>
        ) : (
          <ul className="mt-3 divide-y divide-neutral-200 overflow-hidden rounded-2xl border border-neutral-200 bg-white">
            {view.items.map((s) => (
              <li key={s.code}>
                <Link href={`/states/${s.slug}`} className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-brand-50 focus-visible:bg-brand-50">
                  <span className={cn("grid h-9 w-9 shrink-0 place-items-center text-xs font-bold", s.kind === "ut" ? "rounded-full" : "rounded-lg", SHADES[shade(counts[s.code] ?? 0, max)])} aria-hidden>
                    {s.code}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{s.name}</span>
                    <span className="block text-xs text-neutral-500">
                      {counts[s.code] ? t("states.count", { n: counts[s.code] }) : t("states.none")}
                      {s.kind === "ut" ? ` · ${t("states.ut")}` : ""}
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-neutral-400 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}

        <nav aria-label={t("states.pagination")} className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setPage(view.page - 1)}
            disabled={view.page <= 1}
            className="inline-flex h-10 items-center gap-1 rounded-full border border-neutral-300 px-3.5 text-sm font-medium transition hover:bg-neutral-50 disabled:pointer-events-none disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden /> {t("states.prev")}
          </button>
          <ol className="flex items-center gap-1">
            {Array.from({ length: view.pages }, (_, i) => i + 1).map((n) => (
              <li key={n}>
                <button
                  type="button"
                  onClick={() => setPage(n)}
                  aria-current={n === view.page ? "page" : undefined}
                  aria-label={t("states.pageN", { n })}
                  className={cn("grid h-9 w-9 place-items-center rounded-full text-sm font-semibold transition", n === view.page ? "bg-brand-600 text-white" : "text-neutral-600 hover:bg-neutral-100")}
                >
                  {n}
                </button>
              </li>
            ))}
          </ol>
          <button
            type="button"
            onClick={() => setPage(view.page + 1)}
            disabled={view.page >= view.pages}
            className="inline-flex h-10 items-center gap-1 rounded-full border border-neutral-300 px-3.5 text-sm font-medium transition hover:bg-neutral-50 disabled:pointer-events-none disabled:opacity-40"
          >
            {t("states.next")} <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
        </nav>
        <p className="mt-2 text-center text-xs text-neutral-500">{t("states.showing", { from: filtered.length ? (view.page - 1) * PAGE_SIZE + 1 : 0, to: (view.page - 1) * PAGE_SIZE + view.items.length, total: filtered.length })}</p>
      </div>
    </div>
  );
}
