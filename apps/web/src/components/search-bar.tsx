import { MapPin, Search } from "lucide-react";
import { site } from "@/config/site";

export function SearchBar({ query = "", city = "", compact = false }: { query?: string; city?: string; compact?: boolean }) {
  return (
    <form
      action="/search"
      className={`flex w-full flex-col gap-2 rounded-3xl border border-neutral-200 bg-white p-2 shadow-lg shadow-neutral-900/5 sm:flex-row sm:items-center sm:rounded-full ${compact ? "max-w-3xl" : "max-w-3xl"}`}
    >
      <label className="flex flex-1 items-center gap-2 px-3">
        <Search className="h-5 w-5 shrink-0 text-neutral-400" />
        <input
          name="q"
          defaultValue={query}
          placeholder="Haircut, facial, salon name…"
          className="h-11 w-full bg-transparent text-sm outline-none placeholder:text-neutral-400"
        />
      </label>
      <div className="hidden h-8 w-px bg-neutral-200 sm:block" />
      <label className="flex flex-1 items-center gap-2 px-3">
        <MapPin className="h-5 w-5 shrink-0 text-neutral-400" />
        <input
          name="city"
          defaultValue={city}
          list="cities"
          placeholder="City or area"
          className="h-11 w-full bg-transparent text-sm outline-none placeholder:text-neutral-400"
        />
        <datalist id="cities">
          {site.cities.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </label>
      <button className="h-11 rounded-full bg-neutral-950 px-6 text-sm font-semibold text-white hover:bg-neutral-800">Search</button>
    </form>
  );
}
