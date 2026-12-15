import { CalendarDays, MapPin, Zap } from "lucide-react";
import { getT } from "@/i18n/server";
import { cn } from "./ui";

/** Three feature cards, each with a small illustration (examples, not real data). */
export async function HomeFeatureCards() {
  const t = await getT();
  return (
    <div className="grid gap-4 sm:gap-5 lg:grid-cols-[1.2fr_1fr]">
      <article className="relative overflow-hidden rounded-3xl bg-brand-900 p-6 text-white sm:p-8 lg:row-span-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
          <Zap className="h-3.5 w-3.5" aria-hidden /> {t("home.fc.instant.tag")}
        </span>
        <h3 className="mt-4 text-2xl font-bold sm:text-3xl">{t("home.fc.instant.title")}</h3>
        <p className="mt-2 max-w-md text-white/80">{t("home.fc.instant.text")}</p>
        <ul className="mt-6 space-y-2.5" aria-hidden>
          {[
            ["category.Haircut", "10:00 AM", "10 min"],
            ["category.Facial", "11:30 AM", "25 min"],
            ["category.Massage", "4:30 PM", "1 h"],
          ].map(([k, time, ago]) => (
            <li key={k} className="flex items-center gap-3 rounded-2xl bg-white/95 px-4 py-3 text-neutral-900 shadow-sm">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
                <Zap className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{t(k as "category.Haircut")}</span>
                <span className="block text-xs text-neutral-500">{t("home.fc.slot", { time })}</span>
              </span>
              <span className="ml-auto text-xs font-medium text-emerald-700">{t("home.fc.open")}</span>
              <span className="sr-only">{ago}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-white/60">{t("home.phone.example")}</p>
      </article>

      <article className="rounded-3xl bg-white p-6 ring-1 ring-neutral-200/70 sm:p-7">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
          <CalendarDays className="h-5 w-5" aria-hidden />
        </span>
        <h3 className="mt-4 text-xl font-bold">{t("home.fc.plan.title")}</h3>
        <p className="mt-1.5 text-sm text-neutral-600">{t("home.fc.plan.text")}</p>
        <div className="mt-5 grid grid-cols-7 gap-1.5" aria-hidden>
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
            <span key={i} className={cn("grid place-items-center rounded-lg py-2 text-xs font-semibold", [1, 3, 5].includes(i) ? "bg-emerald-100 text-emerald-800" : i === 4 ? "bg-brand-600 text-white" : "bg-neutral-100 text-neutral-500")}>
              {d}
            </span>
          ))}
        </div>
      </article>

      <article className="rounded-3xl bg-white p-6 ring-1 ring-neutral-200/70 sm:p-7">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-amber-50 text-amber-700">
          <MapPin className="h-5 w-5" aria-hidden />
        </span>
        <h3 className="mt-4 text-xl font-bold">{t("home.fc.near.title")}</h3>
        <p className="mt-1.5 text-sm text-neutral-600">{t("home.fc.near.text")}</p>
        <div className="mt-5 flex flex-wrap gap-2" aria-hidden>
          {["0.8 km", "1.6 km", "2.4 km", "3.1 km"].map((d) => (
            <span key={d} className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-3 py-1.5 text-xs font-medium text-neutral-700">
              <MapPin className="h-3 w-3 text-amber-600" /> {d}
            </span>
          ))}
        </div>
      </article>
    </div>
  );
}
