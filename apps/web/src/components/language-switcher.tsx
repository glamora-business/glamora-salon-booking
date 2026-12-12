"use client";

import { setLocale } from "@/i18n/actions";
import { Globe } from "lucide-react";
import { LOCALES, LOCALE_NAMES, LOCALE_SHORT } from "@/i18n";
import { useI18n } from "@/i18n/provider";
import { cn } from "./ui";

/** English / हिन्दी toggle. Posts to a server action that stores the choice in a cookie. */
export function LanguageSwitcher({ className, variant = "full" }: { className?: string; variant?: "full" | "header" }) {
  const { locale, t } = useI18n();
  if (variant === "header") {
    // Compact pill for the header: globe icon and two short codes (EN / हि).
    return (
      <form
        action={setLocale}
        aria-label={t("nav.language")}
        className={cn("flex items-center gap-0.5 rounded-full border border-neutral-200 p-0.5 text-xs font-semibold", className)}
      >
        <Globe className="ml-1.5 hidden h-3.5 w-3.5 text-neutral-500 sm:block" aria-hidden />
        {LOCALES.map((l) => (
          <button
            key={l}
            name="locale"
            value={l}
            lang={l}
            title={LOCALE_NAMES[l]}
            aria-label={LOCALE_NAMES[l]}
            aria-pressed={l === locale}
            className={cn(
              "h-7 min-w-8 cursor-pointer rounded-full px-2 transition-colors",
              l === locale ? "bg-neutral-950 text-white" : "text-neutral-600 hover:bg-neutral-100",
            )}
          >
            {LOCALE_SHORT[l]}
          </button>
        ))}
      </form>
    );
  }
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
