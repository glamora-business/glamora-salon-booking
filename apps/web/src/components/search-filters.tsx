import { Select } from "./ui";
import { PRICES, RATINGS, SORTS, type SearchFilters } from "@/lib/search-filters";

/** Plain GET form: works without JavaScript and keeps every filter in the URL. */
export function SearchFilterBar({ q, city, values }: { q: string; city: string; values: SearchFilters }) {
  const field = (name: string, label: string, options: readonly { value: string; label: string }[], current = "") => (
    <label className="flex flex-col gap-1 text-xs font-medium text-neutral-600">
      {label}
      <Select name={name} defaultValue={current} className="min-w-36">
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>
    </label>
  );
  return (
    <form action="/search" className="mt-4 flex flex-wrap items-end gap-3">
      {q && <input type="hidden" name="q" value={q} />}
      {city && <input type="hidden" name="city" value={city} />}
      {field("sort", "Sort by", SORTS, values.sort)}
      {field("rating", "Rating", RATINGS, values.rating)}
      {field("price", "Starting price", PRICES, values.price)}
      <button className="h-10 rounded-full bg-neutral-950 px-5 text-sm font-semibold text-white hover:bg-neutral-800">Apply</button>
      {(values.sort || values.rating || values.price) && (
        <a href={`/search?${new URLSearchParams({ ...(q && { q }), ...(city && { city }) }).toString()}`} className="py-2 text-sm font-semibold text-brand-700">
          Clear filters
        </a>
      )}
    </form>
  );
}
