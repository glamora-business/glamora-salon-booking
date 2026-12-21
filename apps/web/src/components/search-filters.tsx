import { SlidersHorizontal } from "lucide-react";
import { getT } from "@/i18n/server";
import { AUDIENCE_FILTERS, PRICES, RATINGS, SORTS, type SearchFilters } from "@/lib/search-filters";
import { FiltersDetails } from "./filters-details";
import { Select } from "./ui";

/** Plain GET form: works without JavaScript and keeps every filter in the URL. Collapsible on phones. */
export async function SearchFilterBar({ q, city, near, values }: { q: string; city: string; near?: string; values: SearchFilters }) {
  const t = await getT();
  const active = [values.sort, values.rating, values.price, values.open, values.for].filter(Boolean).length;
  const field = (name: string, label: string, options: readonly { value: string; label: string }[], current = "") => (
    <label className="flex flex-col gap-1.5 text-xs font-semibold text-neutral-600">
      {label}
      <Select name={name} defaultValue={current} className="sm:min-w-40">
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {t(o.label)}
          </option>
        ))}
      </Select>
    </label>
  );
  return (
    <FiltersDetails defaultOpen={active > 0} className="group mt-5 rounded-2xl border border-neutral-200 bg-white">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-semibold marker:hidden md:hidden">
        <SlidersHorizontal className="h-4 w-4 text-brand-700" aria-hidden /> {t("search.filters")}
        {active > 0 && <span className="rounded-full bg-brand-600 px-2 py-0.5 text-xs text-white">{active}</span>}
      </summary>
      <form action="/search" className="grid gap-3 p-4 pt-1 sm:grid-cols-2 md:flex md:flex-wrap md:items-end md:pt-4">
        {q && <input type="hidden" name="q" value={q} />}
        {city && <input type="hidden" name="city" value={city} />}
        {near && <input type="hidden" name="near" value={near} />}
        {field("sort", t("search.sortBy"), SORTS, values.sort)}
        {field("rating", t("search.rating"), RATINGS, values.rating)}
        {field("price", t("search.price"), PRICES, values.price)}
        {field("for", t("search.for"), AUDIENCE_FILTERS, values.for)}
        <label className="flex h-10 cursor-pointer items-center gap-2 self-end rounded-full border border-neutral-200 px-4 text-sm font-semibold text-neutral-700">
          <input type="checkbox" name="open" value="1" defaultChecked={values.open === "1"} className="h-4 w-4 accent-brand-600" />
          {t("search.openNow")}
        </label>
        <div className="flex items-center gap-3 sm:col-span-2 md:col-span-1">
          <button className="h-10 rounded-full bg-brand-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-700">{t("search.apply")}</button>
          {active > 0 && (
            <a href={`/search?${new URLSearchParams({ ...(q && { q }), ...(city && { city }), ...(near && { near }) }).toString()}`} className="py-2 text-sm font-semibold text-brand-700 hover:underline">
              {t("search.clear")}
            </a>
          )}
        </div>
      </form>
    </FiltersDetails>
  );
}
