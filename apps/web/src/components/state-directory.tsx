"use client";

import { filterStates, INDIA_STATES, paginate, STATE_GRID, type IndiaState } from "@app/core";
import { ChevronLeft, ChevronRight, Crown, Flower2, Gem, Heart, Paintbrush, Scissors, Search, Sparkles, Star } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useI18n } from "@/i18n/provider";
import { cn } from "@/components/ui";

const PAGE_SIZE = 10;

// A symbol and a colour per state so every tile is easy to tell apart. Colours are dark enough for white text.
const SYMBOLS = [Scissors, Sparkles, Flower2, Crown, Gem, Heart, Star, Paintbrush];
const tileColor = (i: number) => `hsl(${(i * 47) % 360} 60% 30%)`;

/** Short label that fits inside a tile. The full name is always in the aria-label and the caption. */
const SHORT: Record<string, string> = {
  JK: "J & K",
  DN: "DNH & DD",
  AN: "A & N",
  AR: "Arunachal",
  HP: "Himachal",
  AP: "Andhra",
  MP: "Madhya Pr.",
  UP: "Uttar Pr.",
};
const shortName = (s: IndiaState) => SHORT[s.code] ?? s.name;

/** Browse salons by state: an India tile map and a searchable, paginated list. `counts` maps a state code to its salon count. */
export function StateDirectory({ counts }: { counts: Record<string, number> }) {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [focused, setFocused] = useState<IndiaState | null>(null);
  const filtered = filterStates(query);
  const view = paginate(filtered, page, PAGE_SIZE);
  const label = (s: IndiaState) => `${s.name}: ${counts[s.code] ? t("states.count", { n: counts[s.code] }) : t("states.none")}`;

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-12">
      <div>
        <div
          role="group"
          aria-label={t("states.mapLabel")}
          className="mx-auto grid max-w-[30rem] gap-1.5 sm:gap-2 lg:max-w-none"
          style={{ gridTemplateColumns: `repeat(${STATE_GRID.cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${STATE_GRID.rows}, auto)` }}
          onMouseLeave={() => setFocused(null)}
        >
          {INDIA_STATES.map((s, i) => {
            const Symbol = SYMBOLS[i % SYMBOLS.length];
            const n = counts[s.code] ?? 0;
            return (
              <Link
                key={s.code}
                href={`/states/${s.slug}`}
                aria-label={label(s)}
                onMouseEnter={() => setFocused(s)}
                onFocus={() => setFocused(s)}
                onBlur={() => setFocused(null)}
                style={{ gridColumn: s.tile[0] + 1, gridRow: s.tile[1] + 1, backgroundColor: tileColor(i) }}
                className={cn(
                  "relative flex aspect-square min-w-0 flex-col items-center justify-center gap-0.5 p-0.5 text-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg focus-visible:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900",
                  s.kind === "ut" ? "rounded-full" : "rounded-lg sm:rounded-xl",
                  n ? "ring-2 ring-white/70" : "opacity-75 hover:opacity-100",
                )}
              >
                <Symbol className="h-3 w-3 opacity-90 sm:h-4 sm:w-4" aria-hidden />
                <span className="text-[10px] font-bold leading-none sm:text-sm">{s.code}</span>
                <span className="hidden w-full truncate px-0.5 text-center text-[8px] leading-none opacity-90 md:block lg:text-[9px]">{shortName(s)}</span>
                {n > 0 && (
                  <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-white px-1 text-[9px] font-bold text-neutral-900 shadow">{n}</span>
                )}
              </Link>
            );
          })}
        </div>
        <p className="mt-4 min-h-6 text-center text-sm font-medium text-neutral-700" aria-live="polite">
          {focused ? label(focused) : t("states.hint")}
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-neutral-500">
          <span className="flex items-center gap-1.5">
            <span className="grid h-4 min-w-4 place-items-center rounded-full bg-white px-1 text-[9px] font-bold text-neutral-900 ring-1 ring-neutral-300" aria-hidden>3</span> {t("states.badge")}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-neutral-500 opacity-75" aria-hidden /> {t("states.none")}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-neutral-500" aria-hidden /> {t("states.ut")}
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
                  <span
                    style={{ backgroundColor: tileColor(INDIA_STATES.indexOf(s)) }}
                    className={cn("grid h-9 w-9 shrink-0 place-items-center text-xs font-bold text-white", s.kind === "ut" ? "rounded-full" : "rounded-lg")}
                    aria-hidden
                  >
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
