"use client";

import { setLocale } from "@/i18n/actions";
import { LOCALES, LOCALE_NAMES } from "@/i18n";
import { useI18n } from "@/i18n/provider";
import { cn } from "./ui";

/** English / हिन्दी toggle. Posts to a server action that stores the choice in a cookie. */
export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, t } = useI18n();
  return (
    <form action={setLocale} className={cn("inline-flex rounded-full border border-neutral-200 p-0.5 text-xs font-semibold", className)} aria-label={t("nav.language")}>
      {LOCALES.map((l) => (
        <button
          key={l}
          name="locale"
          value={l}
          lang={l}
          aria-pressed={l === locale}
          className={cn(
            "h-8 cursor-pointer rounded-full px-3 transition-colors",
            l === locale ? "bg-neutral-950 text-white" : "text-neutral-600 hover:bg-neutral-100",
          )}
        >
          {LOCALE_NAMES[l]}
        </button>
      ))}
    </form>
  );
}
