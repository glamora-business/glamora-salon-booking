import { MapPin, Search } from "lucide-react";
import { site } from "@/config/site";
import { getT } from "@/i18n/server";
import { cn } from "./ui";

// Hero search follows Fresha: a glowing card of stacked fields until `xl`, then one pill.
// The compact bar (search results page) switches to the pill from `sm`.
const layouts = {
  hero: {
    form: "flex-col gap-3 rounded-3xl p-4 ring-8 ring-white/60 xl:flex-row xl:items-center xl:gap-0 xl:rounded-full xl:p-2 xl:ring-0",
    field: "rounded-xl border border-neutral-200 px-4 xl:rounded-none xl:border-0",
    divider: "hidden xl:block",
    button: "h-12 w-full xl:h-11 xl:w-auto",
  },
  compact: {
    form: "flex-col gap-2 rounded-3xl p-2 sm:flex-row sm:items-center sm:gap-0 sm:rounded-full sm:p-1.5",
    field: "px-3",
    divider: "hidden sm:block",
    button: "h-11 w-full sm:w-auto",
  },
};

export async function SearchBar({ query = "", city = "", compact = false }: { query?: string; city?: string; compact?: boolean }) {
  const l = layouts[compact ? "compact" : "hero"];
  const t = await getT();
  const suggestions = site.popularServices.map((s) => t(`service.${s}`));
  return (
    <form action="/search" className={cn("flex w-full max-w-3xl border border-neutral-200 bg-white shadow-xl shadow-brand-900/10", l.form)}>
      <label className={cn("flex flex-1 items-center gap-3", l.field)}>
        <Search className="h-5 w-5 shrink-0 text-neutral-500" />
        <input
          name="q"
          defaultValue={query}
          list="treatment-suggestions"
          autoComplete="off"
          placeholder={t("search.treatments")}
          className="h-12 w-full bg-transparent text-base outline-none placeholder:text-neutral-800 sm:text-sm xl:h-11"
        />
        {/* Native suggestions: they work with the keyboard and on phones, and follow the chosen language. */}
        <datalist id="treatment-suggestions">
          {suggestions.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      </label>
      <div className={cn("h-8 w-px bg-neutral-200", l.divider)} />
      <label className={cn("flex flex-1 items-center gap-3", l.field)}>
        <MapPin className="h-5 w-5 shrink-0 text-neutral-500" />
        <input
          name="city"
          defaultValue={city}
          list="cities"
          placeholder={t("search.cityOrArea")}
          className="h-12 w-full bg-transparent text-base outline-none placeholder:text-neutral-800 sm:text-sm xl:h-11"
        />
        <datalist id="cities">
          {site.cities.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </label>
      <button className={cn("shrink-0 rounded-full bg-brand-600 px-7 text-sm font-semibold text-white transition-colors hover:bg-brand-700", l.button)}>
        {t("search.button")}
      </button>
    </form>
  );
}
